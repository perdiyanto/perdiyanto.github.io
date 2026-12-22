#!/usr/bin/env bash
# Membuat warung.apk dari folder ../warung.
# Perlu: JDK, dan di Ubuntu: apt install aapt apksigner zipalign dalvik-exchange
# Variabel wajib:
#   ANDROID_JAR  android-all 10-robolectric-5803371 dari Maven Central (org.robolectric).
#                aapt dari Ubuntu tidak bisa membaca resource Android yang lebih baru.
#   KEYSTORE     file kunci penanda tangan (alias "warung")
#   KEYSTORE_PASS  sandinya
# Pakai selalu kunci yang sama, kalau tidak HP menolak pembaruan. Jangan commit kunci ke repo.
# Naikkan versionCode di AndroidManifest.xml untuk setiap pembaruan.
set -euo pipefail
: "${ANDROID_JAR:?}" "${KEYSTORE:?}" "${KEYSTORE_PASS:?}"
export KEYSTORE_PASS
cd "$(dirname "$0")"
out="${1:-$PWD/build/warung.apk}"
mkdir -p "$(dirname "$out")"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/assets" "$tmp/kelas" "$tmp/r"
cp -r ../warung "$tmp/assets/"
rm "$tmp/assets/warung/sw.js"
aapt package -f -m -J "$tmp/r" -M AndroidManifest.xml -S res -I "$ANDROID_JAR"
javac -nowarn -source 8 -target 8 -encoding UTF-8 -classpath "$ANDROID_JAR" -d "$tmp/kelas" $(find src "$tmp/r" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$tmp/classes.dex" "$tmp/kelas"
aapt package -f -0 arsc -M AndroidManifest.xml -S res -A "$tmp/assets" -I "$ANDROID_JAR" -F "$tmp/a.apk"
(cd "$tmp" && aapt add a.apk classes.dex >/dev/null)
zipalign -f 4 "$tmp/a.apk" "$tmp/b.apk"
apksigner sign --ks "$KEYSTORE" --ks-key-alias warung --ks-pass env:KEYSTORE_PASS --out "$out" "$tmp/b.apk"
rm -f "$out.idsig"
echo "Selesai: $out"
