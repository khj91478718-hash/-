// 🌱 일기: "오늘 한 일"을 큰 버튼으로 고르기 · 말로 기록 · 사진 기록
// 고른 일은 AI 일정에 바로 반영되고, 달력에 아이콘으로 표시돼요.
import { CROPS, ACTS } from '../data.js';
import { ACT_ICON, ICON, SCARECROW } from '../art.js';
import { db, uid } from '../db.js';
import { $, $$, esc, on, openSheet, closeSheet, toast, app, listen, takePhoto, sure, shareText } from '../ui.js';
import { state, loadData, cropsIn, inFilter, fieldById, autoAddContacts } from '../store.js';
import { todayIso, fmt, addDays, diffDays } from '../planner.js';
import { ring, cropName, fieldName } from './common.js';

export function diaryView() {
  if (state.diaryCrop) return cropDetail();
  const logs = state.logs.filter((l) => inFilter(l.fieldId)).sort((a, b) => b.date.localeCompare(a.date) || (b.at || 0) - (a.at || 0));
  return `
  <section class="log-cta">
    <button class="btn big full" data-act="log-acts">${ACT_ICON.water}<span>오늘 한 일 기록하기</span></button>
    <div class="row"><button class="btn ghost big" data-act="log-voice"><i class="mi">${ICON.mic}</i>말로 기록</button>
      <button class="btn ghost big" data-act="log-photo"><i class="mi">${ICON.camera}</i>사진 기록</button></div>
  </section>

  <section>
    <div class="sec-title"><h2>내 작물</h2><button class="link" data-act="add-crop">+ 추가</button></div>
    ${cropsIn().map((c) => {
      const r = ring(c, 'sm');
      return `<div class="card"><button class="mycrop" data-act="open-crop" data-id="${c.id}">${r.html}
        <div><b>${esc(cropName(c))}</b> <span class="tag">${esc(fieldName(c.fieldId))}</span>
          <div class="small">${r.p.age}일째 · ${r.p.stage.name}</div><div class="bar"><i style="width:${r.p.progress * 100}%"></i></div></div>
        <span class="label">${r.p.dday > 0 ? 'D-' + r.p.dday : '수확!'}</span></button></div>`;
    }).join('') || `<div class="card empty">${SCARECROW}<p>허수아비가 심심해해요. 작물을 심어볼까요?</p><button class="btn" data-act="add-crop">작물 추가하기</button></div>`}
  </section>

  <section>
    <div class="sec-title"><h2>최근 기록</h2></div>
    <div class="timeline">${logs.slice(0, 30).map(logCard).join('') || '<div class="card muted">아직 기록이 없어요. 위의 큰 버튼을 눌러 보세요!</div>'}</div>
  </section>`;
}

function logCard(l) {
  const crops = (l.cropIds || []).map((id) => state.crops.find((c) => c.id === id)).filter(Boolean);
  return `<article class="entry">
    ${l.photo ? `<img src="${l.photo}" alt="기록 사진">` : ''}
    <div class="body"><div class="meta"><span>${fmt(l.date)} · ${esc(fieldName(l.fieldId))} ${crops.map((c) => CROPS[c.type].icon).join('')}</span>
      <button class="link" data-act="del-log" data-id="${l.id}" style="padding:0">삭제</button></div>
      <div class="act-tags">${(l.acts || []).map((a) => { const x = ACTS.find((y) => y.id === a); return x ? `<span class="act-tag"><i>${ACT_ICON[a] || ACT_ICON.look}</i>${x.name}</span>` : ''; }).join('')}</div>
      ${l.height ? `<b>키 ${esc(l.height)}cm</b> ` : ''}${l.memo ? `<p>${esc(l.memo)}</p>` : ''}</div></article>`;
}

function cropDetail() {
  const c = state.crops.find((x) => x.id === state.diaryCrop);
  if (!c) { state.diaryCrop = null; return diaryView(); }
  const crop = CROPS[c.type];
  const r = ring(c, 'lg');
  const p = r.p;
  const logs = state.logs.filter((l) => l.cropIds?.includes(c.id) || (!l.cropIds?.length && l.fieldId === c.fieldId)).sort((a, b) => b.date.localeCompare(a.date));
  return `
  <button class="link" data-act="back-diary">← 일기로</button>
  <section class="card center">${r.html}<h2 style="font-size:26px">${esc(cropName(c))}</h2>
    <div class="muted">${crop.icon} ${crop.name} · ${esc(fieldName(c.fieldId))} · ${fmt(c.planted)} 심음 · ${p.age}일째 · ${p.stage.name}</div></section>
  <section class="card"><div class="label">수확 예측</div>
    <h2 style="font-size:23px;margin:4px 0">${p.from.getMonth() + 1}월 ${p.from.getDate()}일 ~ ${p.to.getMonth() + 1}월 ${p.to.getDate()}일 <span class="total">${p.dday > 0 ? 'D-' + p.dday : '지금 가능!'}</span></h2>
    <p class="small">${esc(p.note)}</p><p>💡 ${crop.tip}</p></section>
  <section><div class="sec-title"><h2>기록</h2><button class="btn sm" data-act="log-acts" data-crop="${c.id}">+ 기록</button></div>
    <div class="timeline">${logs.map(logCard).join('') || '<div class="card muted">첫 기록을 남겨 보세요 📸</div>'}</div></section>
  <button class="btn ghost full" data-act="del-crop" data-id="${c.id}">이 작물 삭제</button>`;
}

