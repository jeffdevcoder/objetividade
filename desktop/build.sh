#!/usr/bin/env bash
# Gera o programa desktop do Objetividade para o sistema atual (Linux ou Windows/Git Bash).
#
#   desktop/build.sh [versão]        ex.: desktop/build.sh 1.2.0
#
# Requer JDK 25 e Node 24. Resultado em desktop/dist/:
#   Linux:   Objetividade-linux.deb (instalador)
#   Windows: Objetividade-windows.exe (instalador)
# Os nomes não têm a versão para o link "releases/latest/download/..." do README sempre funcionar.
set -euo pipefail

VERSION="${1:-1.0.0}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$ROOT/desktop/build"
DIST="$ROOT/desktop/dist"

case "$(uname -s)" in
    MINGW*|MSYS*|CYGWIN*) TARGET=--win ;;
    Linux*) TARGET=--linux ;;
    *) echo "Sistema não suportado: $(uname -s)" >&2; exit 1 ;;
esac

rm -rf "$WORK" "$DIST"
mkdir -p "$WORK/app"

echo ">> Frontend"
(cd "$ROOT/frontend" && npm ci && npm run build)

echo ">> Backend (com o frontend embutido)"
cp -r "$ROOT/backend" "$WORK/backend"
rm -rf "$WORK/backend/target" "$WORK/backend/data" "$WORK/backend/backups" "$WORK/backend/mail.local.properties"
rm -rf "$WORK/backend/src/main/resources/static"
cp -r "$ROOT/frontend/dist" "$WORK/backend/src/main/resources/static"
(cd "$WORK/backend" && chmod +x mvnw && ./mvnw -q -B -DskipTests package)
cp "$WORK"/backend/target/objetividade-*.jar "$WORK/app/objetividade.jar"

echo ">> Java embutido (jlink)"
jlink --add-modules java.se,jdk.unsupported,jdk.zipfs,jdk.crypto.ec,jdk.localedata,jdk.charsets,jdk.management \
      --include-locales=en,pt \
      --strip-debug --no-header-files --no-man-pages --compress=zip-6 \
      --output "$WORK/runtime"

echo ">> Electron"
cd "$ROOT/desktop/electron"
npm ci
npx electron-builder $TARGET --publish never -c.extraMetadata.version="$VERSION"

echo ">> Pronto:"
find "$DIST" -maxdepth 1 -type f \( -name '*.exe' -o -name '*.deb' \) -exec ls -lh {} \;
