#!/bin/bash
# Installs (or updates) Inkling as a standalone Mac app: ~/Applications/Inkling.app, kept in the Dock.
#
#   scripts/install-mac-app.sh
#
# What it does:
#   1. Copies the project, as it is now in this folder, to ~/.inkling/app (outside ~/Documents, so the app needs no
#      Documents access, and switching branches here never breaks it). Your API keys file proxy/.env comes along.
#   2. Installs its packages there and builds it.
#   3. Compiles the app (macos/Inkling/main.swift): a window that starts the app's server and proxy when it opens and
#      stops them on Cmd+Q. It serves on 127.0.0.1:5280 with the proxy on 8897, so it never clashes with `pnpm dev`.
#   4. Adds it to the Dock (once).
# Run it again after changing the app to update the installed copy. Progress is backed up to ~/.inkling/progress.sqlite
# as before and restored by itself the first time the app opens.
set -euo pipefail

REPO="$(cd "$(dirname "$0")/.." && pwd)"
APP_HOME="$HOME/.inkling/app"
BUNDLE="$HOME/Applications/Inkling.app"
APP_PORT=5280
PROXY_PORT=8897

# Node: INKLING_NODE if set, else fnm's default, else the node on PATH (resolved to a real path the app can keep using).
NODE="${INKLING_NODE:-}"
if [ -z "$NODE" ] && [ -x "$HOME/.local/share/fnm/aliases/default/bin/node" ]; then
  NODE="$(cd "$HOME/.local/share/fnm/aliases/default/bin" && pwd -P)/node"
fi
[ -z "$NODE" ] && NODE="$(command -v node)"
NODE_MAJOR="$("$NODE" -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJOR" -ge 24 ] || { echo "Inkling needs Node 24 or newer (found $("$NODE" -v) at $NODE)"; exit 1; }
PNPM_JS="$(dirname "$NODE")/../lib/node_modules/corepack/dist/pnpm.js"
pnpm() { if [ -f "$PNPM_JS" ]; then "$NODE" "$PNPM_JS" "$@"; else command pnpm "$@"; fi; }

echo "==> Copying the project to $APP_HOME"
mkdir -p "$APP_HOME"
rsync -a --delete \
  --exclude /.git --exclude /node_modules --exclude '/dist*' --exclude /test-results --exclude /playwright-report \
  --exclude /docs --exclude /tests --exclude /content --exclude /.claude --exclude /macos --exclude /smoke.png \
  --exclude /.e2e-fixture-public --exclude .DS_Store \
  "$REPO/" "$APP_HOME/"

echo "==> Installing packages and building"
cd "$APP_HOME"
pnpm install --frozen-lockfile --prefer-offline --silent
PATH="$(dirname "$NODE"):$PATH" "$NODE" node_modules/vite/bin/vite.js build --logLevel warn

echo "==> Building Inkling.app"
BUILD="$(mktemp -d)"
swiftc -O "$REPO/macos/Inkling/main.swift" -o "$BUILD/Inkling" -framework Cocoa -framework WebKit
VERSION="$(date +%Y.%m.%d.%H%M)"
rm -rf "$BUNDLE"
mkdir -p "$BUNDLE/Contents/MacOS" "$BUNDLE/Contents/Resources"
mv "$BUILD/Inkling" "$BUNDLE/Contents/MacOS/Inkling"
rm -rf "$BUILD"
cp "$REPO/macos/Inkling/AppIcon.icns" "$BUNDLE/Contents/Resources/AppIcon.icns"
cat > "$BUNDLE/Contents/Resources/launch.json" <<JSON
{ "node": "$NODE", "appDir": "$APP_HOME", "appPort": $APP_PORT, "proxyPort": $PROXY_PORT }
JSON
cat > "$BUNDLE/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Inkling</string>
  <key>CFBundleDisplayName</key><string>Inkling</string>
  <key>CFBundleIdentifier</key><string>me.vijayvignesh.inkling</string>
  <key>CFBundleExecutable</key><string>Inkling</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>$VERSION</string>
  <key>CFBundleVersion</key><string>$VERSION</string>
  <key>LSMinimumSystemVersion</key><string>13.0</string>
  <key>LSApplicationCategoryType</key><string>public.app-category.education</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSSupportsAutomaticTermination</key><false/>
  <key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
</dict></plist>
PLIST
codesign --force --sign - "$BUNDLE" >/dev/null 2>&1
# Make Finder and the Dock pick up the new icon.
touch "$BUNDLE"
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -f "$BUNDLE" >/dev/null 2>&1 || true

if ! defaults read com.apple.dock persistent-apps 2>/dev/null | grep -q "$BUNDLE"; then
  echo "==> Adding Inkling to the Dock"
  defaults write com.apple.dock persistent-apps -array-add \
    "<dict><key>tile-data</key><dict><key>file-data</key><dict><key>_CFURLString</key><string>file://$BUNDLE/</string><key>_CFURLStringType</key><integer>15</integer></dict></dict></dict>"
  killall Dock
fi

echo "==> Done: $BUNDLE (in the Dock). Server log: ~/Library/Logs/Inkling/server.log"