on('open-crop', (el) => { state.diaryCrop = el.dataset.id; app.go('diary', true); scrollTo(0, 0); });
on('back-diary', () => { state.diaryCrop = null; app.render(); });
on('del-crop', async (el) => { if (!sure(el, '한 번 더 누르면 지워져요')) return; await db.del('crops', el.dataset.id); state.diaryCrop = null; await loadData(); app.render(); });
on('del-log', async (el) => { if (!sure(el, '정말 삭제?')) return; await db.del('diary', el.dataset.id); await loadData(); app.render(); });

// ════════════════════════════════════════════════════════
// 기록하기 시트: 농지 → 작물 → 한 일(큰 버튼) → 사진·말 메모
// ════════════════════════════════════════════════════════
export function openLogSheet(pre = {}) {
  const crop0 = pre.cropId && state.crops.find((c) => c.id === pre.cropId);
  const d = {
    date: pre.date || todayIso(),
    fieldId: pre.fieldId || crop0?.fieldId || (state.filter !== 'all' ? state.filter : state.fields[0]?.id),
    cropIds: pre.cropIds || (crop0 ? [crop0.id] : null),
    acts: new Set(pre.acts || []), memo: pre.memo || '', photo: pre.photo || null, share: false,
  };
  const draw = (s) => {
    const crops = state.crops.filter((c) => c.fieldId === d.fieldId);
    if (!d.cropIds) d.cropIds = crops.map((c) => c.id);
    s.innerHTML = `<button class="sheet-close" data-close aria-label="닫기">✕</button>
    <h2>${d.date === todayIso() ? '오늘' : fmt(d.date)} 한 일</h2>
    <div class="field"><span>어느 농지?</span><div class="chips">${state.fields.map((f) => `<button type="button" class="chip" data-f="${f.id}" aria-pressed="${f.id === d.fieldId}">${esc(f.name)}</button>`).join('')}</div></div>
    ${crops.length ? `<div class="field"><span>어떤 작물? <small>(여러 개)</small></span><div class="chips">${crops.map((c) => `<button type="button" class="chip" data-c="${c.id}" aria-pressed="${d.cropIds.includes(c.id)}">${CROPS[c.type].icon} ${esc(cropName(c))}</button>`).join('')}</div></div>` : ''}
    <div class="field"><span>무엇을 했나요? <small>(눌러서 고르기)</small></span>
      <div class="act-grid">${ACTS.map((a) => `<button type="button" class="act-btn" data-a="${a.id}" aria-pressed="${d.acts.has(a.id)}"><i>${ACT_ICON[a.id]}</i><b>${a.name}</b></button>`).join('')}</div></div>
    <div class="row"><button type="button" class="btn ghost big" id="lg-photo"><i class="mi">${ICON.camera}</i>${d.photo ? '사진 다시' : '사진 찍기'}</button>
      <button type="button" class="btn ghost big" id="lg-voice"><i class="mi">${ICON.mic}</i>말로 메모</button></div>
    ${d.photo ? `<img class="lg-photo" src="${d.photo}" alt="찍은 사진">` : ''}
    <label class="field"><span>메모 (선택)</span><textarea id="lg-memo" placeholder="말로 메모를 누르면 받아 적어요">${esc(d.memo)}</textarea></label>
    <button type="button" class="toggle" id="lg-share" aria-pressed="${d.share}"><span>📣 크루에게도 알리기</span><small>저장하면서 카톡·문자로 보내요</small></button>
    <button type="button" class="btn full big" id="lg-save">저장하기</button>`;
  };
  openSheet('', (s) => {
    draw(s);
    s.addEventListener('input', (e) => { if (e.target.id === 'lg-memo') d.memo = e.target.value; });
    s.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.f) { d.fieldId = b.dataset.f; d.cropIds = null; draw(s); }
      else if (b.dataset.c) { d.cropIds = d.cropIds.includes(b.dataset.c) ? d.cropIds.filter((x) => x !== b.dataset.c) : [...d.cropIds, b.dataset.c]; b.setAttribute('aria-pressed', d.cropIds.includes(b.dataset.c)); }
      else if (b.dataset.a) { d.acts.has(b.dataset.a) ? d.acts.delete(b.dataset.a) : d.acts.add(b.dataset.a); b.setAttribute('aria-pressed', d.acts.has(b.dataset.a)); }
      else if (b.id === 'lg-photo') { const ph = await takePhoto(); if (ph) { d.photo = ph; draw(s); } }
      else if (b.id === 'lg-voice') listen((t) => { d.memo = d.memo ? `${d.memo} ${t}` : t; parseInto(d, t); draw(s); }, $('#lg-memo', s));
      else if (b.id === 'lg-share') { d.share = !d.share; b.setAttribute('aria-pressed', d.share); }
      else if (b.id === 'lg-save') {
        if (!d.acts.size && !d.memo && !d.photo) return toast('한 일을 하나 골라 주세요');
        if (!d.acts.size) d.acts.add('look');
        const log = { id: uid(), date: d.date, fieldId: d.fieldId, cropIds: d.cropIds || [], acts: [...d.acts], memo: d.memo.trim(), photo: d.photo, at: Date.now() };
        await db.put('diary', log);
        // 벌레·병을 봤으면 AI가 내일 방제 일정을 넣어요
        if (d.acts.has('bug')) await db.put('tasks', { id: 'u:' + uid(), date: addDays(d.date, 1), kind: 'spray', fieldId: d.fieldId, title: '벌레·병 확인하고 방제' });
        const added = await autoAddContacts(log.memo);
        await loadData();
        closeSheet(); app.render();
        toast([feedback(log), added.length ? `📇 ${added.map((c) => c.name).join(', ')} 연락처를 저장했어요` : ''].filter(Boolean).join('\n'), 4500);
        if (d.share) shareText(workNote(log), state.contacts.filter((c) => c.role === 'crew').map((c) => c.phone));
      }
    });
  });
}

