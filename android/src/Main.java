package app.studylogz.personal;
import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.net.Uri;
import android.util.AtomicFile;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.net.*;
import org.json.JSONObject;
public final class Main extends Activity {
  static final String FEED="https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics";
  static final String HOME="https://appassets.androidplatform.net/";
  WebView view;
  private volatile boolean pendingNotes;
  private static final int POST_ALERTS=61;
  private void allowAlerts(){
    boolean ok=false;
    try{ok=UpdateJob.enable(this,true);}catch(RuntimeException ignored){}
    view.evaluateJavascript("window.receiveAlerts?.('"+(ok?"on":"denied")+"')",null);
  }
  @Override protected void onNewIntent(Intent intent){
    super.onNewIntent(intent);
    if(UpdateJob.ACTION.equals(intent.getAction())){
      pendingNotes=true;
      view.evaluateJavascript("window.onReleaseNotification?.()",null);
    }
  }
  final SyncServer sync = new SyncServer(this);
  @Override public void onRequestPermissionsResult(int request,String[] permissions,int[] results){
    super.onRequestPermissionsResult(request,permissions,results);
    if(request==POST_ALERTS)allowAlerts();
    if(request==SyncServer.PERMISSIONS)sync.permissionResult(results);
  }
  @Override protected void onDestroy(){
    sync.end("idle");
    super.onDestroy();
  }
  ValueCallback<Uri[]> chooser;
  volatile File pending;
  @Override public void onCreate(Bundle saved){
    super.onCreate(saved);
    pendingNotes=UpdateJob.ACTION.equals(getIntent().getAction());
    view=new WebView(this);
    view.setBackgroundColor(0xfffcfbf9);
    android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
    frame.setBackgroundColor(0xfffcfbf9);
    frame.addView(view,new android.widget.FrameLayout.LayoutParams(-1,-1));
    if(android.os.Build.VERSION.SDK_INT>=35){
      frame.setOnApplyWindowInsetsListener((v,w)->{
        android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
        v.setPadding(i.left,i.top,i.right,i.bottom);
        return WindowInsets.CONSUMED;
      });
    }
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
    setContentView(frame);
    WebSettings ws=view.getSettings();
    ws.setJavaScriptEnabled(true);ws.setAllowFileAccess(false);ws.setAllowContentAccess(true);ws.setDomStorageEnabled(false);
    ws.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
    ws.setMediaPlaybackRequiresUserGesture(false);
    view.setWebViewClient(new WebViewClient(){
      @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}
      @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
        String u=r.getUrl().toString();
        if(u.startsWith(HOME)){
          String file=u.substring(HOME.length());
          if(file.matches("[A-Za-z0-9_-]+[.](html|js|css|svg|png|woff2)")){
            String mime=file.endsWith(".js")?"text/javascript":file.endsWith(".css")?"text/css":file.endsWith(".svg")?"image/svg+xml":file.endsWith(".woff2")?"font/woff2":file.endsWith(".png")?"image/png":"text/html";
            try{return new WebResourceResponse(mime,mime.startsWith("text/")?"UTF-8":null,getAssets().open(file));}catch(IOException ignored){}
          }
        }
        return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));
      }
    });
    view.setWebChromeClient(new WebChromeClient(){
      @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
        if(chooser!=null)chooser.onReceiveValue(null);
        chooser=cb;
        Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT);
        pick.addCategory(Intent.CATEGORY_OPENABLE);
        String types=java.util.Arrays.toString(params.getAcceptTypes());
        pick.setType(types.contains("image")?"image/*":"*/*");
        try{startActivityForResult(pick,10);}catch(Exception e){cb.onReceiveValue(null);chooser=null;message("No file picker available.");}
        return true;
      }
    });
    view.addJavascriptInterface(new Bridge(),"StudyLogzDevice");
    view.loadUrl(HOME+"index.html");
  }
  void message(String msg){runOnUiThread(()->Toast.makeText(this,msg,Toast.LENGTH_LONG).show());}
  @Override public void onActivityResult(int code,int result,Intent intent){
    super.onActivityResult(code,result,intent);
    final Uri uri=(result==RESULT_OK&&intent!=null)?intent.getData():null;
    if(code==10&&chooser!=null){
      chooser.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);chooser=null;
    }
    if(code==11&&pending!=null){
      File f=pending;
      new Thread(()->{
        try{
          if(uri!=null){
            try(InputStream in=new FileInputStream(f); OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
              byte[] buffer=new byte[65536];int len;
              while((len=in.read(buffer))!=-1)out.write(buffer,0,len);
            }
            message("Saved to your device.");
          }
        }catch(Exception e){message("Could not save the file.");}
        finally{f.delete();pending=null;}
      }).start();
    }
  }
  @Override public void onBackPressed(){view.evaluateJavascript("if(typeof platformBack==='function')platformBack()",null);}
  public final class Bridge {
    @JavascriptInterface public void releaseCheck(){
      new Thread(()->{
        String body="";
        try{body=UpdateJob.fetch(null);UpdateJob.announce(Main.this,body);}catch(Exception ignored){}
        final String result=JSONObject.quote(body);
        runOnUiThread(()->{if(!isDestroyed())view.evaluateJavascript("window.receiveUpdates?.("+result+")",null);});
      },"StudyLogz releases").start();
    }
    @JavascriptInterface public void enableAlerts(){
      runOnUiThread(()->{
        if(android.os.Build.VERSION.SDK_INT>=33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)
          requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},POST_ALERTS);
        else allowAlerts();
      });
    }
    @JavascriptInterface public void background(){runOnUiThread(()->moveTaskToBack(true));}
    @JavascriptInterface public synchronized String store(String op,String key,String text){
      try{
        if(op.equals("updateOpen")){
          if(!key.matches("[0-9]{1,4}([.][0-9]{1,4}){1,2}"))return null;
          String path=UpdateJob.ROOT+"downloads/v"+key+"/StudyLogz-"+key+"-Android.apk";
          runOnUiThread(()->{
            try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(path)));}
            catch(RuntimeException e){message("Open dyuti1905.github.io/StudyLogz/ to download.");}
          });
          return "ok";
        }
        if(op.equals("updateAlerts")){
          if(key.equals("off"))UpdateJob.enable(Main.this,false);
          return UpdateJob.prefs(Main.this).getBoolean("enabled",false)&&UpdateJob.permitted(Main.this)?"on":"off";
        }
        if(op.equals("updateCache"))return UpdateJob.prefs(Main.this).getString("notes","");
        if(op.equals("updateTap")){boolean open=pendingNotes;pendingNotes=false;return open?"open":"";}
        if(op.equals("bluetooth"))return sync.command(key,text);
        if(op.equals("export")){
          if(pending!=null||!key.matches("StudyLogz-(syllabus[.]png|[0-9-]+[.]json)"))return null;
          File temp=new File(getCacheDir(),"export.tmp");
          try(OutputStream out=new FileOutputStream(temp)){out.write(Base64.decode(text,Base64.DEFAULT));}
          pending=temp;
          runOnUiThread(()->{
            Intent save=new Intent(Intent.ACTION_CREATE_DOCUMENT);
            save.addCategory(Intent.CATEGORY_OPENABLE);
            save.setType(key.endsWith("png")?"image/png":"application/json");
            save.putExtra(Intent.EXTRA_TITLE,key);
            try{startActivityForResult(save,11);}catch(Exception e){pending=null;temp.delete();message("No file picker available.");}
          });return "choose";
        }
        if(!key.matches("studylogz|updates|festivals|(img|ink)-[a-f0-9-]{4,64}"))return null;
        AtomicFile file=new AtomicFile(new File(getFilesDir(),key));
        switch(op){
          case "read":try{return new String(file.readFully(),StandardCharsets.UTF_8);}catch(FileNotFoundException e){return file.getBaseFile().exists()?null:"";}
          case "write":
            FileOutputStream out=file.startWrite();
            try{out.write(text.getBytes(StandardCharsets.UTF_8));file.finishWrite(out);}
            catch(IOException e){file.failWrite(out);return null;}
            return "ok";
          case "erase":file.delete();return "ok";
        }
      }catch(Exception e){return null;}
      return null;
    }
    @JavascriptInterface public void calendar(){
      new Thread(()->{
        String data="";
        try{
          HttpURLConnection c=(HttpURLConnection)new URL(FEED).openConnection();
          c.setConnectTimeout(8000);c.setReadTimeout(10000);c.setInstanceFollowRedirects(false);
          try(InputStream in=c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[8192];int len;while((len=in.read(buf))!=-1){out.write(buf,0,len);if(out.size()>2000000)throw new IOException();}
            data=out.toString("UTF-8");
          }finally{c.disconnect();}
        }catch(Exception ignored){}
        final String result=JSONObject.quote(data);
        runOnUiThread(()->{if(!isDestroyed())view.evaluateJavascript("if(window.receiveCalendar)window.receiveCalendar("+result+")",null);});
      }).start();
    }
  }
}
