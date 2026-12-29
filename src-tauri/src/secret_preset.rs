//! Persistent graphics settings. This is separate from the temporary monitor ramp.
//! Only the two fixed client INIs can be touched. No path or file data comes from the UI.
use serde::Serialize;
use std::{
    env, fs,
    io::{self, Write},
    path::{Path, PathBuf},
    sync::Mutex,
};
use windows_sys::Win32::{
    Foundation::{CloseHandle, GetLastError, ERROR_NO_MORE_FILES, INVALID_HANDLE_VALUE},
    System::Diagnostics::ToolHelp::*,
};

static LOCK: Mutex<()> = Mutex::new(());
const FILES: [&str; 2] = ["Engine.ini", "GameUserSettings.ini"];
const ENGINE: &str = "r.VSync=0
r.MotionBlurQuality=0
r.BloomQuality=0
r.DepthOfFieldQuality=0
r.LensFlareQuality=0
r.Lumen.DiffuseIndirect.Allow=0
r.Lumen.Reflections.Allow=0
r.VolumetricCloud=0
r.ScreenSpaceReflections=0
r.SSR.Quality=0
r.ShadowQuality=1
r.Shadow.MaxResolution=1024
r.MaxAnisotropy=4";
const QUALITY: &str = "sg.ResolutionQuality=85.000000
sg.ViewDistanceQuality=2
sg.AntiAliasingQuality=1
sg.ShadowQuality=0
sg.GlobalIlluminationQuality=0
sg.ReflectionQuality=0
sg.PostProcessQuality=0
sg.TextureQuality=1
sg.EffectsQuality=0
sg.FoliageQuality=1
sg.ShadingQuality=1
sg.LandscapeQuality=1";
const USER: &str = "/Script/Engine.GameUserSettings";
const UNCAPPED: &str = "FrameRateLimit=0.000000";
// The Isle stores EDLSSOptions (3 = Balanced, 4 = Performance) in this section.
const DLSS_PERFORMANCE: &str = "NvidiaDLSSMode=4";
const CLOSED: &str = "Please close The Isle before applying or removing Secret Preset.";
const UNKNOWN: &str =
    "Couldn’t check whether The Isle is running. Try again before changing settings.";

fn game_executable(name: &str) -> bool {
    [
        "TheIsle.exe",
        "TheIsleClient.exe",
        "TheIsleClient-Win64-Shipping.exe",
        "TheIsle-Win64-Shipping.exe",
    ]
    .iter()
    .any(|exe| name.eq_ignore_ascii_case(exe))
}

// Check all sessions including background/minimized clients. Access only the process list.
fn ensure_closed() -> Result<(), String> {
    unsafe {
        let snapshot = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot == INVALID_HANDLE_VALUE {
            return Err(UNKNOWN.into());
        }
        let mut item = PROCESSENTRY32W::default();
        item.dwSize = size_of_val(&item) as u32;
        let mut ok = Process32FirstW(snapshot, &mut item);
        let result = loop {
            if ok == 0 {
                break Err(UNKNOWN.into());
            }
            let len = item
                .szExeFile
                .iter()
                .position(|&c| c == 0)
                .unwrap_or(item.szExeFile.len());
            if game_executable(&String::from_utf16_lossy(&item.szExeFile[..len])) {
                break Err(CLOSED.into());
            }
            ok = Process32NextW(snapshot, &mut item);
            if ok == 0 && GetLastError() == ERROR_NO_MORE_FILES {
                break Ok(());
            }
        };
        CloseHandle(snapshot);
        result
    }
}

fn heading(line: &str) -> Option<&str> {
    line.trim()
        .strip_prefix('[')?
        .strip_suffix(']')
        .map(str::trim)
}
fn setting(line: &str) -> Option<&str> {
    line.split_once('=').map(|(key, _)| key.trim())
}

