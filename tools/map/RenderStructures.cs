using System.Numerics;
using System.Runtime.InteropServices;
using System.Text.Json;

internal static class RenderStructures
{
    private const int Tile = 384, HeightSide = 8192;
    private const float Edge = 614400f;

    private sealed record Mesh(Vector3[] Points, int[] Faces, Vector3 Centre, Vector3 Half,
        byte R, byte G, byte B, RockSurface? Rock, bool IsBridge, bool CrossesWater);
    private sealed record Instance(Mesh Mesh, Vector3 Position, Quaternion Orientation, Vector3 Scale);
    private static Vector3 Vector(JsonElement a) => new(a[0].GetSingle(), a[1].GetSingle(), a[2].GetSingle());
    private static Vector3 Vector(BinaryReader r) => new(r.ReadSingle(), r.ReadSingle(), r.ReadSingle());
    private static Vector3 World(Vector3 point, Instance item) =>
        Vector3.Transform(point * item.Scale, item.Orientation) + item.Position;

    private static float[] Elevation(string path)
    {
        using var reader = new BinaryReader(File.OpenRead(path));
        var header = reader.ReadBytes(8);
        if (header[0] != 0x93 || header[6] != 1) throw new InvalidDataException(path);
        reader.ReadBytes(reader.ReadUInt16());
        var values = new float[HeightSide * HeightSide];
        reader.BaseStream.ReadExactly(MemoryMarshal.AsBytes(values.AsSpan()));
        return values;
    }

    private static double Sample(float[] heights, double x, double y)
    {
        x = Math.Clamp(x, 0, HeightSide - 1.001);
        y = Math.Clamp(y, 0, HeightSide - 1.001);
        int col = (int)x, row = (int)y, p = col + row * HeightSide;
        double fx = x-col, fy = y-row;
        return (1-fy) * (heights[p] * (1-fx) + heights[p+1]*fx)
             + fy * (heights[p+HeightSide]*(1-fx) + heights[p+HeightSide+1]*fx);
    }

