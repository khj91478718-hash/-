// 앱 시작점: 탭 이동, 위쪽 바, 다시 그리기, 알림
// 화면은 js/views/ 폴더에 탭마다 하나씩 있어요.
import { ICON } from './art.js';
import { $, $$, app, on, closeSheet } from './ui.js';
import { state, loadData, migrate, loadWeather, buildInbox, notifyNew, shareConfigWithWorker } from './store.js';
import { homeView } from './views/home.js';
import { calView } from './views/cal.js';
import { diaryView } from './views/diary.js';
import { chatView, mountChat } from './views/chat.js';
import { crewView, seedPosts } from './views/crew.js';
import { welcomeView, mountWelcome, applyLook, openSettings, filterLabel } from './views/setup.js';

const TABS = {
  home: { title: '농사 비서', view: homeView, filter: true },
  cal: { title: '달력', view: calView, filter: true },
  diary: { title: '일기', view: diaryView, filter: true },
  chat: { title: '비서', view: chatView, mount: mountChat },
  crew: { title: '크루', view: crewView },
};

// 하단 탭·위쪽 버튼에 손그림 아이콘
$$('#tabs button').forEach((b) => (b.querySelector('span').innerHTML = ICON[{ home: 'home', cal: 'cal', diary: 'diary', chat: 'chat', crew: 'crew' }[b.dataset.tab]]));
$('#btn-settings').innerHTML = ICON.settings;
$('#btn-bell').innerHTML = ICON.bell + '<em id="bell-n" hidden></em>';

function render() {
  const started = !!state.profile && state.fields.length > 0;
  document.body.classList.toggle('setup', !started);
  $('#tabs').hidden = !started;
  $$('.top .icon-btn, #btn-filter').forEach((b) => (b.hidden = !started));
  if (!started) { $('#title').textContent = ''; $('#view').innerHTML = welcomeView(); mountWelcome(); return; }

  const tab = TABS[state.tab];
  $('#title').textContent = tab.title;
  $('#btn-filter').hidden = !tab.filter || state.fields.length < 2;
  $('#btn-filter').innerHTML = `📍 ${filterLabel()} ▾`;
  $$('#tabs button').forEach((b) => (b.dataset.tab === state.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  document.body.dataset.tab = state.tab;
  $('#view').innerHTML = tab.view();
  tab.mount?.();

  const n = buildInbox().length;
  $('#bell-n').hidden = !n; $('#bell-n').textContent = n;
}

function go(tab, keep) {
  if (!keep && tab === 'diary') state.diaryCrop = null;
  state.tab = tab;
  closeSheet();
  render();
  if (!keep) scrollTo(0, 0);
}
app.render = render;
app.go = go;

$('#tabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
$('#btn-settings').addEventListener('click', openSettings);
on('settings', openSettings);

// ── 시작 ────────────────────────────────────────────────
(async () => {
  try { await seedPosts(); await loadData(); await migrate(); await loadData(); } catch (e) { console.error(e); }
  applyLook();
  render();
  if (state.fields.length) {
    await loadWeather();
    render();
    await notifyNew();
    shareConfigWithWorker();
  }
})();

// 다시 앱으로 돌아오면(아침에 열면) 날씨를 새로 보고 알림 확인
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !state.fields.length) return;
  await loadWeather();
  render();
  notifyNew();
});

// 오프라인에서도 열리도록 + 알림용 서비스 워커
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