// Only touch the named keys inside the matching section. Keep other sections, comments,
// repeated bindings, the BOM and the file's line endings intact.
fn edit(text: &str, section: &str, keys: &str, replacements: &str) -> String {
    let eol = if text.contains("\r\n") || !text.contains('\n') {
        "\r\n"
    } else {
        "\n"
    };
    let mut out = String::new();
    let body = text.strip_prefix('\u{feff}').unwrap_or(text);
    if body.len() != text.len() {
        out.push('\u{feff}')
    }
    let mut inside = false;
    let mut inserted = false;
    let group = |key: &str| {
        keys.lines()
            .filter_map(setting)
            .any(|k| key.eq_ignore_ascii_case(k))
    };
    for line in body.split_inclusive('\n') {
        if let Some(name) = heading(line) {
            inside = name.eq_ignore_ascii_case(section);
            out.push_str(line);
            if inside && !inserted {
                inserted = true;
                if !line.ends_with('\n') {
                    out.push_str(eol)
                }
                for v in replacements.lines() {
                    out.push_str(v);
                    out.push_str(eol);
                }
            }
        } else if !inside || !setting(line).is_some_and(group) {
            out.push_str(line)
        }
    }
    if !inserted && !replacements.is_empty() {
        if !body.is_empty() {
            if !body.ends_with('\n') {
                out.push_str(eol)
            }
            out.push_str(eol);
        }
        out.push_str(&format!("[{section}]{eol}"));
        for v in replacements.lines() {
            out.push_str(v);
            out.push_str(eol);
        }
    }
    out
}
fn section_values(text: &str, name: &str, keys: &str) -> String {
    let mut inside = false;
    let mut values = Vec::new();
    for line in text.trim_start_matches('\u{feff}').lines() {
        if let Some(section) = heading(line) {
            inside = section.eq_ignore_ascii_case(name)
        } else if inside
            && setting(line).is_some_and(|key| {
                keys.lines()
                    .filter_map(setting)
                    .any(|k| key.eq_ignore_ascii_case(k))
            })
        {
            values.push(line)
        }
    }
    values.join("\n")
}

fn patch(index: usize, text: &str, original: Option<&str>) -> String {
    let mut result = text.to_string();
    let engine_keys = format!("{ENGINE}\nt.MaxFPS=");
    let sections: &[(&str, &str, &str)] = if index == 0 {
        &[("SystemSettings", &engine_keys, ENGINE)]
    } else {
        &[
            ("ScalabilityGroups", QUALITY, QUALITY),
            (USER, DLSS_PERFORMANCE, DLSS_PERFORMANCE),
            (USER, UNCAPPED, UNCAPPED),
        ]
    };
    for &(name, keys, values) in sections {
        // An existing Performance selection can occur anywhere in the user section.
        if keys == DLSS_PERFORMANCE
            && original.is_none()
            && section_values(&result, name, keys) == values
        {
            continue;
        }
        let restored = original.map(|backup| section_values(backup, name, keys));
        result = edit(&result, name, keys, restored.as_deref().unwrap_or(values));
    }
    result
}

type Pair = [String; 2];

