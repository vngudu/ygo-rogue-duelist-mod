// Host-side stand-ins for the few Android and org.json classes FileUpdate.java uses, so tools/test_files_update_android_dec20.py
// can run the real FileUpdate on a PC's Java against a local copy of a release. Not part of any build.
// Each class below is written to its own file by the test (Java wants one public class per file).
//@@ android/content/Context.java
package android.content;
public abstract class Context {
    public abstract java.io.File getFilesDir();
    public abstract android.content.res.AssetManager getAssets();
    public abstract android.content.pm.PackageManager getPackageManager();
    public abstract String getPackageName();
}
//@@ android/content/res/AssetManager.java
package android.content.res;
public class AssetManager {
    private final java.io.File root;
    public AssetManager(java.io.File root){this.root=root;}
    public java.io.InputStream open(String name) throws java.io.IOException { return new java.io.FileInputStream(new java.io.File(root,name)); }
}
//@@ android/content/pm/PackageInfo.java
package android.content.pm;
public class PackageInfo {
    public long lastUpdateTime;public long versionCode;
    public long getLongVersionCode(){return versionCode;}
}
//@@ android/content/pm/PackageManager.java
package android.content.pm;
public class PackageManager {
    public PackageInfo info=new PackageInfo();
    public PackageInfo getPackageInfo(String name,int flags){return info;}
}
//@@ com/shadowrun/game/UpdatePolicy.java
package com.shadowrun.game;
final class UpdatePolicy {
    static boolean allowed(java.net.URL url){return "http".equals(url.getProtocol())&&"127.0.0.1".equals(url.getHost());}
}
//@@ org/json/JSONException.java
package org.json;
public class JSONException extends Exception { public JSONException(String m){super(m);} }
//@@ org/json/JSONArray.java
package org.json;
import java.util.*;
public class JSONArray {
    final List<Object> list=new ArrayList<>();
    public JSONArray(){}
    JSONArray(List<Object> l){list.addAll(l);}
    public JSONArray put(Object v){list.add(v);return this;}
    public long getLong(int i){return ((Number)list.get(i)).longValue();}
    public int getInt(int i){return ((Number)list.get(i)).intValue();}
    public String getString(int i){return (String)list.get(i);}
    public int length(){return list.size();}
    @Override public String toString(){return JSONObject.write(this);}
}
//@@ org/json/JSONObject.java
package org.json;
import java.util.*;
public class JSONObject {
    final Map<String,Object> map=new LinkedHashMap<>();
    public JSONObject(){}
    public JSONObject(String text) throws JSONException { int[] at={0}; Object v=parse(text,at); if(!(v instanceof JSONObject))throw new JSONException("not an object"); map.putAll(((JSONObject)v).map); }
    public JSONObject put(String k,Object v) throws JSONException {map.put(k,v);return this;}
    public JSONObject put(String k,long v) throws JSONException {map.put(k,v);return this;}
    public JSONObject put(String k,int v) throws JSONException {map.put(k,v);return this;}
    public boolean has(String k){return map.containsKey(k);}
    public Iterator<String> keys(){return new ArrayList<>(map.keySet()).iterator();}
    public String optString(String k){Object v=map.get(k);return v==null?"":String.valueOf(v);}
    public long optLong(String k){Object v=map.get(k);return v instanceof Number?((Number)v).longValue():0;}
    public int optInt(String k){Object v=map.get(k);return v instanceof Number?((Number)v).intValue():0;}
    public long getLong(String k) throws JSONException {Object v=map.get(k);if(!(v instanceof Number))throw new JSONException(k);return ((Number)v).longValue();}
    public String getString(String k) throws JSONException {Object v=map.get(k);if(!(v instanceof String))throw new JSONException(k);return (String)v;}
    public JSONObject getJSONObject(String k) throws JSONException {Object v=map.get(k);if(!(v instanceof JSONObject))throw new JSONException(k);return (JSONObject)v;}
    public JSONArray getJSONArray(String k) throws JSONException {Object v=map.get(k);if(!(v instanceof JSONArray))throw new JSONException(k);return (JSONArray)v;}
    @Override public String toString(){return write(this);}
    static void ws(String s,int[] at){while(at[0]<s.length()&&Character.isWhitespace(s.charAt(at[0])))at[0]++;}
    static Object parse(String s,int[] at) throws JSONException {
        ws(s,at);char c=s.charAt(at[0]);
        if(c=='{'){at[0]++;JSONObject o=new JSONObject();ws(s,at);if(s.charAt(at[0])=='}'){at[0]++;return o;}
            for(;;){ws(s,at);String k=(String)parse(s,at);ws(s,at);at[0]++;o.map.put(k,parse(s,at));ws(s,at);char d=s.charAt(at[0]++);if(d=='}')return o;}}
        if(c=='['){at[0]++;List<Object> l=new ArrayList<>();ws(s,at);if(s.charAt(at[0])==']'){at[0]++;return new JSONArray(l);}
            for(;;){l.add(parse(s,at));ws(s,at);char d=s.charAt(at[0]++);if(d==']')return new JSONArray(l);}}
        if(c=='"'){StringBuilder b=new StringBuilder();at[0]++;for(;;){char d=s.charAt(at[0]++);if(d=='"')return b.toString();if(d=='\\'){char e=s.charAt(at[0]++);
            if(e=='u'){b.append((char)Integer.parseInt(s.substring(at[0],at[0]+4),16));at[0]+=4;}else b.append(e=='n'?'\n':e=='t'?'\t':e);}else b.append(d);}}
        int start=at[0];while(at[0]<s.length()&&"+-0123456789.eE".indexOf(s.charAt(at[0]))>=0)at[0]++;
        if(start==at[0]){String w=s.startsWith("true",at[0])?"true":s.startsWith("false",at[0])?"false":"null";at[0]+=w.length();return w.equals("null")?null:Boolean.valueOf(w);}
        String n=s.substring(start,at[0]);return n.contains(".")?(Object)Double.valueOf(n):(Object)Long.valueOf(n);
    }
    static String write(Object v){
        if(v instanceof JSONObject){StringBuilder b=new StringBuilder("{");for(Map.Entry<String,Object> e:((JSONObject)v).map.entrySet()){if(b.length()>1)b.append(',');b.append(write(e.getKey())).append(':').append(write(e.getValue()));}return b.append('}').toString();}
        if(v instanceof JSONArray){StringBuilder b=new StringBuilder("[");for(Object x:((JSONArray)v).list){if(b.length()>1)b.append(',');b.append(write(x));}return b.append(']').toString();}
        if(v instanceof String){StringBuilder b=new StringBuilder("\"");for(char c:((String)v).toCharArray()){if(c=='"'||c=='\\')b.append('\\');if(c<32)b.append(String.format("\\u%04x",(int)c));else b.append(c);}return b.append('"').toString();}
        return String.valueOf(v);
    }
}
//@@ Driver.java
import android.content.Context;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** Driver: java Driver <assets dir> <files dir> <stamp> <command> [args]. Prints one line of results. */
public class Driver {
    public static void main(String[] a) throws Exception {
        File assets=new File(a[0]),files=new File(a[1]);long stamp=Long.parseLong(a[2]);
        android.content.pm.PackageManager pm=new android.content.pm.PackageManager();pm.info.lastUpdateTime=stamp;pm.info.versionCode=7;
        Context c=new Context(){
            public File getFilesDir(){return files;}
            public android.content.res.AssetManager getAssets(){return new android.content.res.AssetManager(assets);}
            public android.content.pm.PackageManager getPackageManager(){return pm;}
            public String getPackageName(){return "test";}
        };
        java.lang.reflect.Method plan=null;
        Class<?> u=Class.forName("com.shadowrun.game.FileUpdate");
        java.lang.reflect.Method status=u.getDeclaredMethod("status");status.setAccessible(true);
        if(a[3].equals("update")){
            java.lang.reflect.Method p=u.getDeclaredMethod("plan",Context.class,String.class,String.class);p.setAccessible(true);
            java.lang.reflect.Method s=u.getDeclaredMethod("start",Context.class);s.setAccessible(true);
            p.invoke(null,c,a[4],a[5]);
            String st;
            for(int i=0;;i++){Thread.sleep(50);st=(String)status.invoke(null);if(!st.contains("\"planning\""))break;if(i>600)throw new Error("plan timeout");}
            System.out.println("PLAN "+st);
            if(st.contains("\"planned\"")){
                s.invoke(null,c);
                for(int i=0;;i++){Thread.sleep(50);st=(String)status.invoke(null);if(!st.contains("\"downloading\""))break;if(i>1200)throw new Error("download timeout");}
                System.out.println("DONE "+st);
            }
        }
        // Every path asked for: its SHA-256 as served (or "missing").
        java.lang.reflect.Method open=u.getDeclaredMethod("open",Context.class,String.class);open.setAccessible(true);
        StringBuilder out=new StringBuilder("SERVED");
        for(String path:a[a.length-1].split(",")){
            String h;
            try(InputStream in=(InputStream)open.invoke(null,c,path)){MessageDigest d=MessageDigest.getInstance("SHA-256");byte[] b=new byte[65536];int n;while((n=in.read(b))>0)d.update(b,0,n);
                StringBuilder x=new StringBuilder();for(byte y:d.digest())x.append(String.format("%02x",y&255));h=x.toString();}
            catch(java.lang.reflect.InvocationTargetException e){h="missing";}
            out.append(' ').append(path).append('=').append(h);
        }
        System.out.println(out);
    }
}
