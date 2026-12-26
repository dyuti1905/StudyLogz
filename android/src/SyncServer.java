package app.studylogz.personal;

import android.bluetooth.*;
import android.bluetooth.le.*;
import android.content.Context;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.ParcelUuid;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.UUID;

/** One foreground exchange at a time. Only the peer that wrote the hello can proceed. */
final class SyncServer {
  private static final UUID SERVICE = UUID.fromString("6dc2d2e5-adb9-40f2-9de7-87d0bc60f207");
  private static final UUID PIPE = UUID.fromString("17e144b0-bcac-44e3-b17d-7a8cc7010445");
  private static final int MAX = 4194304;
  static final int PERMISSIONS = 34;
  private static final String[] ACCESS = {"android.permission.BLUETOOTH_ADVERTISE","android.permission.BLUETOOTH_CONNECT"};
  private final Main activity;
  private BluetoothGattServer server;
  private BluetoothLeAdvertiser advertiser;
  private AdvertiseCallback advertising;
  private BluetoothDevice peer;
  private String state = "idle", output = "";
  private final StringBuilder input = new StringBuilder();
  private int cursor = -1, generation, readSize = 21;
  private long activityTime;

  // Stop advertising even if the WebView is suspended while in the background.
  private void expire(int token) {
    activity.getWindow().getDecorView().postDelayed(() -> {
      synchronized(SyncServer.this){
        if (generation!=token || server==null) return;
        if (android.os.SystemClock.elapsedRealtime()-activityTime>120000)
          end("error:Bluetooth timed out. Try again.");
        else expire(token);
      }
    },15000);
  }

  SyncServer(Main activity) { this.activity = activity; }

  synchronized String command(String op, String data) {
    if (op.equals("stop")) { end("idle"); return "ok"; }
    if (op.equals("start")) {
      end("starting");
      final int token = generation;
      activity.runOnUiThread(() -> begin(token));
      return "ok";
    }
    if (op.equals("status")) {
      if (state.equals("receiving")) return state+":"+input.length();
      if (state.equals("prepared")) return state+":"+cursor;
      return state;
    }
    if (op.equals("approve") && state.startsWith("verify:")) state = "ready";
    else if (op.equals("receive") && state.equals("incoming")) return input.toString();
    else if (op.equals("prepare") && state.equals("incoming") && data.length()>0 && data.length()<=MAX) {
      output=data;
      state="prepared";
    } else if (op.equals("saved") && state.equals("commit")) state="saved";
    else return null;
    return "ok";
  }

  synchronized void permissionResult(int[] result) {
    if (!state.equals("permission")) return;
    if (result.length!=2 || result[0]!=0 || result[1]!=0) {
      end("error:Allow Nearby devices in Android Settings to sync.");
      return;
    }
    begin(generation);
  }

  private synchronized void begin(int token) {
    if (generation!=token) return;
    try {
      if (Build.VERSION.SDK_INT>=31 && (activity.checkSelfPermission(ACCESS[0])!=PackageManager.PERMISSION_GRANTED ||
          activity.checkSelfPermission(ACCESS[1])!=PackageManager.PERMISSION_GRANTED)) {
        state="permission";
        activity.requestPermissions(ACCESS, PERMISSIONS);
        return;
      }
      BluetoothManager manager=(BluetoothManager)activity.getSystemService(Context.BLUETOOTH_SERVICE);
      BluetoothAdapter adapter=manager==null?null:manager.getAdapter();
      if (adapter==null || !adapter.isEnabled()) { end("error:Turn on Bluetooth and try again."); return; }
      advertiser=adapter.getBluetoothLeAdvertiser();
      if (advertiser==null) { end("error:This phone cannot advertise over Bluetooth LE."); return; }
      state="starting";
      server=manager.openGattServer(activity,new Callbacks(token));
      activityTime=android.os.SystemClock.elapsedRealtime();
      expire(token);
      BluetoothGattService service=new BluetoothGattService(SERVICE,BluetoothGattService.SERVICE_TYPE_PRIMARY);
      service.addCharacteristic(new BluetoothGattCharacteristic(PIPE,
        BluetoothGattCharacteristic.PROPERTY_READ | BluetoothGattCharacteristic.PROPERTY_WRITE,
        BluetoothGattCharacteristic.PERMISSION_READ_ENCRYPTED | BluetoothGattCharacteristic.PERMISSION_WRITE_ENCRYPTED));
      if (server==null || !server.addService(service)) end("error:Could not start Bluetooth. Try again.");
    } catch (RuntimeException e) { end("error:Bluetooth is unavailable. Check permissions and try again."); }
  }