struct Client {
    config: PathBuf,
    backups: PathBuf,
}
impl Client {
    fn local() -> Result<Self, String> {
        let root = PathBuf::from(
            env::var_os("LOCALAPPDATA").ok_or("Local application data is unavailable.")?,
        );
        Ok(Self {
            config: root.join("TheIsle/Saved/Config/WindowsClient"),
            backups: root.join("DinoLab/Backups"),
        })
    }
    fn snapshot(&self) -> PathBuf {
        self.backups.join("SecretPreset-v1.json")
    }
    fn load(&self) -> Result<Session, String> {
        let read = |i: usize| -> Result<(String, bool), String> {
            let path = self.config.join(FILES[i]);
            let meta = fs::symlink_metadata(&path).map_err(|_| {
                format!(
                    "Couldn’t find {}. Launch The Isle once and close it first.",
                    FILES[i]
                )
            })?;
            if !meta.is_file() {
                return Err(format!("{} isn’t a regular file.", FILES[i]));
            }
            let data = fs::read_to_string(path)
                .map_err(|_| format!("Couldn’t read {} as UTF-8.", FILES[i]))?;
            if data.contains('\0') {
                return Err("Unsupported settings file encoding.".into());
            }
            Ok((data, meta.permissions().readonly()))
        };
        let (engine, a) = read(0)?;
        let (user, b) = read(1)?;
        let now = [engine, user];
        let original = match fs::read(self.snapshot()) {
            Ok(data) => Some(serde_json::from_slice::<Pair>(&data).map_err(|_| {
                "Secret Preset backup is damaged. Check the DinoLab Backups folder."
            })?),
            Err(e) if e.kind() == io::ErrorKind::NotFound => self.previous_backup(&now),
            Err(e) => return Err(format!("Cannot read the Secret Preset backup. {e}")),
        };
        Ok(Session {
            now,
            locked: [a, b],
            original,
        })
    }
    // The earlier manual preset has a timestamped folder. Only adopt an exact match
    // on both files, never a backup selected on date alone.
    fn previous_backup(&self, now: &Pair) -> Option<Pair> {
        let dirs = fs::read_dir(&self.backups).ok()?;
        for dir in dirs.flatten() {
            if !dir.file_name().to_string_lossy().starts_with("EVRIMA-")
                || !dir.file_type().is_ok_and(|t| t.is_dir())
            {
                continue;
            }
            let (Ok(e), Ok(u)) = (
                fs::read_to_string(dir.path().join(FILES[0])),
                fs::read_to_string(dir.path().join(FILES[1])),
            ) else {
                continue;
            };
            let old_engine = format!("t.MaxFPS=90\n{ENGINE}");
            let old_user = edit(&u, "ScalabilityGroups", QUALITY, QUALITY);
            let legacy = edit(&e, "SystemSettings", &old_engine, &old_engine) == now[0]
                && old_user == now[1];
            // Prior uncapped presets left the user's DLSS mode untouched.
            if legacy
                || (patch(0, &e, None) == now[0]
                    && (edit(&old_user, USER, UNCAPPED, UNCAPPED) == now[1]
                        || patch(1, &u, None) == now[1]))
            {
                return Some([e, u]);
            }
        }
        None
    }
}

struct Session {
    now: Pair,
    locked: [bool; 2],
    original: Option<Pair>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    applied: bool,
    can_remove: bool,
}
impl Session {
    fn status(&self) -> Status {
        Status {
            can_remove: self.original.is_some(),
            applied: self.original.is_some()
                && self.locked == [true, true]
                && (0..2).all(|i| patch(i, &self.now[i], None) == self.now[i]),
        }
    }
}

fn lock_file(path: &Path, locked: bool) -> io::Result<()> {
    let mut permissions = fs::metadata(path)?.permissions();
    if permissions.readonly() != locked {
        permissions.set_readonly(locked);
        fs::set_permissions(path, permissions)?;
    }
    Ok(())
}
fn replace(path: &Path, bytes: &[u8], locked: bool) -> io::Result<()> {
    let tmp = path.with_extension(format!("dinolab-{}.tmp", std::process::id()));
    let mut file = fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(&tmp)?;
    let result = file.write_all(bytes).and_then(|_| file.sync_all());
    drop(file);
    let result = result.and_then(|_| {
        if path.try_exists()? {
            let was_locked = fs::symlink_metadata(path)?.permissions().readonly();
            lock_file(path, false)?;
            if let Err(e) = fs::rename(&tmp, path) {
                if was_locked {
                    lock_file(path, true)?
                }
                return Err(e);
            }
        } else {
            fs::rename(&tmp, path)?
        }
        lock_file(path, locked)
    });
    if result.is_err() {
        let _ = fs::remove_file(tmp);
    }
    result
}

