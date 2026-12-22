package io.github.perdiyanto.warung;

import android.Manifest;
import android.app.Activity;
import android.app.NotificationManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.webkit.GeolocationPermissions;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;

/** Menampilkan aplikasi web dari folder assets/warung. Internet hanya untuk sinkronisasi dan cuaca. */
public class MainActivity extends Activity {
    // Alamat tetap: localStorage terikat pada alamat ini, jadi jangan diubah
    // karena data pengguna akan tampak hilang.
    private static final String HOST = "appassets.androidplatform.net";
    private static final String AWAL = "https://" + HOST + "/warung/index.html";
    private static final int PILIH_FILE = 1;
    private static final int SIMPAN_FILE = 2;
    private static final int IZIN_LOKASI = 3;
    private static final int IZIN_NOTIFIKASI = 4;
    private static final String NOTIFIKASI = "android.permission.POST_NOTIFICATIONS"; // Android 13+

    private WebView web;
    private ValueCallback<Uri[]> hasilFile;
    private String isiCadangan;
    private GeolocationPermissions.Callback tungguLokasi;
    private String asalLokasi;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.addJavascriptInterface(new Jembatan(), "AndroidWarung");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return ambil(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                if (HOST.equals(r.getUrl().getHost())) return false;
                bukaLuar(r.getUrl());
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onGeolocationPermissionsShowPrompt(String asal, GeolocationPermissions.Callback cb) {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    cb.invoke(asal, true, false);
                    return;
                }
                tungguLokasi = cb;
                asalLokasi = asal;
                requestPermissions(new String[] {Manifest.permission.ACCESS_COARSE_LOCATION}, IZIN_LOKASI);
            }

            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (hasilFile != null) hasilFile.onReceiveValue(null);
                hasilFile = cb;
                // Untuk foto tampilkan gambar saja. Untuk cadangan tampilkan semua jenis,
                // karena banyak pengelola file tidak mengenali .json.
                String[] jenis = p.getAcceptTypes();
                boolean gambar = jenis != null && jenis.length > 0 && jenis[0].startsWith("image/");
                Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType(gambar ? "image/*" : "*/*");
                try {
                    startActivityForResult(i, PILIH_FILE);
                } catch (ActivityNotFoundException e) {
                    hasilFile = null;
                    pesan("Tidak ada aplikasi pengelola file.");
                    return false;
                }
                return true;
            }
        });
        web.loadUrl(AWAL);
    }

    private WebResourceResponse ambil(Uri u) {
        String path = u.getPath();
        String host = u.getHost();
        // Hanya layanan Google untuk sinkronisasi dan data cuaca yang boleh lewat jaringan (null = teruskan).
        if ("https".equals(u.getScheme()) && host != null && (host.endsWith(".googleapis.com") || host.equals("api.met.no"))) return null;
        if (HOST.equals(u.getHost()) && path != null && path.startsWith("/warung/")) {
            try {
                return new WebResourceResponse(jenis(path), "utf-8", getAssets().open(path.substring(1)));
            } catch (IOException e) {
                // Jatuh ke jawaban 404 di bawah.
            }
        }
        WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
        r.setStatusCodeAndReasonPhrase(404, "Not Found");
        return r;
    }

    private static String jenis(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".js")) return "text/javascript";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".woff2")) return "font/woff2";
        return "application/json";
    }

    private void bukaLuar(Uri u) {
        if (!"https".equals(u.getScheme())) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            pesan("WhatsApp atau browser tidak ditemukan.");
        }
    }

    private void pesan(String teks) {
        Toast.makeText(this, teks, Toast.LENGTH_LONG).show();
    }

    @Override
    protected void onActivityResult(int kode, int hasil, Intent data) {
        Uri u = hasil == RESULT_OK && data != null ? data.getData() : null;
        if (kode == PILIH_FILE && hasilFile != null) {
            hasilFile.onReceiveValue(u == null ? null : new Uri[] {u});
            hasilFile = null;
        } else if (kode == SIMPAN_FILE) {
            if (u != null && isiCadangan != null) {
                try (OutputStream o = getContentResolver().openOutputStream(u)) {
                    o.write(isiCadangan.getBytes("UTF-8"));
                    pesan("Cadangan disimpan");
                } catch (Exception e) {
                    pesan("Cadangan gagal disimpan");
                }
            } else if (u != null) {
                pesan("Cadangan gagal disimpan. Coba lagi.");
            }
            isiCadangan = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int kode, String[] izin, int[] hasil) {
        if (kode == IZIN_LOKASI && tungguLokasi != null) {
            tungguLokasi.invoke(asalLokasi, hasil.length > 0 && hasil[0] == PackageManager.PERMISSION_GRANTED, false);
            tungguLokasi = null;
        }
    }

    /** Tombol kembali menutup dialog atau keranjang dulu, baru keluar aplikasi. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.kembaliAndroid ? kembaliAndroid() : false", new ValueCallback<String>() {
            @Override
            public void onReceiveValue(String v) {
                if (!"true".equals(v)) moveTaskToBack(true);
            }
        });
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }

    /** Dipanggil dari app.js. Hanya halaman dari assets yang pernah dimuat di sini. */
    private class Jembatan {
        /** Daftar pengingat aktif: [{id, jam, judul, isi}]. Izin notifikasi diminta sekali, atau saat pengguna menyimpan. */
        @JavascriptInterface
        public void aturPengingat(final String json, final boolean mintaIzin) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    Pengingat.simpan(MainActivity.this, json);
                    if (Build.VERSION.SDK_INT < 33 || checkSelfPermission(NOTIFIKASI) == PackageManager.PERMISSION_GRANTED) return;
                    SharedPreferences sp = getSharedPreferences(Pengingat.SIMPANAN, MODE_PRIVATE);
                    if (!mintaIzin && sp.getBoolean("sudahTanya", false)) return;
                    sp.edit().putBoolean("sudahTanya", true).apply();
                    requestPermissions(new String[] {NOTIFIKASI}, IZIN_NOTIFIKASI);
                }
            });
        }

        @JavascriptInterface
        public boolean izinNotifikasi() {
            return ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).areNotificationsEnabled();
        }

        @JavascriptInterface
        public void simpan(final String nama, final String isi) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    isiCadangan = isi;
                    Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("application/json");
                    i.putExtra(Intent.EXTRA_TITLE, nama);
                    try {
                        startActivityForResult(i, SIMPAN_FILE);
                    } catch (ActivityNotFoundException e) {
                        isiCadangan = null;
                        pesan("Tidak ada aplikasi pengelola file.");
                    }
                }
            });
        }

        @JavascriptInterface
        public void buka(final String url) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    bukaLuar(Uri.parse(url));
                }
            });
        }

        @JavascriptInterface
        public void cetak() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    PrintManager pm = (PrintManager) getSystemService(PRINT_SERVICE);
                    pm.print("Struk", web.createPrintDocumentAdapter("Struk"), new PrintAttributes.Builder().build());
                }
            });
        }
    }
}