  private synchronized void advertise(final int token, int status) {
    if (generation!=token) return;
    if (status!=BluetoothGatt.GATT_SUCCESS) { end("error:Could not set up Bluetooth sync."); return; }
    advertising=new AdvertiseCallback() {
      @Override public void onStartSuccess(AdvertiseSettings settings) {
        synchronized(SyncServer.this) { if (generation==token && state.equals("starting")) state="waiting"; }
      }
      @Override public void onStartFailure(int error) {
        synchronized(SyncServer.this) { if (generation==token) end("error:Could not advertise. Check Bluetooth and retry."); }
      }
    };
    try {
      advertiser.startAdvertising(new AdvertiseSettings.Builder().setConnectable(true)
        .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY).build(),
        new AdvertiseData.Builder().addServiceUuid(new ParcelUuid(SERVICE)).build(),advertising);
    } catch (RuntimeException e) { end("error:Bluetooth advertising is unavailable."); }
  }

  private void stopAdvertising() {
    try { if (advertising!=null) advertiser.stopAdvertising(advertising); } catch (RuntimeException ignored) {}
    advertising=null;
  }
  synchronized void end(String result) {
    generation++;
    stopAdvertising();
    try { if (server!=null && peer!=null && !state.equals("done")) server.cancelConnection(peer); } catch (RuntimeException ignored) {}
    try { if (server!=null) server.close(); } catch (RuntimeException ignored) {}
    server=null; peer=null; input.setLength(0); output=""; cursor=-1; readSize=21; state=result;
  }

  private boolean accept(BluetoothDevice device,String frame) {
    if (peer==null && (state.equals("waiting") || state.equals("starting")) && frame.matches("H[0-9]{6}")) {
      peer=device; state="verify:"+frame.substring(1); stopAdvertising(); return true;
    }
    if (!device.equals(peer)) return false;
    if (frame.startsWith("D") && (state.equals("ready") || state.equals("receiving"))
        && input.length()+frame.length()-1<=MAX) {
      input.append(frame,1,frame.length()); state="receiving"; return true;
    }
    if (frame.equals("F") && state.equals("receiving")) { state="incoming"; return true; }
    if (frame.matches("R[0-9]{1,7}") && state.equals("prepared")) {
      int offset=Integer.parseInt(frame.substring(1));
      if (offset>=output.length()) return false;
      cursor=offset; return true;
    }
    if (frame.equals("C") && state.equals("prepared") && cursor>=0) {
      cursor=-1; state="commit"; return true;
    }
    if (frame.equals("K") && state.equals("saved")) { state="done"; return true; }
    return false;
  }
  private String response() {
    if (state.equals("prepared")) {
      if (cursor<0) return "S"+output.length();
      return output.substring(cursor,Math.min(cursor+readSize,output.length()));
    }
    if (state.equals("ready")) return "Y";
    if (state.equals("saved")) return "A";
    return "W";
  }

  private final class Callbacks extends BluetoothGattServerCallback {
    private final int token;
    Callbacks(int token) { this.token=token; }
    @Override public void onMtuChanged(BluetoothDevice device,int mtu) {
      synchronized(SyncServer.this) {
        // Shorter than MTU-1 so CoreBluetooth does not request a long read.
        if (token==generation && (peer==null||device.equals(peer))) readSize=Math.max(21,Math.min(480,mtu-2));
      }
    }
    @Override public void onServiceAdded(int status,BluetoothGattService service) { advertise(token,status); }
    @Override public void onConnectionStateChange(BluetoothDevice device,int status,int next) {
      synchronized(SyncServer.this) {
        if (token==generation && device.equals(peer) && next==BluetoothProfile.STATE_DISCONNECTED)
          end(state.equals("done")?"done":"error:Connection lost. Keep both apps open and sync again.");
      }
    }
    @Override public void onCharacteristicWriteRequest(BluetoothDevice device,int request,BluetoothGattCharacteristic c,
        boolean prepared,boolean reply,int offset,byte[] value) {
      synchronized(SyncServer.this) {
        if (token!=generation) return;
        boolean ok=reply && !prepared && offset==0 && PIPE.equals(c.getUuid()) && value!=null &&
          value.length<=512 && accept(device,new String(value,StandardCharsets.US_ASCII));
        if (ok) activityTime=android.os.SystemClock.elapsedRealtime();
        if (reply) respond(device,request,ok,0,null);
      }
    }
    @Override public void onCharacteristicReadRequest(BluetoothDevice device,int request,int offset,BluetoothGattCharacteristic c) {
      synchronized(SyncServer.this) {
        if (token!=generation) return;
        boolean ok=device.equals(peer) && PIPE.equals(c.getUuid());
        byte[] bytes=ok?response().getBytes(StandardCharsets.US_ASCII):new byte[0];
        ok=ok && offset>=0 && offset<=bytes.length;
        respond(device,request,ok,offset,ok?Arrays.copyOfRange(bytes,offset,bytes.length):null);
      }
    }
    void respond(BluetoothDevice device,int request,boolean ok,int offset,byte[] bytes) {
      try {
        if (!server.sendResponse(device,request,ok?BluetoothGatt.GATT_SUCCESS:BluetoothGatt.GATT_FAILURE,offset,bytes))
          end("error:Bluetooth response failed. Try again.");
      } catch (RuntimeException e) { end("error:Bluetooth connection interrupted."); }
    }
  }
}