impl Client {
    fn change(
        &self,
        apply: bool,
        check: impl Fn() -> Result<(), String>,
    ) -> Result<Status, String> {
        check()?;
        let session = self.load()?;
        if !apply && session.original.is_none() {
            return Err("No saved Secret Preset to remove.".into());
        }
        let original = session.original.as_ref().unwrap_or(&session.now);
        let desired: Pair = std::array::from_fn(|i| {
            if apply {
                patch(i, &session.now[i], None)
            } else if !self.snapshot().exists()
                || session.now[i] == patch(i, &original[i], None)
                || session.now[i] == original[i]
            {
                original[i].clone()
            } else {
                // Keep unrelated changes made since applying, including new bindings.
                patch(i, &session.now[i], Some(&original[i]))
            }
        });
        let snapshot = self.snapshot();
        if !snapshot.try_exists().map_err(|e| e.to_string())? {
            check()?;
            let data = serde_json::to_vec(original).map_err(|e| e.to_string())?;
            fs::create_dir_all(&self.backups)
                .and_then(|_| replace(&snapshot, &data, false))
                .map_err(|e| format!("Couldn’t save a backup. {e}"))?;
        }
        // The snapshot survives interruptions. Roll back completed changes on I/O errors.
        for i in 0..2 {
            check()?;
            let path = self.config.join(FILES[i]);
            let result = (|| -> io::Result<()> {
                if !fs::symlink_metadata(&path)?.is_file()
                    || fs::read_to_string(&path)? != session.now[i]
                {
                    return Err(io::Error::other("Game settings changed. Try again."));
                }
                if session.now[i] != desired[i] {
                    replace(&path, desired[i].as_bytes(), apply)?
                } else {
                    lock_file(&path, apply)?
                }
                if fs::metadata(&path)?.permissions().readonly() != apply
                    || fs::read_to_string(&path)? != desired[i]
                {
                    return Err(io::Error::other("Couldn’t verify settings."));
                }
                Ok(())
            })();
            if let Err(e) = result {
                for j in (0..=i).rev() {
                    let path = self.config.join(FILES[j]);
                    if check().is_ok()
                        && fs::read_to_string(&path).is_ok_and(|text| text == desired[j])
                    {
                        let _ = replace(&path, session.now[j].as_bytes(), session.locked[j]);
                    }
                }
                return Err(format!(
                    "Couldn’t update {}. Your backup is safe. {e}",
                    FILES[i]
                ));
            }
        }
        if !apply {
            fs::remove_file(snapshot).map_err(|e| {
                format!("Settings restored, but couldn’t clear the backup. Retry Remove. {e}")
            })?;
        }
        Ok(Status {
            applied: apply,
            can_remove: apply,
        })
    }
}

