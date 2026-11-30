// Invoke in the mounted Gateway CUE4Parse survey host after selecting foliage IDs.
using System;
using System.IO;
using System.Linq;
using System.Collections.Generic;
using CUE4Parse.UE4.Assets;
using CUE4Parse.UE4.Assets.Exports.Material;
using CUE4Parse.UE4.Assets.Exports.StaticMesh;
using CUE4Parse.UE4.Assets.Exports.Texture;
using Newtonsoft.Json;

void CaptureFoliage(CUE4Parse.FileProvider.IFileProvider provider, string surface)
{
    var folder = Path.Combine(surface,"foliage");
    var keys = JsonConvert.DeserializeObject<string[]>(File.ReadAllText(Path.Combine(surface,"keys.json")));
    var ids = JsonConvert.DeserializeObject<int[]>(File.ReadAllText(Path.Combine(folder,"ids.json")));
    var meshes = new Dictionary<int,object>();
    var materials = new Dictionary<string,object>();
    var textures = new Dictionary<string,object>();
    foreach (int id in ids) {
        var path=keys[id]; int split=path.LastIndexOf('.');
        var pkg=(IoPackage)provider.LoadPackage("TheIsle/Content/"+path.Substring(6,split-6));
        var mesh=pkg.ExportsLazy.Select(v=>v.Value).OfType<UStaticMesh>().Single(m=>m.Name==path[(split+1)..]);
        var lod=mesh.RenderData.LODs.First(l=>l.PositionVertexBuffer?.Verts?.Length>2 && l.IndexBuffer?.Length>2);
        var sections=new List<object>();
        foreach (var section in lod.Sections) {
            var slot=mesh.Materials[section.MaterialIndex];
            var materialPath=slot.GetPathName();
            if (!materials.ContainsKey(materialPath)) {
                var material=slot.Load<UMaterialInstanceConstant>() ?? throw new InvalidDataException(materialPath);
                var parameters=new Dictionary<string,UTexture2D>();
                for(var m=material; m!=null; m=m.Parent as UMaterialInstanceConstant)
                    foreach(var p in m.TextureParameterValues)
                        if((p.Name=="Albedo Map" || p.Name=="Albedo Trunk" || p.Name=="Albedo") && !parameters.ContainsKey(p.Name) && p.ParameterValue?.Load<UTexture2D>() is UTexture2D t)
                            parameters.Add(p.Name,t);
                var tex=new[]{"Albedo Map","Albedo Trunk","Albedo"}.Select(name=>parameters.GetValueOrDefault(name)).First(t=>t!=null);
                var texturePath=tex.GetPathName();
                if(!textures.ContainsKey(texturePath)){
                    var mip=tex.PlatformData.Mips.Where(m=>m.SizeX<=1024 && m.SizeY<=1024).OrderByDescending(m=>m.SizeX).First();
                    var data=mip.BulkData.Data ?? throw new InvalidDataException(texturePath);
                    var file="tex-"+textures.Count+".blocks";
                    File.WriteAllBytes(Path.Combine(folder,file),data);
                    textures[texturePath]=new{file,width=mip.SizeX,height=mip.SizeY,format=tex.PlatformData.PixelFormat};
                }
                var props=material.BasePropertyOverrides;
                materials[materialPath]=new{texture=texturePath,cutout=(int)props.BlendMode==1,threshold=props.OpacityMaskClipValue};
            }
            sections.Add(new{first=section.FirstIndex,count=section.NumTriangles,material=materialPath});
        }
        var points=lod.PositionVertexBuffer.Verts; var indices=lod.IndexBuffer.Buffer;
        using(var output=new BinaryWriter(File.Create(Path.Combine(folder,id+".mesh")))){
            output.Write(points.Length);output.Write(indices.Length);
            for(int i=0;i<points.Length;i++){
                var pt=points[i];var node=lod.VertexBuffer.UV[i];var uv=node.UV[0];var normal=node.Normal[^1];
                output.Write(pt.X);output.Write(pt.Y);output.Write(pt.Z);
                output.Write(uv.U);output.Write(uv.V);
                output.Write(normal.X);output.Write(normal.Y);output.Write(normal.Z);
            }
            foreach(var index in indices)output.Write((int)index);
        }
        meshes[id]=new{name=mesh.Name,sections};
    }
    File.WriteAllText(Path.Combine(folder,"models.json"),JsonConvert.SerializeObject(meshes));
    File.WriteAllText(Path.Combine(folder,"materials.json"),JsonConvert.SerializeObject(materials));
    File.WriteAllText(Path.Combine(folder,"textures.json"),JsonConvert.SerializeObject(textures));
}
