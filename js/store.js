// 앱의 모든 데이터(상태)를 한곳에서 관리해요
import { db, settings, uid } from './db.js';
import { getForecast } from './weather.js';
import { planFarm, todayIso, addDays } from './planner.js';
import { findSido } from './regions.js';
import { findContacts } from './ui.js';

export const state = {
  tab: 'home',
  profile: settings.get('profile', null), // { name, scale, sun, notify, capacityMin }
  fields: [], crops: [], logs: [], posts: [], contacts: [], userTasks: [],
  wx: {}, wxError: false, wxLoading: false,
  filter: settings.get('filter', 'all'),  // 'all' 또는 농지 id
  calDay: todayIso(), calMonth: todayIso().slice(0, 7),
  diaryCrop: null,
  chat: settings.get('chat', []),
  inbox: [],
  plan: null,
};

export const fieldById = (id) => state.fields.find((f) => f.id === id);
export const inFilter = (fieldId) => state.filter === 'all' || state.filter === fieldId;
export const cropsIn = (fieldId) => state.crops.filter((c) => (fieldId ? c.fieldId === fieldId : inFilter(c.fieldId)));
export const mainField = () => fieldById(state.filter) || state.fields[0];

export async function loadData() {
  const [crops, logs, posts, fields, contacts, userTasks] = await Promise.all(['crops', 'diary', 'posts', 'fields', 'contacts', 'tasks'].map((s) => db.all(s)));
  Object.assign(state, { crops, logs, posts, fields, contacts, userTasks });
  state.crops.sort((a, b) => a.planted.localeCompare(b.planted));
  state.fields.sort((a, b) => (a.order ?? a.at ?? 0) - (b.order ?? b.at ?? 0));
  if (state.filter !== 'all' && !fieldById(state.filter)) setFilter('all');
  state.plan = null;
}

// 예전 버전(농지 개념이 없던 때) 데이터를 새 구조로 옮겨요
export async function migrate() {
  const old = settings.get('farm', null);
  if (!old || state.profile) return;
  const sido = findSido(old.place?.name);
  const field = {
    id: uid(), name: '내 밭', type: 'field', pyeong: old.pyeong || 10, at: Date.now(),
    region: sido ? { sido: sido.name } : {}, lat: old.place?.lat ?? 37.57, lon: old.place?.lon ?? 126.98,
  };
  await db.put('fields', field);
  for (const c of await db.all('crops')) if (!c.fieldId) await db.put('crops', { ...c, fieldId: field.id });
  for (const l of await db.all('diary')) {
    if (!l.fieldId) await db.put('diary', { ...l, fieldId: field.id, cropIds: l.cropId ? [l.cropId] : [], acts: l.acts || ['look'] });
  }
  state.profile = { name: old.name || '농부', scale: 1, sun: false, notify: false, capacityMin: 300 };
  settings.set('profile', state.profile);
}

export function saveProfile(p) { state.profile = { ...state.profile, ...p }; settings.set('profile', state.profile); }
export function setFilter(id) { state.filter = id; settings.set('filter', id); }

// 저장 + 다시 불러오기
export async function save(store, item) { await db.put(store, item); await loadData(); }
export async function remove(store, id) { await db.del(store, id); await loadData(); }

// 기록·채팅 글에서 전화번호를 찾으면 연락처에 자동 추가
export async function autoAddContacts(text) {
  const added = [];
  for (const c of findContacts(text || '')) {
    if (state.contacts.some((x) => x.phone === c.phone)) continue;
    const item = { id: uid(), ...c, auto: true, at: Date.now() };
    await db.put('contacts', item);
    added.push(item);
  }
  if (added.length) await loadData();
  return added;
}

// ── 날씨: 농지마다 (같은 위치는 한 번만 받아요) ─────────────────
export async function loadWeather(force = false) {
  state.wxLoading = true; state.wxError = false;
  const wx = {};
  await Promise.all(state.fields.map(async (f) => {
    try { wx[f.id] = await getForecast(f, force); } catch { state.wxError = true; }
  }));
  state.wx = wx; state.wxLoading = false; state.plan = null;
}

// ── AI 일정 (필요할 때 한 번만 계산해요) ───────────────────────
export function plan() {
  if (!state.plan) {
    state.plan = planFarm({
      fields: state.fields, crops: state.crops, logs: state.logs, userTasks: state.userTasks,
      wx: state.wx, done: settings.get('done2', {}), capacityMin: state.profile?.capacityMin || 300,
    });
  }
  return state.plan;
}
export const tasksOn = (date) => (plan().byDate[date] || []).filter((t) => inFilter(t.fieldId));

export function toggleDone(id) {
  const done = settings.get('done2', {});
  if (done[id]) delete done[id]; else done[id] = Date.now();
  settings.set('done2', done);
  state.plan = null;
}

// ── 알림: 미뤄진 일 + 날씨 경고 ─────────────────────────────
export function buildInbox() {
  const p = plan();
  const t = todayIso(), end = addDays(t, 2);
  const items = [
    ...p.alerts.filter((a) => a.date <= addDays(t, 1)).map((a) => ({ id: 'a:' + a.id, icon: a.icon, title: a.title, text: `${a.fields.join('·')} — ${a.text}`, level: a.level, date: a.date })),
    ...p.tasks.filter((x) => x.moved && x.moved.dir !== 'late' && x.date >= t && x.date <= end && inFilter(x.fieldId))
      .map((x) => ({ id: 'm:' + x.id + ':' + x.date, icon: x.moved.icon, title: '일정이 바뀌었어요', text: x.moved.msg, level: 'info', date: x.date })),
  ];
  state.inbox = items;
  return items;
}

export async function notifyNew() {
  if (!state.profile?.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const sent = settings.get('notified', []);
  const fresh = state.inbox.filter((i) => !sent.includes(i.id));
  if (!fresh.length) return;
  const reg = await navigator.serviceWorker?.getRegistration();
  const title = fresh.length === 1 ? `${fresh[0].icon} ${fresh[0].title}` : `🌾 농사 비서 알림 ${fresh.length}개`;
  const body = fresh.slice(0, 3).map((i) => i.text).join('\n');
  try {
    if (reg) await reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'farm-daily' });
    else new Notification(title, { body, icon: 'icons/icon-192.png' });
  } catch { /* 알림이 막힌 환경 */ }
  settings.set('notified', [...sent, ...fresh.map((i) => i.id)].slice(-200));
}

// 서비스 워커가 아침에 혼자 날씨를 볼 수 있게 대표 농지 위치를 적어 둬요
export async function shareConfigWithWorker() {
  const f = state.fields[0];
  if (!f || !('caches' in window)) return;
  try {
    const c = await caches.open('farm-config');
    await c.put('farm-config.json', new Response(JSON.stringify({ lat: f.lat, lon: f.lon, name: f.name, notify: !!state.profile?.notify })));
  } catch {}
}