    private static readonly Vector3 Sun = Vector3.Normalize(new(-.48f,-.55f,.69f));
    private static void Draw(Instance item, int tx, int ty, float step, float[] depth, byte[] rgba, bool[]? wet)
    {
        var mesh = item.Mesh;
        var vertices = System.Buffers.ArrayPool<Vector3>.Shared.Rent(mesh.Points.Length);
        var rock = mesh.Rock;
        var lightAtVertex = rock is null ? null : System.Buffers.ArrayPool<float>.Shared.Rent(mesh.Points.Length);
        var localSun = Vector3.Transform(Sun,Quaternion.Conjugate(item.Orientation));
        try {
            for (int i=0; i<mesh.Points.Length; i++) {
                // Transform relative to the tile, preserving thin rails and the
                // crane lattice even when the world position exceeds 500,000 cm.
                if (mesh.CrossesWater) {
                    var delta = Vector3.Transform(mesh.Points[i]*item.Scale,item.Orientation);
                    float ox=item.Position.X-(tx*Tile*step-Edge),oy=item.Position.Y-(ty*Tile*step-Edge);
                    vertices[i] = new((ox+delta.X)/step,(oy+delta.Y)/step,item.Position.Z+delta.Z);
                } else {
                    var w = World(mesh.Points[i], item);
                    vertices[i] = new((w.X+Edge)/step-tx*Tile, (w.Y+Edge)/step-ty*Tile, w.Z);
                }
                if (rock is not null) {
                    var n = Vector3.Normalize(rock.Normals[i] / item.Scale);
                    lightAtVertex![i] = .67f + .54f*Math.Max(0,Vector3.Dot(n,localSun));
                }
            }
            for (int i=0; i<mesh.Faces.Length; i+=3) {
                var a=vertices[mesh.Faces[i]];
                var b=vertices[mesh.Faces[i+1]];
                var c=vertices[mesh.Faces[i+2]];
                var u=b-a; var v=c-a;
                float det=u.X*v.Y-u.Y*v.X;
                if(Math.Abs(det)<.00001f)continue;
                int x0=Math.Max(0,(int)MathF.Ceiling(Math.Min(a.X,Math.Min(b.X,c.X))-.5f));
                int y0=Math.Max(0,(int)MathF.Ceiling(Math.Min(a.Y,Math.Min(b.Y,c.Y))-.5f));
                int x1=Math.Min(Tile-1,(int)MathF.Floor(Math.Max(a.X,Math.Max(b.X,c.X))-.5f));
                int y1=Math.Min(Tile-1,(int)MathF.Floor(Math.Max(a.Y,Math.Max(b.Y,c.Y))-.5f));
                if(x1<x0||y1<y0)continue;
                float inv=1/det;
                Vector3 normal=Vector3.Normalize(new((u.Y*v.Z-u.Z*v.Y)/step,(u.Z*v.X-u.X*v.Z)/step,det));
                float light=.74f+.25f*Math.Sign(det)*Vector3.Dot(normal,new(-.35f,-.48f,.805f));
                Vector2 uv=default, du=default, dv=default;
                RockTexture.Level? texture=null;
                float shadeA=0, shadeB=0, shadeC=0;
                if (rock is not null) {
                    int ia=mesh.Faces[i], ib=mesh.Faces[i+1], ic=mesh.Faces[i+2];
                    uv=rock.UV[ia]; du=rock.UV[ib]-uv; dv=rock.UV[ic]-uv;
                    texture=rock.Faces[i/3].Select((du*v.Y-dv*u.Y)*inv, (dv*u.X-du*v.X)*inv);
                    shadeA=lightAtVertex![ia]; shadeB=lightAtVertex[ib]-shadeA; shadeC=lightAtVertex[ic]-shadeA;
                }
                for(int y=y0;y<=y1;y++){
                    float dy=y+.5f-a.Y;
                    for(int x=x0;x<=x1;x++){
                        float dx=x+.5f-a.X, s=(dx*v.Y-dy*v.X)*inv, t=(u.X*dy-u.Y*dx)*inv;
                        if(s<0||t<0||s+t>1)continue;
                        int p=y*Tile+x;
                        // A raised quay becomes solid ground for equipment on its footprint.
                        // Unsupported objects and submerged triangles still fail the depth test.
                        if(wet is not null && wet[p] && !mesh.CrossesWater)continue;
                        float z=a.Z+s*u.Z+t*v.Z;
                        if(z<depth[p])continue;
                        depth[p]=z;
                        if(wet is not null && mesh.CrossesWater)wet[p]=false;
                        if (texture is not null) {
                            texture.Paint(uv+s*du+t*dv, shadeA+s*shadeB+t*shadeC, rgba, p*4);
                            rgba[p*4+3]=255;
                            continue;
                        }
                        int grain=unchecked((x+tx*Tile)*32833 ^ (y+ty*Tile)*719 ^ (int)z);
                        float shade=light + ((grain & 31)-15)*.0013f;
                        if(mesh.IsBridge){
                            // Joint lines follow the actual 3 m modules, including sloped and mirrored ends.
                            var local=mesh.Points[mesh.Faces[i]]*(1-s-t)+mesh.Points[mesh.Faces[i+1]]*s+mesh.Points[mesh.Faces[i+2]]*t;
                            float across=Math.Abs(local.Y);
                            bool rail=across>530, kerb=across>456;
                            float seam=Math.Abs(local.X-300*MathF.Round(local.X/300));
                            float band=rail ? (local.Z>185?1.34f:.61f) : kerb?1.17f : across>433?.62f : 1;
                            if(seam<7 && !rail)band*=.77f;
                            if(across>381 && across<396)band*=1.25f;
                            if(rail && seam<25)band*=.8f;
                            shade*=band;
                            rgba[4*p]=(byte)(shade*(rail?149:kerb?166:111));
                            rgba[4*p+1]=(byte)(shade*(rail?157:kerb?161:121));
                            rgba[4*p+2]=(byte)(shade*(rail?154:kerb?143:120));
                            rgba[4*p+3]=255;
                            continue;
                        }
                        rgba[4*p]=(byte)(mesh.R*shade);
                        rgba[4*p+1]=(byte)(mesh.G*shade);
                        rgba[4*p+2]=(byte)(mesh.B*shade);
                        rgba[4*p+3]=255;
                    }
                }
            }
        } finally {
            System.Buffers.ArrayPool<Vector3>.Shared.Return(vertices);
            if(lightAtVertex is not null) System.Buffers.ArrayPool<float>.Shared.Return(lightAtVertex);
        }
    }

