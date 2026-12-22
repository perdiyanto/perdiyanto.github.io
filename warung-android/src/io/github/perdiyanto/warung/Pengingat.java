package io.github.perdiyanto.warung;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.Calendar;

/** Alarm harian untuk pengingat dari harian.js. Alarm hilang saat HP dimatikan, jadi dipasang lagi setelah menyala. */
public class Pengingat extends BroadcastReceiver {
    static final String SIMPANAN = "pengingat";
    private static final String BUNYI = "io.github.perdiyanto.warung.PENGINGAT";
    private static final String SALURAN = "pengingat";
    // Sama dengan kunci PENGINGAT di harian.js.
    private static final String[] SEMUA = {"pagi", "siang", "malam", "pulang", "restock"};

    static void simpan(Context c, String json) {
        c.getSharedPreferences(SIMPANAN, Context.MODE_PRIVATE).edit().putString("daftar", json).apply();
        jadwalkan(c);
    }

    private static JSONObject cari(Context c, String id) {
        try {
            JSONArray a = new JSONArray(c.getSharedPreferences(SIMPANAN, Context.MODE_PRIVATE).getString("daftar", "[]"));
            for (int i = 0; i < a.length(); i++) if (id.equals(a.getJSONObject(i).getString("id"))) return a.getJSONObject(i);
        } catch (JSONException e) {
            // Dianggap tidak ada.
        }
        return null;
    }

    private static void jadwalkan(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        for (String id : SEMUA) {
            Intent i = new Intent(c, Pengingat.class).setAction(BUNYI).setData(Uri.fromParts("pengingat", id, null));
            PendingIntent p = PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            am.cancel(p);
            JSONObject x = cari(c, id);
            if (x == null) continue;
            String[] jam = x.optString("jam").split(":");
            Calendar k = Calendar.getInstance();
            try {
                k.set(Calendar.HOUR_OF_DAY, Integer.parseInt(jam[0]));
                k.set(Calendar.MINUTE, Integer.parseInt(jam[1]));
            } catch (RuntimeException e) {
                continue;
            }
            k.set(Calendar.SECOND, 0);
            k.set(Calendar.MILLISECOND, 0);
            if (k.getTimeInMillis() <= System.currentTimeMillis()) k.add(Calendar.DAY_OF_MONTH, 1);
            try {
                am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), p);
            } catch (SecurityException e) { // alarm tepat waktu dilarang di HP ini: bisa telat beberapa menit
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, k.getTimeInMillis(), p);
            }
        }
    }

    @Override
    public void onReceive(Context c, Intent i) {
        if (BUNYI.equals(i.getAction()) && i.getData() != null) {
            String id = i.getData().getSchemeSpecificPart();
            JSONObject x = cari(c, id);
            if (x != null) tampilkan(c, id, x);
        }
        jadwalkan(c);
    }

    private static void tampilkan(Context c, String id, JSONObject x) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        Notification.Builder b;
        if (Build.VERSION.SDK_INT >= 26) {
            nm.createNotificationChannel(new NotificationChannel(SALURAN, "Pengingat", NotificationManager.IMPORTANCE_HIGH));
            b = new Notification.Builder(c, SALURAN);
        } else {
            b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        }
        PendingIntent buka = PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class), PendingIntent.FLAG_IMMUTABLE);
        nm.notify(id, 1, b.setSmallIcon(R.drawable.ikon_notifikasi).setContentTitle(x.optString("judul")).setContentText(x.optString("isi"))
            .setStyle(new Notification.BigTextStyle().bigText(x.optString("isi"))).setContentIntent(buka).setAutoCancel(true).build());
    }
}
