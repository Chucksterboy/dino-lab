// Run inside the mounted Gateway survey host for Steam build 27525491.
// The graze interaction tests the physical surface under the player (type 19).
void CaptureGastroliths(CUE4Parse.FileProvider.IFileProvider provider, string directory)
{
    const int side = 254, vertices = 255 * 255, quads = side * side;
    var gravel = provider.LoadPackage("TheIsle/Content/TheIsle/MaterialLibrary/PhysicalMaterials/PM_Gravel");
    var surface = Newtonsoft.Json.Linq.JArray.Parse(Newtonsoft.Json.JsonConvert.SerializeObject(gravel.GetExports().ToArray()));
    if ((string?)surface[0]?["Properties"]?["SurfaceType"] != "EPhysicalSurface::SurfaceType19")
        throw new InvalidDataException("Check the grazing surface for this build.");

    var path = provider.Files.Keys.Single(p => p.EndsWith("/Gateway/Gateway.umap"));
    var map = (CUE4Parse.UE4.Assets.IoPackage)provider.LoadPackage(path[..^5]);
    var bytes = provider.SaveAsset(path);
    var seen = new HashSet<(int, int)>();
    var samples = new byte[8128 * 8128];
    int sections = 0;
    for (int i = 0; i < map.ExportMap.Length; i++)
    {
        var entry = map.ExportMap[i];
        if (!map.CreateFNameFromMappedName(entry.ObjectName).Text.StartsWith("LandscapeHeightfieldCollisionComponent")) continue;
        var obj = map.ExportsLazy[i].Value;
        var props = Newtonsoft.Json.Linq.JObject.Parse(Newtonsoft.Json.JsonConvert.SerializeObject(obj))["Properties"]!;
        var x = (int?)props["SectionBaseX"] ?? 0;
        var y = (int?)props["SectionBaseY"] ?? 0;
        if (x < 0 || y < 0 || x >= 8128 || y >= 8128 || x % side != 0 || y % side != 0 ||
            !seen.Add((x, y)) || (int?)props["CollisionSizeQuads"] != side || (float?)props["CollisionScale"] != 1)
            throw new InvalidDataException($"Unexpected landscape section {i}");

        // The per-quad material indices follow the Chaos height samples and their 48-byte metadata.
        // Validate both array lengths before using the section's own material table.
        var materials = props["CookedPhysicalMaterials"]!.Select(m => (string?)m["ObjectPath"]).ToArray();
        int index = Array.IndexOf(materials, "/Game/TheIsle/MaterialLibrary/PhysicalMaterials/PM_Gravel.0");
        if (index < 0) continue;
        sections++;
        int offset = checked(map.Summary.TotalHeaderSize + (int)entry.CookedSerialOffset);
        var block = bytes.AsSpan(offset, (int)entry.CookedSerialSize);
        int heights = block.IndexOf(BitConverter.GetBytes(vertices));
        int start = heights + 4 + 2 * vertices + 48;
        if (heights < 0 || heights > 1024 || BitConverter.ToInt32(block.Slice(start, 4)) != quads)
            throw new InvalidDataException($"Unexpected heightfield format in section {i}");
        var ids = block.Slice(start + 4, quads);
        for (int j = 0; j < quads; j++)
        {
            if (ids[j] >= materials.Length && ids[j] != 255) throw new InvalidDataException($"Unknown material in {i}");
            if (ids[j] == index) samples[(y + j / side) * 8128 + x + j % side] = 1;
        }
    }
    if (seen.Count != 1024 || sections == 0) throw new InvalidDataException("Incomplete Gateway landscape");
    File.WriteAllBytes(Path.Combine(directory, "gravel.u8"), samples);
    Console.WriteLine($"{sections}/{seen.Count} sections, {samples.Count(v => v == 1)} gravel quads");
}
