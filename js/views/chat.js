// 💬 비서: 채팅 화면. 말(🎤)이나 큰 버튼으로 물어봐요.
import { CROPS, PRODUCTS } from '../data.js';
import { ICON } from '../art.js';
import { settings } from '../db.js';
import { $, $$, esc, on, openSheet, toast, app, listen, won, shareText } from '../ui.js';
import { state, plan, tasksOn, mainField, cropsIn, autoAddContacts } from '../store.js';
import { todayIso, addDays, fmt, when } from '../planner.js';
import * as ai from '../assistant.js';
import { blockName, fieldName } from './common.js';

const QUICK = ['오늘 뭐 해?', '내일 할 일', '비 오면 어떡해?', '비료 계산', '농기구 빌리기', '거래처 전화', '수확 언제야?'];

export function chatView() {
  const msgs = state.chat.length ? state.chat : [{ me: false, text: `안녕하세요 ${state.profile.name}님! 저는 농사 비서예요 🌾\n아래 큰 버튼을 누르거나 🎤를 눌러 말로 물어보세요.` }];
  return `
  <section class="chat-wrap">
    <div class="chat" id="chat">${msgs.map((m) => `<div class="bubble ${m.me ? 'me' : 'bot'}">${esc(m.text)}${m.buttons?.length ? `<div class="bubble-btns">${m.buttons.map((b) => `<button class="btn sm" data-act="${b.act}" ${b.data ? Object.entries(b.data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ') : ''}>${esc(b.label)}</button>`).join('')}</div>` : ''}</div>`).join('')}</div>
  </section>
  <div class="composer">
    <div class="quick">${QUICK.map((q) => `<button data-act="ask" data-q="${q}">${q}</button>`).join('')}</div>
    <form class="row" id="ask-form">
      <button type="button" class="mic big-mic" data-act="ask-voice" aria-label="말로 묻기">${ICON.mic}</button>
      <input id="ask-input" placeholder="물어볼 말을 적거나 🎤" autocomplete="off">
      <button class="btn send">보내기</button>
    </form>
    ${state.chat.length ? '<button class="link" data-act="chat-clear">대화 지우기</button>' : ''}
  </div>`;
}

export function mountChat() {
  const c = $('#chat');
  if (c) c.scrollTop = c.scrollHeight;
  $('#ask-form')?.addEventListener('submit', (e) => { e.preventDefault(); const v = $('#ask-input').value.trim(); if (v) ask(v); });
}

async function ask(q) {
  state.chat.push({ me: true, text: q, at: Date.now() });
  const a = await answer(q);
  state.chat.push({ me: false, ...a, at: Date.now() });
  state.chat = state.chat.slice(-60);
  settings.set('chat', state.chat);
  app.render();
}
on('ask', (el) => ask(el.dataset.q));
on('ask-voice', () => listen((t) => ask(t), $('#ask-input')));
on('chat-clear', () => { state.chat = []; settings.set('chat', []); app.render(); });

// ── 대답 만들기 (규칙 기반. 나중에 진짜 AI로 바꿀 수 있어요) ─────────
async function answer(q) {
  const s = q.replace(/\s/g, '');
  const has = (...w) => w.some((x) => s.includes(x));
  const p = plan();
  const list = (date) => tasksOn(date).filter((t) => !t.done);
  const lines = (ts) => ts.map((t) => `· [${blockName(t.block).split(' ')[0]}] ${fieldName(t.fieldId)} ${t.cropName && t.cropName !== fieldName(t.fieldId) ? t.cropName + ' ' : ''}${t.title}`).join('\n');

  // 글 속에 전화번호가 있으면 연락처로 저장
  const added = await autoAddContacts(q);
  if (added.length) return { text: `📇 ${added.map((c) => `${c.name}(${c.phone})`).join(', ')}를 ${added[0].role === 'rental' ? '농기구 대여' : added[0].role === 'vendor' ? '거래처' : '크루'} 연락처에 저장했어요!`, buttons: [{ label: '연락처 보기', act: 'go-crew' }] };

  if (has('내일')) {
    const ts = list(addDays(todayIso(), 1));
    return { text: ts.length ? `내일 할 일 ${ts.length}개예요.\n${lines(ts)}` : '내일은 잡힌 일이 없어요 🙂', buttons: [{ label: '달력에서 보기', act: 'go-day', data: { date: addDays(todayIso(), 1) } }] };
  }
  if (has('오늘', '뭐해', '할일', '일정')) {
    const ts = list(todayIso());
    const moved = ts.filter((t) => t.moved && t.moved.dir !== 'late');
    return { text: ts.length ? `오늘 할 일 ${ts.length}개예요. 중요한 순서로 알려 드릴게요.\n${lines(ts.sort((a, b) => b.score - a.score))}${moved.length ? `\n\n🔁 ${moved.map((t) => t.moved.msg).join('\n')}` : ''}` : '오늘은 급한 일이 없어요. 쉬어 가세요 🍵',
      buttons: [{ label: '오늘 일정 보기', act: 'go-day', data: { date: todayIso() } }] };
  }
  if (has('비료', '거름', '계산', '견적', '토양', '흙')) {
    const c = cropsIn()[0];
    const f = mainField();
    if (!c) return { text: '작물을 먼저 등록해 주세요!' };
    const r = ai.calcFertilizer({ cropKey: c.type, pyeong: c.pyeong || f.pyeong });
    return { text: `${f.name} ${CROPS[c.type].name} ${c.pyeong || f.pyeong}평 기준이에요.\n${r.items.map((x) => `· ${x.name} ${x.kg.toFixed(1)}kg (${x.bags}포대)`).join('\n')}\n예상 ${won(r.total)}`, buttons: [{ label: '🧮 계산기 열기', act: 'calc' }] };
  }
  if (has('비', '날씨', '서리', '폭염', '더워', '추워', '바람', '태풍')) {
    const al = p.alerts.slice(0, 4);
    const moved = p.tasks.filter((t) => t.moved && ['early', 'later', 'skip', 'watch'].includes(t.moved.dir) && t.date <= addDays(todayIso(), 3));
    const w = state.wx[mainField()?.id]?.daily?.[0];
    return { text: `${w ? `오늘 ${Math.round(w.min)}~${Math.round(w.max)}℃, 비 확률 ${w.pop}%예요.\n` : ''}${al.length ? `⚠️ 날씨 경고\n${al.map((a) => `${a.icon} ${a.title} — ${a.text}`).join('\n')}` : '사흘 안에 큰 날씨 경고는 없어요 ☀️'}${moved.length ? `\n\n그래서 일정을 이렇게 바꿨어요:\n${moved.slice(0, 5).map((t) => t.moved.msg).join('\n')}` : ''}` };
  }
  if (has('빌리', '대여', '콤바인', '트랙터', '이앙기', '농기구', '임대')) {
    const rent = p.tasks.filter((t) => t.kind === 'rental' && !t.done);
    return { text: `${rent.length ? `AI가 잡아둔 대여 일정이에요.\n${rent.map((t) => `· ${fmt(t.date)} ${t.title} (${fieldName(t.fieldId)})`).join('\n')}` : '지금 잡힌 대여 일정은 없어요.'}\n\n가까운 농기계임대사업소를 찾아 전화해 보세요.`, buttons: [{ label: '🚜 대여소 찾기', act: 'rental' }] };
  }
  if (has('전화', '연락', '거래처', '농협', '농약사')) {
    const cs = state.contacts.filter((c) => c.role !== 'crew');
    return { text: cs.length ? `저장된 거래처예요.\n${cs.map((c) => `· ${c.name} ${c.phone}`).join('\n')}` : '저장된 거래처가 없어요.\n"농약사 010-1234-5678"처럼 말해 주시면 바로 저장해요!', buttons: [{ label: '📇 연락처 보기', act: 'go-crew' }] };
  }
  const f = mainField();
  return { text: ai.answer(q, { myCrops: cropsIn(), weather: state.wx[f?.id]?.daily, farm: { pyeong: f?.pyeong } }) };
}
on('go-crew', () => app.go('crew'));

// ════════════════════════════════════════════════════════
// 🧮 비료·토양 계산기 (시트)
// ════════════════════════════════════════════════════════
on('calc', () => {
  const f = mainField();
  const c0 = cropsIn()[0];
  const st = { cropKey: c0?.type || 'rice', pyeong: c0?.pyeong || f?.pyeong || 100, soilDepthCm: 0, prices: settings.get('prices', {}) };
  const draw = (s) => {
    const r = ai.calcFertilizer(st);
    s.innerHTML = `<button class="sheet-close" data-close aria-label="닫기">✕</button><h2>비료·토양 계산</h2>
    <div class="field"><span>작물</span><div class="chips">${Object.entries(CROPS).map(([k, v]) => `<button class="chip" data-k="${k}" aria-pressed="${k === st.cropKey}">${v.icon} ${v.name}</button>`).join('')}</div></div>
    <div class="field"><span>크기</span><div class="stepper"><button data-step="-1" aria-label="줄이기">−</button><output>${st.pyeong}</output><span>평</span><button data-step="1" aria-label="늘리기">＋</button></div>
      <div class="chips">${state.fields.map((x) => `<button class="chip sm" data-py="${x.pyeong}">${esc(x.name)} ${x.pyeong}평</button>`).join('')}</div></div>
    <div class="field"><span>새 흙 채우기</span><div class="chips">${[0, 10, 20, 30].map((v) => `<button class="chip" data-soil="${v}" aria-pressed="${v === st.soilDepthCm}">${v ? v + 'cm' : '안 해요'}</button>`).join('')}</div></div>
    <section class="card quote-card"><div class="wheat-strip" role="img" aria-label="고개 숙인 벼 이삭"></div>
      <table class="quote"><thead><tr><th>품목</th><th>필요량</th><th>금액</th></tr></thead>
      <tbody>${r.items.map((x) => `<tr><td><b>${x.name}</b><span class="why">${x.why}</span></td><td>${x.isL ? Math.round(x.kg) + 'L' : x.kg < 1 ? Math.round(x.kg * 1000) + 'g' : x.kg.toFixed(1) + 'kg'}<span class="why">${x.bags}포대</span></td><td>${won(x.cost)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td colspan="2">합계</td><td class="total">${won(r.total)}</td></tr></tfoot></table>
      <p class="small">💡 ${r.split}</p></section>
    <details class="card"><summary><b>가격 바꾸기</b> <span class="small">(예시 가격)</span></summary>${Object.entries(PRODUCTS).map(([k, x]) => `<label class="field"><span>${x.name} 1포대</span><input type="number" inputmode="numeric" data-price="${k}" value="${st.prices[k] ?? x.price}"></label>`).join('')}</details>
    <div class="row"><button class="btn" id="calc-share">거래처에 보내기</button></div>
    <p class="small">※ 농촌진흥청 표준시비량을 참고한 근사치예요.</p>`;
  };
  openSheet('', (s) => {
    draw(s);
    s.addEventListener('change', (e) => { if (e.target.dataset.price) { st.prices[e.target.dataset.price] = +e.target.value || 0; settings.set('prices', st.prices); draw(s); } });
    s.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.k) st.cropKey = b.dataset.k;
      else if (b.dataset.step) st.pyeong = Math.max(10, st.pyeong + (st.pyeong < 500 ? 50 : 100) * +b.dataset.step);
      else if (b.dataset.py) st.pyeong = +b.dataset.py;
      else if (b.dataset.soil) st.soilDepthCm = +b.dataset.soil;
      else if (b.id === 'calc-share') {
        const r = ai.calcFertilizer(st);
        shareText(`[${r.crop.name} ${st.pyeong}평 비료 주문 문의]\n${r.items.map((x) => `- ${x.name} ${x.bags}포대`).join('\n')}\n가능한 날짜 알려 주세요 🙏`, state.contacts.filter((c) => c.role === 'vendor').map((c) => c.phone));
        return;
      } else return;
      draw(s);
    });
  });
});

export { $$, toast, when };
