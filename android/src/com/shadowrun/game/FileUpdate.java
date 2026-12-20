package com.shadowrun.game;

import android.content.Context;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import java.util.zip.GZIPInputStream;
import java.util.zip.Inflater;
import java.util.zip.InflaterInputStream;
import org.json.*;

/**
 * Differential updates of the game's web files (tools/update_files.py, user 2026-12-20: "I would prefer to only Download
 * differences Files in both Android and PC and update through those").
 *
 * The APK carries assets/web/update-files.json: every web file with its size and SHA-256, and "native", a fingerprint
 * of the app's own code. A release uploads the same list for its APK plus where each file's bytes sit in that APK
 * (<name>-files.json.gz). plan() compares the two; start() fetches only the changed files' bytes from the release APK
 * with HTTP range requests, checks each one's SHA-256 and puts them in files/web-update/current, which open() serves
 * before the APK's own files. A player who skipped releases jumps straight to the newest. When "native" differs, files
 * alone cannot update the app and the game offers the full APK instead. Installing an APK (by hand or the full update)
 * drops the downloaded files, so the APK's own newer files take over.
 */
final class FileUpdate {
    /** Release downloads must start with this (set by tools/build_android.py for an edition with "updates"; empty = off). */
    static final String RELEASES="";
    private static final String LIST="update-files.json";
    private static final Object LOCK=new Object();
    private static volatile Overlay overlay;
    private static Map<String,String[]> base;
    private static String baseNative="",baseVersion="";

    /** The downloaded files in use: their folder and the full installed list after them. */
    private static final class Overlay {
        final File dir;final Map<String,String[]> files;final String version;
        Overlay(File dir,Map<String,String[]> files,String version){this.dir=dir;this.files=files;this.version=version;}
    }

    private static File root(Context c){return new File(c.getFilesDir(),"web-update");}
    private static long stamp(Context c){
        try{android.content.pm.PackageInfo p=c.getPackageManager().getPackageInfo(c.getPackageName(),0);return p.lastUpdateTime^p.getLongVersionCode();}
        catch(Exception e){return 0;}
    }

    private static boolean started;
    /** The APK's own list, read only when downloaded files are in use or an update is planned (it is about 2 MB). */
    private static void loadBase(Context c){
        synchronized(LOCK){
            if(base!=null)return;
            try(InputStream in=c.getAssets().open("web/"+LIST)){
                JSONObject doc=new JSONObject(read(in));baseNative=doc.optString("native");baseVersion=doc.optString("version");
                base=files(doc.getJSONObject("files"));
            }catch(IOException|JSONException e){base=new HashMap<>();}
        }
    }
    static void init(Context c){
        synchronized(LOCK){
            if(started)return;
            started=true;
            File current=new File(root(c),"current");
            if(!new File(current,"state.json").isFile()){delete(root(c));return;}
            loadBase(c);
            try{
                JSONObject state=new JSONObject(read(new FileInputStream(new File(current,"state.json"))));
                if(state.optLong("apk")!=stamp(c))throw new IOException("A newer APK was installed.");
                overlay=new Overlay(new File(current,"files"),files(state.getJSONObject("files")),state.optString("version"));
            }catch(IOException|JSONException e){overlay=null;delete(root(c));}
        }
    }

    /** The file for a web path: a downloaded one, the APK's own, or null when an update removed it. */
    static InputStream open(Context c,String path) throws IOException {
        init(c);
        Overlay o=overlay;
        if(o!=null&&!LIST.equals(path)){
            String[] want=o.files.get(path);
            if(want==null)throw new FileNotFoundException(path);
            String[] had=base.get(path);
            if(had==null||!had[1].equals(want[1]))return new FileInputStream(new File(o.dir,path));
        }
        return c.getAssets().open("web/"+path);
    }

    // ---- status shared with the game (ShadowNative.filesUpdate*) ----
    private static volatile String state="idle",error="",version="";
    private static volatile long done,total;
    private static volatile int count,removed;
    private static volatile Thread worker;
    private static volatile Plan plan;
    private static final class Plan {
        String archive;long size;String version;Map<String,String[]> files;List<long[]> groups=new ArrayList<>();List<String> paths=new ArrayList<>();
        Map<String,Object[]> entries=new HashMap<>();List<String> keep=new ArrayList<>();
    }

    static String status(){
        try{return new JSONObject().put("state",state).put("error",error).put("version",version).put("done",done).put("total",total)
            .put("files",count).put("removed",removed).put("installed",overlay!=null?overlay.version:"").toString();}
        catch(JSONException e){return "{\"state\":\"error\"}";}
    }

    static synchronized void plan(Context c,String listUrl,String archiveUrl){
        if(worker!=null&&worker.isAlive())return;
        state="planning";error="";done=0;total=0;plan=null;
        worker=new Thread(() -> {
            try{plan=makePlan(c,listUrl,archiveUrl);}
            catch(NeedApk e){state="native";}
            catch(Exception e){error=message(e);state="error";}
        },"Files-update-plan");worker.start();
    }
    static synchronized void start(Context c){
        if((worker!=null&&worker.isAlive())||plan==null||!"planned".equals(state))return;
        state="downloading";
        worker=new Thread(() -> {
            try{fetch(c,plan);state="ready";}
            catch(Exception e){error=message(e);state="error";delete(new File(root(c),"next"));}
        },"Files-update");worker.start();
    }

