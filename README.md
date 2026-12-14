# 다함께 수학게임 (초안)

폰으로 방을 만들고, 친구들이 QR/링크로 들어와 각자 폰에서 두는 멀티플레이 수학 보드게임 웹앱(PWA)입니다.

## 실행 방법 A — 컴퓨터로 호스팅 (가장 확실, 같은 와이파이)
1. Node.js 18 이상 설치 (https://nodejs.org)
2. 이 폴더에서 `npm install` → `npm start`
3. 화면에 나온 `같은 와이파이: http://192.168.x.x:8080/` 주소를 컴퓨터 브라우저로 열고 게임 → "화면용 방 만들기"(또는 "방 만들기")
4. 폰은 같은 와이파이에서 화면의 QR을 찍으면 바로 참여

## 실행 방법 B — 폰만으로 호스팅 (서버 없이, 인터넷)
`public` 폴더를 HTTPS 정적 호스팅에 올리면 됩니다. (예: https://app.netlify.com/drop 에 `public` 폴더를 끌어다 놓기, 또는 GitHub Pages)
주소로 들어간 폰에서 "방 만들기"를 누르면, 폰끼리 WebRTC(PeerJS 무료 중계)로 직접 연결됩니다.
홈 화면에 추가하면 앱처럼 쓸 수 있습니다.

> 방장 폰이 화면을 끄거나 다른 앱으로 가면 연결이 끊길 수 있어요. 게임 중에는 방장 화면을 켜 두세요.

## 흐름
게임 선택 → 방 만들기 → QR/링크/코드로 참여 → 인원이 차면 ▶플레이 → 규칙 애니메이션 → 모두 ✅준비 → 각자 폰에서 진행 → 다시 하기(선 플레이어 자동 교대)
오른쪽 위 `?` 는 언제든 규칙 도움말. "한 기기로 번갈아 하기"로 혼자 테스트도 가능.

## 구조
- `public/js/room.js` — 방장 기기에서 도는 심판(모든 수를 규칙으로 검사 후 방송)
- `public/js/net.js` — 연결 방식(PeerJS / WebSocket 중계)
- `public/js/games/*.js` — 게임 하나 = 파일 하나: `setup`(시작 상태), `move`(규칙 검사), `view`(화면), `rules`(도움말), `demo`(규칙 애니메이션 대본)
- 새 게임 추가: `tictactoe.js`를 복사해 고친 뒤 `games/index.js`에 등록
- `server.js` — 방법 A용 서버(파일 제공 + 중계)

## 맥 앱(.app) 다시 만들기
`macsrc/`의 main.js·package.json을 새 폴더에 두고 `server.js`, `public/`을 복사 → `npm i` →
`npx @electron/packager . MathGames --platform=darwin --arch=arm64,x64 --icon=icon.icns --asar`
게임을 추가하면 `public/js/version.js`의 버전을 올려 주세요.