    public static int Main(string[] args)
    {
        bool geology = args.Length==2 && args[1]=="--geology";
        if(args.Length!=1 && !geology)throw new ArgumentException("Pass the surface capture directory and optionally --geology.");
        int grid=geology ? 128 : 256;
        float step=2*Edge/(Tile*grid);
        var root=Path.GetFullPath(args[0]);
        var target=Path.Combine(root,geology ? "geology-raster" : "architecture-raster"); Directory.CreateDirectory(target);
        var catalog=JsonDocument.Parse(File.ReadAllText(Path.Combine(root,"catalog.json"))).RootElement;
        var keys=JsonDocument.Parse(File.ReadAllText(Path.Combine(root,"keys.json"))).RootElement;
        const string bridgePath="/Game/TheIsle/Art/Human/Structures/Bridges/Meshes/";
        var crossings=JsonSerializer.Deserialize<HashSet<string>>(File.ReadAllText(Path.Combine(AppContext.BaseDirectory,"waterfront.json")))!;
        var colors=JsonDocument.Parse(File.ReadAllText(Path.Combine(root,"building-colors.json"))).RootElement;
        var rockDir=Path.Combine(root,"geology");
        JsonElement models=geology ? JsonDocument.Parse(File.ReadAllText(Path.Combine(rockDir,"models.json"))).RootElement : default;
        var textures=new Dictionary<string,RockTexture>();
        RockTexture Texture(string name) => textures.TryGetValue(name,out var t) ? t : textures[name]=new(Path.Combine(rockDir,name+".rgb"));
        var meshes=new Dictionary<int,Mesh>();
        for(int i=0;i<catalog.GetArrayLength();i++){
            JsonElement model=default;
            if(geology ? !models.TryGetProperty(i.ToString(),out model) : colors[i].ValueKind!=JsonValueKind.Array)continue;
            using var reader=new BinaryReader(File.OpenRead(geology ? Path.Combine(rockDir,i+".mesh") : Path.Combine(root,"meshes",i+".bin")));
            var points=new Vector3[reader.ReadInt32()];var faces=new int[reader.ReadInt32()];
            var surface=geology ? new RockSurface(points.Length,faces.Length,model,Texture) : null;
            for(int j=0;j<points.Length;j++){
                points[j]=Vector(reader);
                if(surface is not null){surface.UV[j]=new(reader.ReadSingle(),reader.ReadSingle());surface.Normals[j]=Vector(reader);}
            }
            for(int j=0;j<faces.Length;j++)faces[j]=reader.ReadInt32();
            bool bridge=!geology && keys[i].GetString() is bridgePath+"SM_Bridge_Heavy.SM_Bridge_Heavy" or bridgePath+"SM_Bridge_Heavy_End.SM_Bridge_Heavy_End";
            meshes[i]=new(points,faces,Vector(catalog[i].GetProperty("origin")),Vector(catalog[i].GetProperty("extent")),
                geology?(byte)0:colors[i][0].GetByte(),geology?(byte)0:colors[i][1].GetByte(),geology?(byte)0:colors[i][2].GetByte(),surface,
                bridge, !geology && crossings.Contains(keys[i].GetString()!));
        }
        var tiles=new Dictionary<int,List<Instance>>();int instances=0;
        var ground=Elevation(Path.Combine(root,"ground-cm.npy"));
        var dry=Elevation(Path.Combine(root,"dry-clearance-cm.npy"));
        using(var reader=new BinaryReader(File.OpenRead(Path.Combine(root,"world.bin")))){
            while(reader.BaseStream.Position<reader.BaseStream.Length){
                int id=reader.ReadUInt16();
                if(!meshes.TryGetValue(id,out var mesh)){reader.BaseStream.Seek(40,SeekOrigin.Current);continue;}
                var pos=Vector(reader);
                var q=new Quaternion(reader.ReadSingle(),reader.ReadSingle(),reader.ReadSingle(),reader.ReadSingle());
                var item=new Instance(mesh,pos,Quaternion.Normalize(q),Vector(reader));
                var centre=World(mesh.Centre,item);
                if(geology && (item.Scale.X*item.Scale.Y*item.Scale.Z==0 || Sample(dry,(centre.X+Edge)/150.0,(centre.Y+Edge)/150.0)<=0))continue;
                var h=mesh.Half*item.Scale;
                var size=Vector3.Abs(Vector3.Transform(new Vector3(h.X,0,0),item.Orientation))
                    +Vector3.Abs(Vector3.Transform(new Vector3(0,h.Y,0),item.Orientation))
                    +Vector3.Abs(Vector3.Transform(new Vector3(0,0,h.Z),item.Orientation));
                int Cell(float value)=>(int)MathF.Floor((value+Edge)/(step*Tile));
                for(int y=Math.Max(0,Cell(centre.Y-size.Y));y<=Math.Min(grid-1,Cell(centre.Y+size.Y));y++)
                    for(int x=Math.Max(0,Cell(centre.X-size.X));x<=Math.Min(grid-1,Cell(centre.X+size.X));x++){
                        int k=y*grid+x;
                        if(!tiles.TryGetValue(k,out var bucket))tiles[k]=bucket=new();
                        bucket.Add(item);
                    }
                instances++;
            }
        }
        Console.WriteLine($"{instances} placed meshes, {tiles.Count} candidate tiles.");
        var written=new System.Collections.Concurrent.ConcurrentBag<int>();
        Parallel.ForEach(tiles,new ParallelOptions{MaxDegreeOfParallelism=6},entry=>{
            int tx=entry.Key%grid,ty=entry.Key/grid;
            var depth=new float[Tile*Tile];var pixels=new byte[Tile*Tile*4];
            var wet=entry.Value.Any(i=>i.Mesh.CrossesWater) ? new bool[Tile*Tile] : null;
            for(int y=0;y<Tile;y++)for(int x=0;x<Tile;x++){
                double gx=(tx*Tile+x+.5)*step/150, gy=(ty*Tile+y+.5)*step/150;
                int p=y*Tile+x;
                double clearance=Sample(dry,gx,gy);
                if(clearance>0.001)depth[p]=(float)Sample(ground,gx,gy)-2;
                else if(wet is null)depth[p]=float.PositiveInfinity;
                else {
                    wet[p]=true;
                    // Decks and their landings must clear the actual water elevation.
                    depth[p]=MathF.BitIncrement((float)(Sample(ground,gx,gy)-clearance));
                }
            }
            if(wet is not null)
                foreach(var item in entry.Value)if(item.Mesh.CrossesWater)Draw(item,tx,ty,step,depth,pixels,wet);
            foreach(var item in entry.Value)if(!item.Mesh.CrossesWater)Draw(item,tx,ty,step,depth,pixels,wet);
            for(int a=3;a<pixels.Length;a+=4)if(pixels[a]!=0){
                if(geology) {
                    // Sample visible rock at the game landscape grid so buried foliage can be culled.
                    const int stride=6, side=Tile/stride;
                    using var heights=new BinaryWriter(File.Create(Path.Combine(target,entry.Key+".heights")));
                    for(int y=0;y<side;y++)for(int x=0;x<side;x++){
                        int sample=y*stride*Tile+x*stride;
                        heights.Write(pixels[sample*4+3]==0 ? float.NegativeInfinity : depth[sample]);
                    }
                }
                File.WriteAllBytes(Path.Combine(target,entry.Key+".rgba"),pixels); written.Add(entry.Key);break;
            }
        });
        File.WriteAllText(Path.Combine(target,"tiles.json"),JsonSerializer.Serialize(written.Order().ToArray()));
        Console.WriteLine($"Rendered {written.Count} surface tiles at {step} cm per pixel.");
        return 0;
    }
}
