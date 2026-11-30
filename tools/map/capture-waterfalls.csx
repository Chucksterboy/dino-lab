// Run with the same mounted provider and placement capture as the Gateway surface survey.
using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using CUE4Parse.UE4.Assets;
using CUE4Parse.UE4.Assets.Exports.StaticMesh;
using Newtonsoft.Json;

void CaptureWaterfalls(CUE4Parse.FileProvider.IFileProvider provider, string surface)
{
    var folder = Path.Combine(surface, "waterfalls");
    Directory.CreateDirectory(folder);
    var paths = JsonConvert.DeserializeObject<string[]>(File.ReadAllText(Path.Combine(surface, "keys.json")));
    var models = new Dictionary<int, object>();
    for (int id = 0; id < paths.Length; id++) {
        var path = paths[id];
        int split = path.LastIndexOf('.');
        string name = path[(split+1)..];
        if (!name.StartsWith("SM_Waterfall", StringComparison.OrdinalIgnoreCase)) continue;
        var package = (IoPackage)provider.LoadPackage("TheIsle/Content/" + path.Substring(6, split-6));
        var mesh = package.ExportsLazy.Select(export => export.Value).OfType<UStaticMesh>()
            .Single(model => model.Name == name);
        var lod = mesh.RenderData.LODs.First(level =>
            level.PositionVertexBuffer?.Verts?.Length > 2 && level.IndexBuffer?.Length > 2);
        var vertices = lod.PositionVertexBuffer.Verts;
        var indices = lod.IndexBuffer.Buffer;
        using var output = new BinaryWriter(File.Create(Path.Combine(folder, id + ".mesh")));
        output.Write(vertices.Length);
        output.Write(indices.Length);
        foreach (var v in vertices) { output.Write(v.X); output.Write(v.Y); output.Write(v.Z); }
        foreach (var index in indices) output.Write((int)index);
        models[id] = new { name, materials = mesh.Materials.Select(m => m?.Name.Text),
            sections = lod.Sections.Select(s => new { s.FirstIndex, s.NumTriangles, s.MaterialIndex }) };
    }
    File.WriteAllText(Path.Combine(folder, "models.json"), JsonConvert.SerializeObject(models));
}
