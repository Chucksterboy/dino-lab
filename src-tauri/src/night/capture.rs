//! Adaptive mode only. Windows supplies the foreground game window directly.
//! Only brightness percentiles leave this module. No desktop fallback.
use super::adaptive::Scene;
use windows::{
    core::{factory, Interface, Result},
    Foundation::TimeSpan,
    Graphics::{
        Capture::*,
        DirectX::{Direct3D11::IDirect3DDevice, DirectXPixelFormat},
    },
    Win32::{
        Foundation::{HMODULE, HWND},
        Graphics::{Direct3D::D3D_DRIVER_TYPE_HARDWARE, Direct3D11::*, Dxgi::IDXGIDevice},
        System::WinRT::{
            Direct3D11::*, Graphics::Capture::IGraphicsCaptureItemInterop, RoInitialize,
            RoUninitialize, RO_INIT_MULTITHREADED,
        },
    },
};

struct Runtime;
impl Runtime {
    pub fn new() -> Result<Self> {
        unsafe { RoInitialize(RO_INIT_MULTITHREADED)? };
        Ok(Self)
    }
}
impl Drop for Runtime {
    fn drop(&mut self) {
        unsafe { RoUninitialize() }
    }
}

pub struct Capture {
    session: GraphicsCaptureSession,
    pool: Direct3D11CaptureFramePool,
    _item: GraphicsCaptureItem,
    device: ID3D11Device,
    context: ID3D11DeviceContext,
    staging: Option<ID3D11Texture2D>,
    size: (i32, i32),
    stamp: i64,
    _runtime: Runtime,
}
impl Drop for Capture {
    fn drop(&mut self) {
        let _ = self.session.Close();
        let _ = self.pool.Close();
    }
}

impl Capture {
    pub fn open(window: HWND) -> Result<Self> {
        let runtime = Runtime::new()?;
        if !GraphicsCaptureSession::IsSupported()? {
            return Err(windows::core::Error::empty());
        }
        let interop = factory::<GraphicsCaptureItem, IGraphicsCaptureItemInterop>()?;
        // Never request desktop/monitor capture or opt out of the OS indicator.
        let item: GraphicsCaptureItem = unsafe { interop.CreateForWindow(window)? };
        let size = item.Size()?;
        if size.Width < 400 || size.Height < 300 {
            return Err(windows::core::Error::empty());
        }
        let (mut device, mut context) = (None, None);
        unsafe {
            D3D11CreateDevice(
                None,
                D3D_DRIVER_TYPE_HARDWARE,
                HMODULE::default(),
                D3D11_CREATE_DEVICE_BGRA_SUPPORT,
                None,
                D3D11_SDK_VERSION,
                Some(&mut device),
                None,
                Some(&mut context),
            )?;
        }
        let device = device.ok_or_else(windows::core::Error::empty)?;
        let dxgi: IDXGIDevice = device.cast()?;
        let surface: IDirect3DDevice =
            unsafe { CreateDirect3D11DeviceFromDXGIDevice(&dxgi)? }.cast()?;
        let pool = Direct3D11CaptureFramePool::CreateFreeThreaded(
            &surface,
            DirectXPixelFormat::B8G8R8A8UIntNormalized,
            2,
            size,
        )?;
        let session = pool.CreateCaptureSession(&item)?;
        let _ = session.SetIsCursorCaptureEnabled(false);
        let _ = session.SetMinUpdateInterval(TimeSpan {
            Duration: 5_000_000,
        });
        session.StartCapture()?;
        Ok(Self {
            session,
            pool,
            _item: item,
            device,
            context: context.ok_or_else(windows::core::Error::empty)?,
            staging: None,
            size: (size.Width, size.Height),
            stamp: 0,
            _runtime: runtime,
        })
    }