// 기록을 보고 AI가 일정에 어떻게 반영했는지 알려줘요
function feedback(log) {
  const crops = log.cropIds.map((id) => state.crops.find((c) => c.id === id)).filter(Boolean);
  const msg = [];
  if (log.acts.includes('water')) { const days = Math.min(...crops.map((c) => (c.type === 'rice' ? 3 : Math.max(2, CROPS[c.type].water))), 7); msg.push(`💧 다음 물 주기는 ${days}일 뒤로 잡았어요`); }
  if (log.acts.includes('fert')) msg.push('🌾 비료 일정을 끝난 걸로 표시했어요');
  if (log.acts.includes('spray')) msg.push('🧴 다음 방제는 2주 뒤로 잡았어요');
  if (log.acts.includes('mulch')) msg.push('🌞 비닐 덮어서 풀 뽑기 일정을 뺐어요');
  if (log.acts.includes('weed')) msg.push('🌿 다음 풀 뽑기는 3주 뒤예요');
  if (log.acts.includes('harvest')) msg.push('🎉 수확 축하해요! 남은 일정을 정리했어요');
  if (log.acts.includes('bug')) msg.push('🐛 내일 방제 일정을 넣었어요');
  return msg.join('\n') || '📒 기록했어요!';
}

export function workNote(log) {
  const names = log.acts.map((a) => ACTS.find((x) => x.id === a)?.name).filter(Boolean);
  return `🌾 [작업일지] ${fmt(log.date)} ${fieldName(log.fieldId)}\n${names.map((n) => `✔ ${n}`).join('\n')}${log.memo ? `\n📝 ${log.memo}` : ''}\n- ${state.profile.name} 드림 🙌`;
}

// 말에서 한 일·농지·작물 알아듣기 ("윗밭 고추에 물 주고 비료 줬어")
const WORDS = [
  ['water', /물\s?(줬|주|뿌)|관수|논물/], ['fert', /비료|거름/], ['spray', /약|방제|농약/], ['mulch', /비닐|멀칭/],
  ['weed', /풀|김매|제초/], ['plant', /심었|심고|파종|모내/], ['prune', /순|곁순|가지/], ['stake', /지주|묶/],
  ['harvest', /수확|베었|벴|캤|땄|추수/], ['bug', /벌레|병|진딧|나방/], ['buy', /샀|구매|사 왔|사왔/],
];
export function parseInto(d, text) {
  for (const [id, re] of WORDS) if (re.test(text)) d.acts.add(id);
  const f = state.fields.find((x) => text.includes(x.name));
  if (f) { d.fieldId = f.id; d.cropIds = null; }
  const cs = state.crops.filter((c) => c.fieldId === d.fieldId && (text.includes(CROPS[c.type].name) || (c.nick && text.includes(c.nick))));
  if (cs.length) d.cropIds = cs.map((c) => c.id);
  if (diffDays(todayIso(), d.date) === 0 && /어제/.test(text)) d.date = addDays(todayIso(), -1);
}

on('log-acts', (el) => openLogSheet({ date: el.dataset.date, cropId: el.dataset.crop }));
on('log-photo', async () => { const photo = await takePhoto(); if (photo) openLogSheet({ photo }); });
on('log-voice', () => listen((text) => {
  const d = { date: todayIso(), fieldId: state.filter !== 'all' ? state.filter : state.fields[0]?.id, cropIds: null, acts: new Set() };
  parseInto(d, text);
  openLogSheet({ ...d, acts: [...d.acts], memo: text });
  toast('알아들은 내용을 골라 뒀어요. 맞으면 저장을 눌러요');
}));

export { $$, fieldById };
