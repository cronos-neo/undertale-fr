#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PATCHER_DIR="$ROOT_DIR/apps/patcher"
OUT_DIR="${OUT_DIR:-$ROOT_DIR/apps/web/static/downloads}"
WORK_DIR="$PATCHER_DIR/target/linux-pkg"

cd "$PATCHER_DIR"
echo "-> Running patcher unit tests"
cargo test -- --skip render_ui_previews

echo "-> Building ultra-compact Nightly Linux ELF"
RUSTFLAGS="-C force-unwind-tables=no -Zunstable-options -Cpanic=immediate-abort -C link-arg=-Wl,--gc-sections,-s,--build-id=none" \
  cargo +nightly build --release -Z build-std=std,panic_abort --target x86_64-unknown-linux-gnu

mkdir -p "$OUT_DIR" "$WORK_DIR/AppDir/usr/bin"
ELF_SRC="target/x86_64-unknown-linux-gnu/release/undertale-trilogy-patcher"
cp "$ELF_SRC" "$OUT_DIR/Undertale-Trilogy-Patcher"
chmod 755 "$OUT_DIR/Undertale-Trilogy-Patcher"

# Prepare PNG icon & .desktop inside temporary target dir (zero .png tracked in git)
python3 - <<PY
from PIL import Image
im = Image.open("assets/patcher_logo.webp").convert("RGBA").resize((256, 256), Image.NEAREST)
im.save("$WORK_DIR/AppDir/undertale-trilogy-patcher.png", "PNG")
im.save("$WORK_DIR/AppDir/.DirIcon", "PNG")
PY

cat > "$WORK_DIR/AppDir/undertale-trilogy-patcher.desktop" <<'DESKTOP'
[Desktop Entry]
Name=Undertale Trilogy Patcher
Comment=Patcheur officiel Undertale FR (Undertale, Yellow, Red & Yellow)
Exec=undertale-trilogy-patcher
Icon=undertale-trilogy-patcher
Type=Application
Categories=Game;Utility;
Terminal=false
DESKTOP

cp "$ELF_SRC" "$WORK_DIR/AppDir/usr/bin/undertale-trilogy-patcher"
chmod 755 "$WORK_DIR/AppDir/usr/bin/undertale-trilogy-patcher"

cat > "$WORK_DIR/AppDir/AppRun" <<'APPRUN'
#!/usr/bin/env bash
HERE="$(dirname "$(readlink -f "$0")")"
exec "$HERE/usr/bin/undertale-trilogy-patcher" "$@"
APPRUN
chmod 755 "$WORK_DIR/AppDir/AppRun"

# 1. Portable tar.gz preserving +x permissions + icon + desktop entry
TAR_STAGING="$WORK_DIR/tar_stage"
rm -rf "$TAR_STAGING"
mkdir -p "$TAR_STAGING"
cp "$ELF_SRC" "$TAR_STAGING/Undertale-Trilogy-Patcher"
chmod 755 "$TAR_STAGING/Undertale-Trilogy-Patcher"
cp "$WORK_DIR/AppDir/undertale-trilogy-patcher.png" "$TAR_STAGING/undertale-trilogy-patcher.png"
cat > "$TAR_STAGING/Undertale-Trilogy-Patcher.desktop" <<'DESKTOP_LOCAL'
[Desktop Entry]
Name=Undertale Trilogy Patcher
Comment=Patcheur officiel Undertale FR
Exec=./Undertale-Trilogy-Patcher
Icon=undertale-trilogy-patcher
Type=Application
Categories=Game;Utility;
Terminal=false
DESKTOP_LOCAL
tar -C "$TAR_STAGING" -czf "$OUT_DIR/Undertale-Trilogy-Patcher-Linux.tar.gz" .

# 2. Single-file Type 2 AppImage (if runtime cache/download + mksquashfs available)
if command -v mksquashfs >/dev/null 2>&1; then
  RUNTIME_BIN="$WORK_DIR/runtime-x86_64"
  if [ ! -f "$RUNTIME_BIN" ]; then
    curl -fsSL --max-time 30 -o "$RUNTIME_BIN" \
      "https://github.com/AppImage/type2-runtime/releases/download/continuous/runtime-x86_64" || true
  fi
  if [ -s "$RUNTIME_BIN" ]; then
    rm -f "$WORK_DIR/app.squashfs" "$OUT_DIR/Undertale-Trilogy-Patcher.AppImage"
    mksquashfs "$WORK_DIR/AppDir" "$WORK_DIR/app.squashfs" -root-owned -noappend -comp zstd >/dev/null
    cat "$RUNTIME_BIN" "$WORK_DIR/app.squashfs" > "$OUT_DIR/Undertale-Trilogy-Patcher.AppImage"
    chmod 755 "$OUT_DIR/Undertale-Trilogy-Patcher.AppImage"
  fi
fi

ls -lh "$OUT_DIR"/Undertale-Trilogy-Patcher*
