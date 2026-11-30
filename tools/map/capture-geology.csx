// Run in the same CUE4Parse survey host as the Gateway placements. The host
// supplies its mounted provider and the path to the existing surface capture.
using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using CUE4Parse.UE4.Assets;
using CUE4Parse.UE4.Assets.Exports.Material;
using CUE4Parse.UE4.Assets.Exports.StaticMesh;
using CUE4Parse.UE4.Assets.Exports.Texture;
using Newtonsoft.Json;

void CaptureGeology(CUE4Parse.FileProvider.IFileProvider provider, string surface)
{
    var folder = Path.Combine(surface, "geology");
    Directory.CreateDirectory(folder);
    var paths = JsonConvert.DeserializeObject<string[]>(File.ReadAllText(Path.Combine(surface, "keys.json")));
    var models = new Dictionary<int, object>();
    var textures = new Dictionary<string, object>();
    string[] parameters = { "Rock Diffuse", "Albedo", "Albedo Map", "Albedo Trunk", "Detail Map A Base Color" };

    for (int id = 0; id < paths.Length; id++) {
        string path = paths[id];
        if (!path.Contains("/Rocks/") && !path.Contains("/Caves/CaveEnvironment/Meshes/") &&
            !path.Contains("/Enviroment/Salt/")) continue;
        int split = path.LastIndexOf('.');
        var package = (IoPackage)provider.LoadPackage("TheIsle/Content/" + path.Substring(6, split-6));
        var mesh = package.ExportsLazy.Select(export => export.Value).OfType<UStaticMesh>()
            .Single(model => model.Name == path[(split+1)..]);
        var lod = mesh.RenderData.LODs.First(level =>
            level.PositionVertexBuffer?.Verts?.Length > 2 && level.IndexBuffer?.Length > 2);
        var materials = new List<string>();
        foreach (var slot in mesh.Materials) {
            var material = slot.Load<UMaterialInstanceConstant>();
            var parameter = parameters.Select(name => material?.TextureParameterValues.FirstOrDefault(p => p.Name == name))
                .FirstOrDefault(p => p?.ParameterValue != null);
            var texture = parameter?.ParameterValue?.Load<UTexture2D>()
                ?? throw new InvalidDataException("No rock base colour for " + path);
            materials.Add(texture.Name);
            if (textures.ContainsKey(texture.Name)) continue;
            var mip = texture.PlatformData.Mips.Where(m => m.SizeX <= 1024 && m.SizeY <= 1024 && m.SizeX >= 4 && m.SizeY >= 4)
                .OrderByDescending(m => m.SizeX).First();
            var data = mip.BulkData.Data ?? throw new InvalidDataException(texture.Name);
            File.WriteAllBytes(Path.Combine(folder, texture.Name + ".blocks"), data);
            textures[texture.Name] = new { width = mip.SizeX, height = mip.SizeY,
                format = texture.PlatformData.PixelFormat, bytes = data.Length };
        }
        var points = lod.PositionVertexBuffer.Verts;
        var triangles = lod.IndexBuffer.Buffer;
        using (var output = new BinaryWriter(File.Create(Path.Combine(folder, id + ".mesh")))) {
            output.Write(points.Length);
            output.Write(triangles.Length);
            for (int i = 0; i < points.Length; i++) {
                var p = points[i];
                var vertex = lod.VertexBuffer.UV[i];
                var normal = vertex.Normal[^1];
                output.Write(p.X); output.Write(p.Y); output.Write(p.Z);
                output.Write(vertex.UV[0].U); output.Write(vertex.UV[0].V);
                output.Write(normal.X); output.Write(normal.Y); output.Write(normal.Z);
            }
            foreach (var index in triangles) output.Write((int)index);
        }
        models[id] = new { name = mesh.Name, faces = triangles.Length/3, materials,
            sections = lod.Sections.Select(s => new { s.FirstIndex, s.NumTriangles, s.MaterialIndex }) };
    }
    File.WriteAllText(Path.Combine(folder, "models.json"), JsonConvert.SerializeObject(models));
    File.WriteAllText(Path.Combine(folder, "textures.json"), JsonConvert.SerializeObject(textures));
}
