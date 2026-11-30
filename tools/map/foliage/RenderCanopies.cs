using System.Numerics;
using System.Text.Json;

internal static class RenderCanopies
{
    private sealed record Texture(int Width,int Height,byte[] RGBA);
    private sealed record Material(Texture Texture, int Cutoff);
    private sealed record Vertex(Vector3 Position, Vector2 UV, Vector3 Normal);
    private sealed record Model(Vertex[] Vertices, int[] Indices, Material[] Materials);
    private static Vector3 ReadVector(BinaryReader r) => new(r.ReadSingle(),r.ReadSingle(),r.ReadSingle());
    private static Vector3 Vector(JsonElement a) => new(a[0].GetSingle(),a[1].GetSingle(),a[2].GetSingle());
    private static JsonElement Read(string root,string name) =>
        JsonDocument.Parse(File.ReadAllBytes(Path.Combine(root,name+".json"))).RootElement;

    private static void Render(string root, Model mesh, JsonElement view)
    {
        int w=view.GetProperty("size")[0].GetInt32(), h=view.GetProperty("size")[1].GetInt32();
        int width=w*2,height=h*2;
        var half=Vector(view.GetProperty("half"));
        var centre=Vector(view.GetProperty("center"));
        var basis=view.GetProperty("basis");var right=Vector(basis[0]);var down=Vector(basis[1]);var up=Vector(basis[2]);
        var sun=Vector3.Normalize(up*.83f-right*.39f-down*.42f);
        var positions=new Vector3[mesh.Vertices.Length];var illumination=new float[positions.Length];
        for(int i=0;i<positions.Length;i++){
            var v=mesh.Vertices[i];float z=Vector3.Dot(v.Position,up);
            positions[i]=new(((Vector3.Dot(v.Position,right)-centre.X)/half.X+1)*width/2,
                ((Vector3.Dot(v.Position,down)-centre.Y)/half.Y+1)*height/2,z);
            illumination[i]=.68f+.43f*Math.Abs(Vector3.Dot(v.Normal,sun))+.10f*Math.Clamp((z-centre.Z)/half.Z,-1,1);
        }
        var depth=new float[width*height]; Array.Fill(depth,float.NegativeInfinity);
        var colors=new byte[width*height*4];
        for(int i=0;i<mesh.Indices.Length;i+=3){
            int ia=mesh.Indices[i],ib=mesh.Indices[i+1],ic=mesh.Indices[i+2];
            var a=positions[ia];var b=positions[ib];var c=positions[ic];var u=b-a;var v=c-a;
            float det=u.X*v.Y-u.Y*v.X;if(Math.Abs(det)<.00001f)continue;
            int x0=Math.Max(0,(int)MathF.Ceiling(Math.Min(a.X,Math.Min(b.X,c.X))-.5f));
            int y0=Math.Max(0,(int)MathF.Ceiling(Math.Min(a.Y,Math.Min(b.Y,c.Y))-.5f));
            int x1=Math.Min(width-1,(int)MathF.Floor(Math.Max(a.X,Math.Max(b.X,c.X))-.5f));
            int y1=Math.Min(height-1,(int)MathF.Floor(Math.Max(a.Y,Math.Max(b.Y,c.Y))-.5f));
            var mat=mesh.Materials[i/3];var tex=mat.Texture;
            var uv=mesh.Vertices[ia].UV;var du=mesh.Vertices[ib].UV-uv;var dv=mesh.Vertices[ic].UV-uv;
            float inv=1/det, light=illumination[ia],ls=illumination[ib]-light,lt=illumination[ic]-light;
            for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
                float dx=x+.5f-a.X,dy=y+.5f-a.Y,s=(dx*v.Y-dy*v.X)*inv,t=(u.X*dy-u.Y*dx)*inv;
                if(s<0||t<0||s+t>1)continue;
                int pixel=y*width+x;float z=a.Z+s*u.Z+t*v.Z;
                if(z<depth[pixel])continue;
                var st=uv+s*du+t*dv;
                int tx=Math.Min(tex.Width-1,(int)((st.X-MathF.Floor(st.X))*tex.Width));
                int ty=Math.Min(tex.Height-1,(int)((st.Y-MathF.Floor(st.Y))*tex.Height));
                int at=(ty*tex.Width+tx)*4;
                if(tex.RGBA[at+3]<mat.Cutoff)continue;
                depth[pixel]=z;float shade=light+s*ls+t*lt;
                for(int k=0;k<3;k++)colors[pixel*4+k]=(byte)Math.Clamp(tex.RGBA[at+k]*shade,0,255);
                colors[pixel*4+3]=255;
            }
        }
        var output=new byte[w*h*4];
        for(int y=0;y<h;y++)for(int x=0;x<w;x++){
            int p=4*(y*w+x),sum=0,r=0,g=0,b=0;
            for(int j=0;j<2;j++)for(int i=0;i<2;i++){
                int q=4*((2*y+j)*width+2*x+i);
                if(colors[q+3]==0)continue;
                sum++;r+=colors[q];g+=colors[q+1];b+=colors[q+2];
            }
            if(sum==0)continue;
            output[p]=(byte)(r/sum);output[p+1]=(byte)(g/sum);output[p+2]=(byte)(b/sum);output[p+3]=(byte)((255*sum+2)/4);
        }
        File.WriteAllBytes(Path.Combine(root,"view-"+view.GetProperty("id").GetInt32()+".rgba"),output);
    }

    internal static void Main(string[] args)
    {
        var root=args.Single();
        var textures=Read(root,"textures").EnumerateObject().ToDictionary(k=>k.Name,k=>new Texture(
            k.Value.GetProperty("width").GetInt32(),k.Value.GetProperty("height").GetInt32(),
            File.ReadAllBytes(Path.Combine(root,k.Value.GetProperty("file").GetString()+".rgba"))));
        var materials=Read(root,"materials").EnumerateObject().ToDictionary(k=>k.Name,k=>new Material(
            textures[k.Value.GetProperty("texture").GetString()!],k.Value.GetProperty("cutout").GetBoolean()
                ? Math.Max(1,(int)Math.Ceiling(k.Value.GetProperty("threshold").GetDouble()*255)) : 0));
        var views=Read(root,"views").EnumerateArray().ToLookup(v=>v.GetProperty("mesh").GetInt32());
        var models=Read(root,"models").EnumerateObject().ToArray();
        Parallel.ForEach(models,new ParallelOptions{MaxDegreeOfParallelism=5},entry=>{
            int id=int.Parse(entry.Name);
            using var r=new BinaryReader(File.OpenRead(Path.Combine(root,id+".mesh")));
            var vertices=new Vertex[r.ReadInt32()];var indices=new int[r.ReadInt32()];
            for(int i=0;i<vertices.Length;i++)vertices[i]=new(ReadVector(r),new(r.ReadSingle(),r.ReadSingle()),ReadVector(r));
            for(int i=0;i<indices.Length;i++)indices[i]=r.ReadInt32();
            var faces=new Material[indices.Length/3];
            foreach(var section in entry.Value.GetProperty("sections").EnumerateArray())
                Array.Fill(faces,materials[section.GetProperty("material").GetString()!],section.GetProperty("first").GetInt32()/3,section.GetProperty("count").GetInt32());
            var model=new Model(vertices,indices,faces);
            foreach(var view in views[id])Render(root,model,view);
        });
        Console.WriteLine($"Rendered {views.Sum(g=>g.Count())} textured canopy views.");
    }
}
