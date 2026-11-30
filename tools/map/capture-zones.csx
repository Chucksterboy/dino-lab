// Run after the local CUE4Parse provider has mounted the installed Gateway build.
// Read the export index without constructing the spawner actor itself.
void CaptureZones(CUE4Parse.FileProvider.IFileProvider provider, string captureDirectory) {
var folder=Path.Combine(captureDirectory,"zones");
Directory.CreateDirectory(folder);
using var records=new StreamWriter(Path.Combine(folder,"native-zones.ndjson"));
foreach(var line in File.ReadLines(Path.Combine(captureDirectory,"cells0.tsv"))){
    var path=line.Split('\t')[0];
    if(!path.EndsWith(".umap",StringComparison.OrdinalIgnoreCase))continue;
    var pkg=(CUE4Parse.UE4.Assets.IoPackage)provider.LoadPackage(path[..^5]);
    var entries=pkg.ExportMap;
    byte[]? data=null;
    for(int actor=0;actor<entries.Length;actor++){
        var entry=entries[actor];
        if(pkg.ResolveObjectIndex(entry.ClassIndex)?.Name.Text!="BP_EdiblePlantsSpawnable_C")continue;
        var id=pkg.CreateFNameFromMappedName(entry.ObjectName).Text;
        data??=provider.Files[path].Read();
        var payload=System.Text.Encoding.ASCII.GetString(data,checked(pkg.Summary.TotalHeaderSize+(int)entry.CookedSerialOffset),checked((int)entry.CookedSerialSize));
        var label=System.Text.RegularExpressions.Regex.Match(payload,@"EPS_[A-Za-z0-9_]+").Value;
        var components=new Dictionary<string,object>();
        for(int i=0;i<entries.Length;i++){
            var outer=entries[i].OuterIndex;if(!outer.IsExport||(int)outer.AsExport!=actor)continue;
            var name=pkg.CreateFNameFromMappedName(entries[i].ObjectName).Text;
            if(name=="Box"||name=="Sphere"||name=="AreaSpline"||name=="SceneRootComponent")components.Add(name,pkg.ExportsLazy[i].Value);
        }
        records.WriteLine(Newtonsoft.Json.JsonConvert.SerializeObject(new{id,label,components}));
    }
}
}
