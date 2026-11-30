using System.Numerics;
using System.Text.Json;

// Sample the material assigned to the current mesh section in the game's UV coordinates.
internal sealed class RockTexture
{
    internal sealed record Level(int Width, int Height, byte[] Colors)
    {
        public void Paint(Vector2 uv, float light, byte[] output, int offset)
        {
            float x = (uv.X - MathF.Floor(uv.X)) * Width - .5f;
            float y = (uv.Y - MathF.Floor(uv.Y)) * Height - .5f;
            int ix = (int)MathF.Floor(x), iy = (int)MathF.Floor(y);
            float fx = x - ix, fy = y - iy;
            int row0 = ((iy + Height) % Height) * Width, row1 = ((iy + 1) % Height) * Width;
            int x0 = (ix + Width) % Width, x1 = (ix + 1) % Width;
            for (int k = 0; k < 3; k++) {
                float top = Colors[(row0 + x0) * 3 + k] * (1-fx) + Colors[(row0 + x1) * 3 + k] * fx;
                float bottom = Colors[(row1 + x0) * 3 + k] * (1-fx) + Colors[(row1 + x1) * 3 + k] * fx;
                output[offset + k] = (byte)Math.Clamp(((1-fy)*top + fy*bottom) * light, 0, 255);
            }
        }
    }

    private readonly List<Level> levels = new();
    public RockTexture(string path)
    {
        using var r = new BinaryReader(File.OpenRead(path));
        int w = r.ReadInt32(), h = r.ReadInt32();
        while (true) {
            var rgb = r.ReadBytes(checked(w*h*3));
            if (rgb.Length != w*h*3) throw new InvalidDataException(path);
            levels.Add(new(w,h,rgb));
            if (w == 1 && h == 1) break;
            w = Math.Max(1,w/2); h = Math.Max(1,h/2);
        }
    }

    public Level Select(Vector2 dx, Vector2 dy)
    {
        var size = new Vector2(levels[0].Width, levels[0].Height);
        float texels = Math.Max((dx*size).Length(), (dy*size).Length());
        return levels[Math.Clamp((int)MathF.Round(MathF.Log2(Math.Max(1,texels))), 0, levels.Count-1)];
    }
}

internal sealed class RockSurface
{
    public Vector2[] UV { get; }
    public Vector3[] Normals { get; }
    public RockTexture[] Faces { get; }

    public RockSurface(int vertices, int indices, JsonElement model, Func<string,RockTexture> texture) {
        UV = new Vector2[vertices];
        Normals = new Vector3[vertices];
        Faces = new RockTexture[indices/3];
        foreach (var part in model.GetProperty("sections").EnumerateArray()) {
            var name = model.GetProperty("materials")[part.GetProperty("MaterialIndex").GetInt32()].GetString()!;
            Array.Fill(Faces, texture(name), part.GetProperty("FirstIndex").GetInt32()/3, part.GetProperty("NumTriangles").GetInt32());
        }
        if (Faces.Any(f => f is null)) throw new InvalidDataException("Rock triangle lacks a material.");
    }
}
