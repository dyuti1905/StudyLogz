package app.studylogz.personal;

import android.app.*;
import android.app.job.*;
import android.content.*;
import android.net.Network;
import android.os.*;
import java.io.*;
import java.net.*;
import org.json.*;

/** Optional local notification job. No account, push token or study records. */
public final class UpdateJob extends JobService {
  static final String ROOT="https://dyuti1905.github.io/StudyLogz/";
  static final String ACTION="app.studylogz.personal.RELEASE_NOTES";
  private static final String CHANNEL="studylogz_releases";
  private static final int ID=23891;
  private volatile JobParameters running;

  static SharedPreferences prefs(Context c){return c.getSharedPreferences("release-alerts",MODE_PRIVATE);}
  static boolean permitted(Context c){
    NotificationManager m=c.getSystemService(NotificationManager.class);
    NotificationChannel channel=m.getNotificationChannel(CHANNEL);
    return m.areNotificationsEnabled() && (channel==null || channel.getImportance()!=NotificationManager.IMPORTANCE_NONE);
  }
  static synchronized boolean enable(Context c, boolean enabled){
    JobScheduler queue=c.getSystemService(JobScheduler.class);
    NotificationManager manager=c.getSystemService(NotificationManager.class);
    if(!enabled){
      prefs(c).edit().putBoolean("enabled",false).apply();
      queue.cancel(ID);
      manager.cancel(ID);
      return true;
    }
    manager.createNotificationChannel(new NotificationChannel(CHANNEL,"StudyLogz updates",NotificationManager.IMPORTANCE_DEFAULT));
    if(!permitted(c))return false;
    JobInfo job=new JobInfo.Builder(ID,new ComponentName(c,UpdateJob.class))
      .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPersisted(true)
      .setPeriodic(6L*60*60*1000).build();
    boolean ok=queue.schedule(job)==JobScheduler.RESULT_SUCCESS;
    prefs(c).edit().putBoolean("enabled",ok).apply();
    return ok;
  }
  static String fetch(Network network)throws Exception{
    URL url=new URL(ROOT+"updates.json");
    HttpURLConnection conn=(HttpURLConnection)(network==null?url.openConnection():network.openConnection(url));
    conn.setUseCaches(false);
    conn.setInstanceFollowRedirects(false);
    conn.setConnectTimeout(8000);conn.setReadTimeout(10000);
    conn.setRequestProperty("Accept","application/json");
    try{
      if(conn.getResponseCode()!=200)throw new IOException();
      try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
        byte[] b=new byte[4096];int n;
        while((n=in.read(b))!=-1){if(out.size()+n>65536)throw new IOException();out.write(b,0,n);}
        return out.toString("UTF-8");
      }
    }finally{conn.disconnect();}
  }
  static synchronized void announce(Context c,String raw)throws Exception{
    SharedPreferences p=prefs(c);
    if(!p.getBoolean("enabled",false)||!permitted(c))return;
    JSONObject data=new JSONObject(raw);
    JSONArray rows=data.getJSONArray("releases");
    if(data.getInt("format")!=1 || rows.length()==0 || rows.length()>100)return;
    JSONObject latest=rows.getJSONObject(0);
    int build=latest.getInt("build");
    int installed=c.getPackageManager().getPackageInfo(c.getPackageName(),0).versionCode;
    if(build<=installed || build<=p.getInt("notified",0) || build>=2100000000)return;
    String version=latest.getString("version");
    if(!version.matches("[0-9]{1,4}([.][0-9]{1,4}){1,2}"))return;
    JSONArray changes=latest.getJSONArray("changes");
    if(changes.length()<1 || changes.length()>12)return;
    StringBuilder body=new StringBuilder();
    for(int i=0;i<changes.length();i++){
      String note=changes.getString(i);
      if(note.isEmpty() || note.length()>250)return;
      if(i>0)body.append('\n');
      body.append("• ").append(note);
    }
    Intent open=new Intent(c,Main.class).setAction(ACTION).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
    PendingIntent action=PendingIntent.getActivity(c,ID,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    int icon=c.getResources().getIdentifier("ic_update","drawable",c.getPackageName());
    Notification alert=new Notification.Builder(c,CHANNEL).setSmallIcon(icon)
      .setContentTitle("StudyLogz "+version+" is available")
      .setContentText(changes.getString(0)).setContentIntent(action)
      .setStyle(new Notification.BigTextStyle().bigText(body.toString()))
      .setAutoCancel(true).build();
    c.getSystemService(NotificationManager.class).notify(ID,alert);
    p.edit().putInt("notified",build).putString("notes",raw).apply();
  }
  @Override public boolean onStartJob(JobParameters params){
    if(!prefs(this).getBoolean("enabled",false)||!permitted(this))return false;
    running=params;
    new Thread(()->{
      try{
        String raw=fetch(Build.VERSION.SDK_INT>=28?params.getNetwork():null);
        if(running==params)announce(this,raw);
      }catch(Exception ignored){} // Offline checks wait for the next scheduled run.
      new Handler(Looper.getMainLooper()).post(()->{
        if(running==params){running=null;jobFinished(params,false);}
      });
    },"StudyLogz updates").start();
    return true;
  }
  @Override public boolean onStopJob(JobParameters params){if(running==params)running=null;return false;}
}