    pub fn read(&mut self) -> Result<Option<Scene>> {
        let Ok(mut frame) = self.pool.TryGetNextFrame() else {
            return Ok(None);
        };
        if let Ok(newer) = self.pool.TryGetNextFrame() {
            let _ = frame.Close();
            frame = newer;
        }
        let size = frame.ContentSize()?;
        if (size.Width, size.Height) != self.size {
            return Err(windows::core::Error::empty());
        }
        let stamp = frame.SystemRelativeTime()?.Duration;
        if self.stamp == stamp {
            return Ok(None);
        }
        self.stamp = stamp;
        let access: IDirect3DDxgiInterfaceAccess = frame.Surface()?.cast()?;
        // The WGC surface is BGRA8. Borrow the mapped staging buffer
        // only until we have the three brightness percentiles.
        unsafe {
            let texture: ID3D11Texture2D = access.GetInterface()?;
            let mut desc = D3D11_TEXTURE2D_DESC::default();
            texture.GetDesc(&mut desc);
            if desc.Width < size.Width as u32 || desc.Height < size.Height as u32 {
                return Err(windows::core::Error::empty());
            }
            desc.BindFlags = 0;
            desc.MiscFlags = 0;
            desc.Usage = D3D11_USAGE_STAGING;
            desc.CPUAccessFlags = D3D11_CPU_ACCESS_READ.0 as u32;
            if self.staging.is_none() {
                self.device
                    .CreateTexture2D(&desc, None, Some(&mut self.staging))?;
            }
            let stage = self
                .staging
                .as_ref()
                .ok_or_else(windows::core::Error::empty)?;
            let mut allocated = D3D11_TEXTURE2D_DESC::default();
            stage.GetDesc(&mut allocated);
            if allocated.Width != desc.Width
                || allocated.Height != desc.Height
                || allocated.Format != desc.Format
            {
                return Err(windows::core::Error::empty());
            }
            self.context.CopyResource(stage, &texture);
            let mut mapped = D3D11_MAPPED_SUBRESOURCE::default();
            self.context
                .Map(stage, 0, D3D11_MAP_READ, 0, Some(&mut mapped))?;
            let stride = mapped.RowPitch as usize;
            let (w, h) = (size.Width as usize, size.Height as usize);
            if mapped.pData.is_null() || stride < w * 4 {
                self.context.Unmap(stage, 0);
                return Err(windows::core::Error::empty());
            }
            let data =
                std::slice::from_raw_parts(mapped.pData.cast::<u8>(), (h - 1) * stride + w * 4);
            let result = Scene::measure(data, stride, w, h);
            self.context.Unmap(stage, 0);
            let _ = frame.Close();
            Ok(result)
        }
    }
}

#[cfg(test)]
#[test]
#[ignore = "Requires an interactive Windows desktop. Captures only this test's own window."]
fn sample_owned_pattern() {
    use std::{
        ptr::null_mut,
        time::{Duration, Instant},
    };
    use windows_sys::Win32::{Foundation::RECT, Graphics::Gdi::*, UI::WindowsAndMessaging::*};
    unsafe {
        let hwnd = CreateWindowExW(
            WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW,
            windows_sys::core::w!("STATIC"),
            windows_sys::core::w!("Dino Lab calibration test"),
            WS_POPUP,
            -20000,
            -20000,
            640,
            360,
            null_mut(),
            null_mut(),
            null_mut(),
            std::ptr::null(),
        );
        assert!(!hwnd.is_null());
        SetWindowPos(
            hwnd,
            HWND_BOTTOM,
            100,
            100,
            640,
            360,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
        let mut camera = Capture::open(HWND(hwnd)).unwrap();
        let mut results = Vec::new();
        for level in [12u8, 150, 30] {
            let start = Instant::now();
            let mut msg = MSG::default();
            while start.elapsed() < Duration::from_secs(4) {
                while PeekMessageW(&mut msg, null_mut(), 0, 0, PM_REMOVE) != 0 {
                    DispatchMessageW(&msg);
                }
                let dc = GetDC(hwnd);
                for i in 0..8 {
                    let brush = CreateSolidBrush((level as u32 + 2 * i as u32) * 0x010101);
                    FillRect(
                        dc,
                        &RECT {
                            left: i * 80,
                            top: 0,
                            right: (i + 1) * 80,
                            bottom: 360,
                        },
                        brush,
                    );
                    DeleteObject(brush);
                }
                ReleaseDC(hwnd, dc);
                GdiFlush();
                std::thread::sleep(Duration::from_millis(65));
                if let Some(scene) = camera.read().unwrap() {
                    eprintln!("Pattern {level}, measured {scene:?}");
                    if scene.middle.abs_diff(level + 7) <= 4 {
                        results.push(scene.middle);
                        break;
                    }
                }
            }
            eprintln!("Last stamp {}", camera.stamp);
        }
        drop(camera);
        DestroyWindow(hwnd);
        eprintln!("Offline window medians {results:?}");
        assert_eq!(results.len(), 3);
    }
}