    private static final class NeedApk extends Exception {}
    private static String message(Exception e){String m=e.getMessage();return m==null||m.isEmpty()?"The update could not be downloaded. Please try again.":m;}

    private static Plan makePlan(Context c,String listUrl,String archiveUrl) throws Exception {
        init(c);loadBase(c);
        if(RELEASES.isEmpty()||!listUrl.startsWith(RELEASES)||!archiveUrl.startsWith(RELEASES))throw new IOException("Unexpected download address.");
        JSONObject remote;
        HttpURLConnection conn=open(listUrl,-1,-1);
        try(InputStream in=new GZIPInputStream(new BufferedInputStream(conn.getInputStream()))){
            if(conn.getResponseCode()!=200)throw new IOException("Could not read the update (HTTP "+conn.getResponseCode()+").");
            remote=new JSONObject(read(in));
        }finally{conn.disconnect();}
        if(remote.optInt("format")!=1||!remote.has("archive"))throw new NeedApk();
        if(!baseNative.equals(remote.optString("native")))throw new NeedApk();
        Overlay o=overlay;
        Map<String,String[]> installed=o!=null?o.files:base;
        Plan p=new Plan();p.archive=archiveUrl;p.size=remote.getJSONObject("archive").getLong("size");p.version=remote.getString("version");p.files=new HashMap<>();
        JSONObject files=remote.getJSONObject("files");
        List<Object[]> need=new ArrayList<>();
        for(Iterator<String> it=files.keys();it.hasNext();){
            String path=it.next();JSONArray v=files.getJSONArray(path);
            if(!safe(path))throw new IOException("The update lists an unsafe file name.");
            String[] want={String.valueOf(v.getLong(0)),v.getString(1)};p.files.put(path,want);
            String[] inApk=base.get(path);
            if(inApk!=null&&inApk[1].equals(want[1]))continue;
            String[] had=o!=null?o.files.get(path):null;
            if(had!=null&&had[1].equals(want[1])&&new File(o.dir,path).length()==v.getLong(0)){p.keep.add(path);continue;}
            need.add(new Object[]{path,v.getLong(0),v.getString(1),v.getLong(2),v.getLong(3),v.getInt(4)});
        }
        int gone=0;for(String path:installed.keySet())if(!p.files.containsKey(path))gone++;
        need.sort((a,b)->Long.compare((Long)a[3],(Long)b[3]));
        long[] g=null;
        for(Object[] e:need){
            long first=(Long)e[3],end=first+(Long)e[4]-1;
            if(g!=null&&first-g[1]<=262144&&end-g[0]<33554432)g[1]=Math.max(g[1],end);else{g=new long[]{first,end};p.groups.add(g);}
            p.entries.put((String)e[0],e);p.paths.add((String)e[0]);
        }
        long bytes=0;for(long[] x:p.groups)bytes+=x[1]-x[0]+1;
        version=p.version;count=need.size();removed=gone;total=bytes;state="planned";
        return p;
    }

