#!/bin/bash
# KittyKeys one-click installer for macOS
cd "$(dirname "$0")" || exit 1
DIR="$(pwd)"
echo
echo " ==============  KittyKeys installer  =============="
echo
for p in /opt/homebrew/bin /usr/local/bin; do [ -x "$p/node" ] && export PATH="$p:$PATH"; done
if ! command -v node >/dev/null 2>&1; then
  echo " [1/3] Node.js is not installed."
  if command -v brew >/dev/null 2>&1; then
    echo "       Installing with Homebrew..."
    brew install node || { echo " Homebrew failed."; read -n 1 -s -r -p " Press any key to close"; exit 1; }
  else
    echo "       Opening nodejs.org - download and install the LTS .pkg,"
    echo "       then double-click this file again."
    open "https://nodejs.org"
    read -n 1 -s -r -p " Press any key to close"
    exit 1
  fi
else
  echo " [1/3] Node.js found."
fi
echo " [2/3] Installing components (1-3 minutes, needs internet)..."
npm install --no-fund --no-audit || { echo " Install failed. Check your internet connection and try again."; read -n 1 -s -r -p " Press any key to close"; exit 1; }
ELECTRON="$DIR/node_modules/electron/dist/Electron.app/Contents/MacOS/Electron"
[ -x "$ELECTRON" ] || { echo " Electron was not found. Run this file again."; read -n 1 -s -r -p " Press any key"; exit 1; }
echo " [3/3] Creating the KittyKeys app in ~/Applications ..."
APP="$HOME/Applications/KittyKeys.app"
rm -rf "$APP"; mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"
cat > "$APP/Contents/MacOS/KittyKeys" <<LAUNCH
#!/bin/bash
cd "$DIR" && exec "$ELECTRON" "$DIR"
LAUNCH
chmod +x "$APP/Contents/MacOS/KittyKeys"
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>KittyKeys</string>
<key>CFBundleDisplayName</key><string>KittyKeys</string>
<key>CFBundleIdentifier</key><string>local.kittykeys.launcher</string>
<key>CFBundleExecutable</key><string>KittyKeys</string>
<key>CFBundleIconFile</key><string>icon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>LSUIElement</key><true/>
</dict></plist>
PLIST
# icon (best effort)
if command -v iconutil >/dev/null 2>&1 && command -v sips >/dev/null 2>&1; then
  S="$(mktemp -d)/icon.iconset"; mkdir -p "$S"
  for z in 16 32 64 128 256; do sips -z $z $z assets/icon.png --out "$S/icon_${z}x${z}.png" >/dev/null 2>&1; done
  cp "$S/icon_32x32.png" "$S/icon_16x16@2x.png"; cp "$S/icon_64x64.png" "$S/icon_32x32@2x.png"; cp "$S/icon_256x256.png" "$S/icon_128x128@2x.png"
  iconutil -c icns "$S" -o "$APP/Contents/Resources/icon.icns" >/dev/null 2>&1
fi
xattr -dr com.apple.quarantine "$APP" 2>/dev/null
echo
echo " Done! Starting the cat. Next time open  KittyKeys  from ~/Applications (or Launchpad/Spotlight)."
echo " Keep this folder where it is - the app points to it."
echo
echo " IMPORTANT: macOS will ask for permission to monitor the keyboard/mouse."
echo " Allow it for 'Electron' in:  Privacy & Security -> Input Monitoring  and  Accessibility."
echo " Opening that settings page for you; after allowing, quit the cat from its menu-bar icon and open it again."
open "x-apple.systempreferences:com.apple.preference.security?Privacy_ListenEvent" 2>/dev/null
open "$APP"
sleep 2
