// 맥 앱 진입점: 앱 안에서 게임 서버를 켜고, 그 화면을 창으로 보여줍니다.
// 자동 업데이트: 켜질 때 GitHub 저장소의 public/version.json 을 확인해서
// 더 새 버전이 있으면 게임 파일(public 폴더)만 내려받아 바꿉니다. (.app 을 바꿀 필요 없음)
const { app, BrowserWindow, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const https = require('https');
const { start, setRoot } = require('./server.js');

const REPO = 'kkorrookk/math-board-games';
const BRANCH = 'main';
const BUNDLED = path.join(__dirname, 'public');

if (!app.requestSingleInstanceLock()) app.quit();
let win;

const webDir = () => path.join(app.getPath('userData'), 'web');
function readVersion(dir) {
  try { return JSON.parse(fs.readFileSync(path.join(dir, 'version.json'), 'utf8')).version || '0'; } catch { return '0'; }
}
function newer(a, b) { // a > b ?
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; }
  return false;
}
function currentRoot() {
  const dl = webDir();
  return fs.existsSync(path.join(dl, 'index.html')) && newer(readVersion(dl), readVersion(BUNDLED)) ? dl : BUNDLED;
}
function get(url, timeout = 8000, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'user-agent': 'math-board-games-updater', 'cache-control': 'no-cache', ...headers } }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) { res.resume(); return resolve(get(res.headers.location, timeout)); }
      if (res.statusCode !== 200) { res.resume(); return reject(new Error('HTTP ' + res.statusCode)); }
      const chunks = []; res.on('data', (c) => chunks.push(c)); res.on('end', () => resolve(Buffer.concat(chunks)));
    });
    req.setTimeout(timeout, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}
// 최신 버전 확인: raw.githubusercontent 는 최대 5분 캐시되므로 쓰지 않습니다.
// GitHub API 로 최신 커밋을 알아내 그 커밋의 version.json 을 보고, API 가 막히면(시간당 60회 제한 등)
// 브랜치 zip(매번 새로 만들어짐)을 받아 안의 version.json 으로 비교합니다.
async function latest() {
  try {
    const sha = (await get(`https://api.github.com/repos/${REPO}/commits/${BRANCH}`, 8000, { accept: 'application/vnd.github.sha' })).toString().trim();
    if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error('bad sha');
    const v = JSON.parse((await get(`https://raw.githubusercontent.com/${REPO}/${sha}/public/version.json`)).toString()).version;
    return { version: v, zip: `https://codeload.github.com/${REPO}/zip/${sha}` };
  } catch (e) {
    console.warn('api check failed, using branch zip:', e.message);
    return { version: null, zip: `https://codeload.github.com/${REPO}/zip/refs/heads/${BRANCH}` };
  }
}
let checking = false, lastCheck = 0, declined = null;
async function checkUpdate() {
  const have = readVersion(currentRoot());
  const { version, zip: zipUrl } = await latest();
  if (version && !newer(version, have)) return null;
  const zipBuf = await get(zipUrl, 60000);
  const AdmZip = require('adm-zip');
  const zip = new AdmZip(zipBuf);
  const tmp = webDir() + '-new';
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  let count = 0;
  for (const e of zip.getEntries()) {
    const m = e.entryName.match(/^[^/]+\/public\/(.+)$/);
    if (!m || e.isDirectory) continue;
    const out = path.resolve(tmp, m[1]);
    if (!out.startsWith(path.resolve(tmp) + path.sep)) continue;
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, e.getData());
    count++;
  }
  if (!count || !fs.existsSync(path.join(tmp, 'index.html'))) throw new Error('업데이트 파일이 올바르지 않아요');
  const remote = readVersion(tmp);
  if (!newer(remote, have)) { fs.rmSync(tmp, { recursive: true, force: true }); return null; }
  fs.rmSync(webDir(), { recursive: true, force: true });
  fs.renameSync(tmp, webDir());
  return remote;
}

async function createWindow() {
  setRoot(currentRoot());
  loaded = readVersion(currentRoot());
  let port;
  try { port = await start(8080); }
  catch (e) { dialog.showErrorBox('서버를 켜지 못했어요', String((e && e.message) || e)); app.quit(); return; }
  win = new BrowserWindow({ width: 1100, height: 860, minWidth: 380, title: '다함께 수학게임', backgroundColor: '#f5f3ff' });
  win.loadURL(`http://localhost:${port}/`);
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-prevent-unload', (e) => {
    const r = dialog.showMessageBoxSync(win, { type: 'question', buttons: ['닫기', '취소'], defaultId: 1, cancelId: 1, message: '방을 닫으면 모두의 게임이 끝나요. 닫을까요?' });
    if (r === 0) e.preventDefault();
  });
  // 켤 때, 그리고 창으로 돌아올 때(5분에 한 번) 새 버전 확인
  runCheck();
  win.on('focus', () => { if (Date.now() - lastCheck > 5 * 60 * 1000) runCheck(); });
}

function runCheck() {
  if (checking) return;
  checking = true; lastCheck = Date.now();
  checkUpdate().then((v) => {
    if (!win) return;
    if (!v) { v = readVersion(currentRoot()); if (v === declined || v === shownVersion()) return; }
    setRoot(currentRoot());
    const r = dialog.showMessageBoxSync(win, { type: 'info', buttons: ['지금 새로고침', '나중에'], defaultId: 0, cancelId: 1, message: `새 버전 v${v}을(를) 받았어요!`, detail: '새로고침하면 새 게임이 적용됩니다. (방을 열어 둔 상태라면 "나중에"를 누르세요. 다음에 켤 때 적용돼요)' });
    if (r === 0) { loaded = v; win.webContents.reloadIgnoringCache(); } else declined = v;
  }).catch((e) => console.warn('update check failed:', e.message)).finally(() => { checking = false; });
}
let loaded = null;
const shownVersion = () => loaded;

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