fn run(action: Option<bool>) -> Result<Status, String> {
    let _guard = LOCK.lock().map_err(|_| "Reopen Dino Lab and try again.")?;
    let client = Client::local()?;
    match action {
        Some(apply) => client.change(apply, ensure_closed),
        None => Ok(client.load()?.status()),
    }
}
#[tauri::command]
pub async fn secret_preset_status() -> Result<Status, String> {
    tauri::async_runtime::spawn_blocking(|| run(None))
        .await
        .map_err(|e| e.to_string())?
}
#[tauri::command]
pub async fn change_secret_preset(apply: bool) -> Result<Status, String> {
    tauri::async_runtime::spawn_blocking(move || run(Some(apply)))
        .await
        .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
    struct Fixture(Client);
    impl Fixture {
        fn new() -> Self {
            let root = env::temp_dir().join(format!(
                "dinolab-preset-{}-{:?}",
                std::process::id(),
                std::thread::current().id()
            ));
            fs::create_dir(&root).unwrap();
            let client = Client {
                config: root.clone(),
                backups: root.join("Backups"),
            };
            fs::write(
                root.join(FILES[0]),
                "\u{feff}[Other]\r\nr.ShadowQuality=4\r\n\r\n",
            )
            .unwrap();
            fs::write(root.join(FILES[1]),"[/Script/Engine.GameUserSettings]\nFrameRateLimit=60.000000\nOther=1\n[ScalabilityGroups]\nsg.FoliageQuality=3\n[Input]\nKey=F4\nKey=F3\n").unwrap();
            Self(client)
        }
    }
    impl Drop for Fixture {
        fn drop(&mut self) {
            for f in FILES {
                let _ = lock_file(&self.0.config.join(f), false);
            }
            fs::remove_dir_all(&self.0.config).unwrap();
        }
    }
    #[test]
    fn applies_locks_and_restores_both_after_reopening() {
        let Fixture(ref client) = Fixture::new();
        let before = client.load().unwrap().now;
        for _ in 0..2 {
            client.change(true, || Ok(())).unwrap();
            let saved = client.load().unwrap();
            assert!(saved.status().applied);
            assert_eq!(saved.locked, [true, true]);
            assert_eq!(saved.original.unwrap(), before);
            assert!(saved.now[0].starts_with(&before[0]));
            assert!(!saved.now[0].contains("t.MaxFPS"));
            assert!(saved.now[1].contains("FrameRateLimit=0.000000\n"));
            assert_eq!(
                section_values(&saved.now[1], USER, DLSS_PERFORMANCE),
                "NvidiaDLSSMode=4"
            );
            assert_eq!(saved.now[1].matches("sg.FoliageQuality=").count(), 1);
            assert!(saved.now[1].contains("sg.FoliageQuality=1\n"));
        }
        client.change(false, || Ok(())).unwrap();
        let restored = client.load().unwrap();
        assert_eq!(restored.now, before);
        assert_eq!(restored.locked, [false, false]);
        assert!(!restored.status().can_remove);
    }
    #[test]
    fn performance_replaces_balanced_and_remove_preserves_unrelated_edits() {
        let Fixture(ref client) = Fixture::new();
        let file = client.config.join(FILES[1]);
        let before = format!(
            "\u{feff}[{USER}]\r\nFrameRateLimit=60.000000\r\nNvidiaDLSSMode=3\r\n\
             NvidiaDLSSFGMode=1\r\n[Input]\r\nNvidiaDLSSMode=2\r\nKey=F4\r\n"
        );
        fs::write(&file, &before).unwrap();
        for _ in 0..2 {
            client.change(true, || Ok(())).unwrap();
            let saved = client.load().unwrap();
            assert!(saved.status().applied);
            assert_eq!(
                section_values(&saved.now[1], USER, DLSS_PERFORMANCE),
                "NvidiaDLSSMode=4"
            );
            assert_eq!(saved.original.unwrap()[1], before);
        }
        let saved = fs::read_to_string(&file).unwrap();
        lock_file(&file, false).unwrap();
        fs::write(&file, saved.replace("Key=F4", "Key=F5")).unwrap();
        client.change(false, || Ok(())).unwrap();
        let restored = client.load().unwrap();
        assert_eq!(
            section_values(&restored.now[1], USER, DLSS_PERFORMANCE),
            "NvidiaDLSSMode=3"
        );
        assert!(
            restored.now[1].contains("NvidiaDLSSFGMode=1\r\n[Input]\r\nNvidiaDLSSMode=2\r\nKey=F5")
        );
        assert_eq!(restored.locked, [false, false]);
    }
    #[test]
    fn upgrades_the_uncapped_preset_without_losing_the_original_backup() {
        let Fixture(ref client) = Fixture::new();
        let mut before = client.load().unwrap().now;
        before[1] = before[1].replace("Other=1", "Other=1\nNvidiaDLSSMode=3");
        let prior = client.backups.join("EVRIMA-uncapped");
        fs::create_dir_all(&prior).unwrap();
        let old = [
            patch(0, &before[0], None),
            before[1]
                .replace("FrameRateLimit=60.000000", UNCAPPED)
                .replace("sg.FoliageQuality=3", QUALITY),
        ];
        for i in 0..2 {
            fs::write(prior.join(FILES[i]), &before[i]).unwrap();
            replace(&client.config.join(FILES[i]), old[i].as_bytes(), true).unwrap();
        }
        let mut previous = client.load().unwrap();
        assert!(previous.status().can_remove);
        assert!(!previous.status().applied);
        // A manually selected Performance value can follow other unrelated keys.
        previous.now[1] = previous.now[1].replace("NvidiaDLSSMode=3", "NvidiaDLSSMode=4");
        assert!(previous.status().applied);
        client.change(true, || Ok(())).unwrap();
        assert!(client.load().unwrap().status().applied);
        client.change(false, || Ok(())).unwrap();
        assert_eq!(client.load().unwrap().now, before);
    }
    #[test]
    fn recognizes_the_previous_two_file_preset() {
        let Fixture(ref client) = Fixture::new();
        let before = client.load().unwrap().now;
        let prior = client.backups.join("EVRIMA-prior");
        fs::create_dir_all(&prior).unwrap();
        for i in 0..2 {
            fs::write(prior.join(FILES[i]), &before[i]).unwrap();
        }
        fs::write(
            client.config.join(FILES[0]),
            format!(
                "{}\r\n[SystemSettings]\r\nt.MaxFPS=90\r\n{}\r\n",
                before[0],
                ENGINE.replace('\n', "\r\n")
            ),
        )
        .unwrap();
        fs::write(
            client.config.join(FILES[1]),
            before[1].replace("sg.FoliageQuality=3", QUALITY),
        )
        .unwrap();
        let old = client.load().unwrap();
        assert!(old.status().can_remove);
        assert!(!old.status().applied);
        client.change(true, || Ok(())).unwrap();
        assert!(!client.load().unwrap().now[0].contains("t.MaxFPS"));
        client.change(false, || Ok(())).unwrap();
        assert_eq!(client.load().unwrap().now, before);
    }
    #[test]
    fn process_guard_blocks_both_operations() {
        assert!(game_executable("THEISLECLIENT-win64-SHIPPING.exe"));
        assert!(game_executable("TheIsle.exe"));
        assert!(!game_executable("TheIsleServer.exe"));
        let Fixture(ref client) = Fixture::new();
        for apply in [true, false] {
            let before = client.load().unwrap();
            for error in [CLOSED, UNKNOWN] {
                assert_eq!(
                    client.change(apply, || Err(error.into())).err().unwrap(),
                    error
                );
                let after = client.load().unwrap();
                assert_eq!(after.now, before.now);
                assert_eq!(after.locked, before.locked);
                assert_eq!(after.original, before.original);
            }
            client.change(apply, || Ok(())).unwrap();
        }
    }
    #[test]
    fn preserves_unrelated_updates_and_removes_preexisting_cap() {
        let Fixture(ref client) = Fixture::new();
        let file = client.config.join(FILES[0]);
        fs::write(
            &file,
            "[systemsettings]\nt.maxfps = 30\nr.VSync=1\nOther=1\n",
        )
        .unwrap();
        client.change(true, || Ok(())).unwrap();
        let current = fs::read_to_string(&file).unwrap();
        assert!(!current.to_lowercase().contains("maxfps"));
        lock_file(&file, false).unwrap();
        fs::write(&file, current.replace("Other=1", "Other=2")).unwrap();
        client.change(false, || Ok(())).unwrap();
        assert_eq!(
            fs::read_to_string(&file).unwrap(),
            "[systemsettings]\nt.maxfps = 30\nr.VSync=1\nOther=2\n"
        );
    }
    #[test]
    fn second_write_failure_rolls_back_first() {
        let Fixture(ref client) = Fixture::new();
        let initial = client.load().unwrap();
        let blocker = client
            .config
            .join(FILES[1])
            .with_extension(format!("dinolab-{}.tmp", std::process::id()));
        fs::write(blocker, "busy").unwrap();
        assert!(client.change(true, || Ok(())).is_err());
        let after = client.load().unwrap();
        assert_eq!(initial.now, after.now);
        assert_eq!(initial.locked, after.locked);
        assert_eq!(after.original.unwrap(), initial.now);
    }
}
