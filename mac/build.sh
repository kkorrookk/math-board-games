#!/bin/bash
# 맥 앱 빌드 + ad-hoc 서명 + 압축
set -e
VER=$(grep -o "'[0-9.]*'" /home/user/mathgame/public/js/version.js | tr -d "'")
cd /home/user/macbuild
rm -rf src/public src/server.js out && cp -r /home/user/mathgame/server.js /home/user/mathgame/public src/
sed -i "s/\"version\": \"[0-9.]*\"/\"version\": \"$VER\"/" src/package.json
npx electron-packager src "MathGames" --platform=darwin --arch=arm64,x64 --icon=icon.icns --out=out --overwrite --app-bundle-id=com.mathgames.board --app-version=$VER --electron-version=45.7.0 --asar >/dev/null 2>&1
RC=/tmp/rc/apple-codesign-0.29.0-x86_64-unknown-linux-musl/rcodesign
for a in arm64 x64; do
  $RC sign "out/MathGames-darwin-$a/MathGames.app" > /tmp/sign-$a.log 2>&1
  (cd out/MathGames-darwin-$a && cp /tmp/install.txt "설치방법.txt" && rm -f /mnt/project-files/app/MathGames-mac-$a.zip && zip -qry /mnt/project-files/app/MathGames-mac-$a.zip MathGames.app "설치방법.txt")
done
cd /home/user/mathgame && rm -f /mnt/project-files/app/math-games-source.zip && zip -qr /mnt/project-files/app/math-games-source.zip README.md package.json package-lock.json server.js public && (cd /tmp && zip -qr /mnt/project-files/app/math-games-source.zip macsrc)
cp /home/user/macbuild/build.sh /tmp/macsrc/build.sh
ls -la /mnt/project-files/app/; echo "built $VER"