    private static void fetch(Context c,Plan p) throws Exception {
        File next=new File(root(c),"next"),dir=new File(next,"files");delete(next);
        if(!dir.mkdirs())throw new IOException("Could not make room for the update.");
        done=0;
        // Files the current download set already has in their newest form are linked (or copied) over.
        Overlay o=overlay;
        for(String path:p.keep){
            File from=new File(o.dir,path),to=new File(dir,path);to.getParentFile().mkdirs();
            try{java.nio.file.Files.createLink(to.toPath(),from.toPath());}catch(Exception e){copy(from,to);}
        }
        byte[] buf=new byte[256*1024];
        int index=0;
        for(long[] g:p.groups){
            File part=new File(next,"part");
            HttpURLConnection conn=open(p.archive,g[0],g[1]);
            try{
                if(conn.getResponseCode()!=206||!("bytes "+g[0]+"-"+g[1]+"/"+p.size).equals(conn.getHeaderField("Content-Range")))throw new IOException("GitHub did not send the requested part of the update.");
                try(InputStream in=conn.getInputStream();OutputStream out=new FileOutputStream(part)){
                    long left=g[1]-g[0]+1;int n;
                    while(left>0&&(n=in.read(buf,0,(int)Math.min(buf.length,left)))>0){if(Thread.interrupted())throw new InterruptedIOException();out.write(buf,0,n);left-=n;done+=n;}
                    if(left!=0)throw new EOFException("The update download was cut off. Please try again.");
                }
            }finally{conn.disconnect();}
            try(RandomAccessFile in=new RandomAccessFile(part,"r")){
                for(;index<p.paths.size();index++){
                    Object[] e=p.entries.get(p.paths.get(index));long at=(Long)e[3];
                    if(at>g[1])break;
                    File to=new File(dir,(String)e[0]);to.getParentFile().mkdirs();
                    in.seek(at-g[0]);
                    InputStream raw=new BoundedInput(in,(Long)e[4]);
                    Inflater inflater=((Integer)e[5])==8?new Inflater(true):null;
                    InputStream body=inflater!=null?new InflaterInputStream(raw,inflater,65536):raw;
                    MessageDigest sha=MessageDigest.getInstance("SHA-256");long size=0;int n;
                    try(OutputStream out=new FileOutputStream(to)){while((n=body.read(buf))>0){sha.update(buf,0,n);out.write(buf,0,n);size+=n;}}
                    finally{if(inflater!=null)inflater.end();}
                    if(size!=(Long)e[1]||!hex(sha.digest()).equals(e[2]))throw new IOException("A downloaded file is damaged. Please try again.");
                }
            }
            part.delete();
        }
        // The new installed list, then the swap: current -> old, next -> current.
        JSONObject files=new JSONObject();
        for(Map.Entry<String,String[]> e:p.files.entrySet())files.put(e.getKey(),new JSONArray().put(Long.parseLong(e.getValue()[0])).put(e.getValue()[1]));
        JSONObject doc=new JSONObject().put("version",p.version).put("apk",stamp(c)).put("files",files);
        try(OutputStream out=new FileOutputStream(new File(next,"state.json"))){out.write(doc.toString().getBytes(StandardCharsets.UTF_8));}
        synchronized(LOCK){
            File current=new File(root(c),"current"),old=new File(root(c),"old");delete(old);
            if(current.exists()&&!current.renameTo(old))throw new IOException("Could not install the update.");
            if(!next.renameTo(current)){old.renameTo(current);throw new IOException("Could not install the update.");}
            overlay=new Overlay(new File(current,"files"),p.files,p.version);
        }
        delete(new File(root(c),"old"));
    }

    /** Reads at most limit bytes from a RandomAccessFile at its current position. */
    private static final class BoundedInput extends InputStream {
        private final RandomAccessFile f;private long left;
        BoundedInput(RandomAccessFile f,long left){this.f=f;this.left=left;}
        @Override public int read() throws IOException {if(left<=0)return -1;left--;return f.read();}
        @Override public int read(byte[] b,int off,int len) throws IOException {if(left<=0)return -1;int n=f.read(b,off,(int)Math.min(len,left));if(n>0)left-=n;return n;}
    }

    private static HttpURLConnection open(String address,long first,long last) throws IOException {
        URL url=new URL(address);
        for(int redirects=0;redirects<6;redirects++){
            if(!UpdatePolicy.allowed(url))throw new IOException("Unexpected download address.");
            HttpURLConnection c=(HttpURLConnection)url.openConnection();
            c.setConnectTimeout(20000);c.setReadTimeout(60000);c.setInstanceFollowRedirects(false);
            c.setRequestProperty("User-Agent","Rogue-Duelist-Updater");c.setRequestProperty("Accept-Encoding","identity");
            if(first>=0)c.setRequestProperty("Range","bytes="+first+"-"+last);
            int code=c.getResponseCode();
            if(code>=300&&code<400){String to=c.getHeaderField("Location");c.disconnect();if(to==null)throw new IOException("Download redirect is missing.");url=new URL(url,to);continue;}
            return c;
        }
        throw new IOException("Too many download redirects.");
    }

    private static Map<String,String[]> files(JSONObject o) throws JSONException {
        Map<String,String[]> m=new HashMap<>();
        for(Iterator<String> it=o.keys();it.hasNext();){String k=it.next();JSONArray v=o.getJSONArray(k);m.put(k,new String[]{String.valueOf(v.getLong(0)),v.getString(1)});}
        return m;
    }
    static boolean safe(String p){
        if(p.isEmpty()||p.startsWith("/")||p.contains("\\")||p.contains(":"))return false;
        for(String part:p.split("/",-1))if(part.isEmpty()||part.equals(".")||part.equals(".."))return false;
        return true;
    }
    private static String read(InputStream in) throws IOException {
        try(InputStream s=in){ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] b=new byte[65536];int n;while((n=s.read(b))>0)out.write(b,0,n);return new String(out.toByteArray(),StandardCharsets.UTF_8);}
    }
    private static void copy(File a,File b) throws IOException {
        try(InputStream in=new FileInputStream(a);OutputStream out=new FileOutputStream(b)){byte[] buf=new byte[65536];int n;while((n=in.read(buf))>0)out.write(buf,0,n);}
    }
    private static String hex(byte[] bytes){StringBuilder s=new StringBuilder();for(byte x:bytes)s.append(String.format(Locale.ROOT,"%02x",x&255));return s.toString();}
    static void delete(File f){
        if(f==null||!f.exists())return;
        File[] kids=f.listFiles();if(kids!=null)for(File k:kids)delete(k);
        f.delete();
    }
}
