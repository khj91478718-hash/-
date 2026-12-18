// 🏡 홈: 아침에 열자마자 3초 안에 "오늘 꼭 할 일"이 보이게
//   ① 날씨 경고 띠  ② 오늘 꼭 할 일 3개  ③ 작물 성장 캐릭터  ④ 큰 버튼 4개
import { ICON, ACT_ICON } from '../art.js';
import { describe } from '../weather.js';
import { esc, on, openSheet, app } from '../ui.js';
import { state, plan, tasksOn, mainField, cropsIn, buildInbox, toggleDone } from '../store.js';
import { todayIso, fmt } from '../planner.js';
import { taskRow, ring, cropName } from './common.js';

export function homeView() {
  const p = plan();
  const t = todayIso();
  const f = mainField();
  const w = state.wx[f?.id]?.daily?.[0];
  const d = w && describe(w.code);
  const today = tasksOn(t);
  const todo = today.filter((x) => !x.done).sort((a, b) => (b.score || 0) - (a.score || 0));
  const doneN = today.filter((x) => x.done).length;
  const warn = p.alerts.filter((a) => a.date === t || a.date === addOne(t)).filter((a) => state.filter === 'all' || a.fields.includes(f?.name));
  const moved = today.filter((x) => x.moved && ['early', 'later', 'skip'].includes(x.moved.dir)).length;
  const top = todo.slice(0, 3);

  const weatherLine = w ? `${d.icon} ${d.text} · ${Math.round(w.min)}~${Math.round(w.max)}℃ · 비 ${w.pop}%`
    : state.wxError ? '📡 날씨를 못 불러왔어요' : '⏳ 날씨 불러오는 중…';

  return `
  <section class="hero">
    <h2>${esc(state.profile.name)}님,<br>${greeting()}</h2>
    <p>${esc(f?.name || '')} · ${weatherLine}</p>
  </section>

  ${warn.map((a) => `<section class="alert ${a.level}" role="alert"><i>${a.icon}</i><div><b>${esc(a.title)}</b><span>${esc(a.text)}</span><small>${esc(a.fields.join('·'))}</small></div></section>`).join('')}
  ${moved ? `<button class="moved-bar" data-act="inbox">🔁 날씨·일정 때문에 오늘 일 ${moved}개를 옮겼어요 <b>보기 ›</b></button>` : ''}

  <section class="today card">
    <div class="sec-title"><h2>오늘 꼭 할 일</h2><span class="count">${todo.length ? `${todo.length}개 남음` : ''}${doneN ? ` · ${doneN}개 끝` : ''}</span></div>
    ${top.length ? `<ul class="tasks">${top.map((x) => taskRow(x)).join('')}</ul>`
      : `<div class="all-done">${doneN ? '🎉 오늘 일 끝! 푹 쉬세요' : '오늘은 급한 일이 없어요. 작물에게 인사 한 번 해주세요 🙂'}</div>`}
    ${todo.length > 3 ? `<button class="btn ghost full" data-act="go-day" data-date="${t}">나머지 ${todo.length - 3}개 더 보기 ›</button>` : ''}
  </section>

  <section class="quick4">
    <button class="qbtn" data-act="log-voice"><i class="mi">${ICON.mic}</i><b>말로 기록</b></button>
    <button class="qbtn" data-act="log-photo"><i class="mi">${ICON.camera}</i><b>사진 기록</b></button>
    <button class="qbtn" data-act="log-acts"><i>${ACT_ICON.water}</i><b>오늘 한 일</b></button>
    <button class="qbtn" data-act="crew-send"><i>${ICON.crew}</i><b>크루 알림</b></button>
  </section>

  <section>
    <div class="sec-title"><h2>내 작물</h2><button class="link" data-act="add-crop">+ 추가</button></div>
    <div class="crops">${cropsIn().map((c) => {
      const r = ring(c);
      return `<button class="crop" data-act="open-crop" data-id="${c.id}">${r.html}
        <b>${esc(cropName(c))}</b><span class="small">${esc(fieldNameOf(c))} · ${r.p.age}일째</span><span class="small">${r.p.stage.name}</span>
        <span class="dday">${r.p.dday > 0 ? '수확 D-' + r.p.dday : '수확 가능!'}</span></button>`;
    }).join('') || `<button class="crop" data-act="add-crop"><b>+ 작물 추가</b></button>`}</div>
  </section>`;
}

const addOne = (s) => { const [y, m, d] = s.split('-').map(Number); const x = new Date(y, m - 1, d + 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const fieldNameOf = (c) => state.fields.find((f) => f.id === c.fieldId)?.name || '';
function greeting() {
  const h = new Date().getHours();
  return h < 10 ? '좋은 아침이에요' : h < 17 ? '오늘도 풍성하게' : '오늘도 수고했어요';
}

// 할 일 체크
on('toggle-task', (el) => { toggleDone(el.dataset.id); app.render(); });

// 알림함 (종 버튼)
on('inbox', () => {
  const items = buildInbox();
  openSheet(`<h2>알림</h2>${items.length ? `<ul class="inbox">${items.map((i) => `<li class="${i.level}"><i>${i.icon}</i><div><b>${esc(i.title)}</b><span>${esc(i.text)}</span><small>${fmt(i.date)}</small></div></li>`).join('')}</ul>`
    : '<p class="muted">새 알림이 없어요 🙂</p>'}
    ${state.profile.notify ? '' : '<button class="btn full" data-act="settings">🔔 폰 알림 켜기</button>'}`);
});
