// 👥 크루: 같이 일하는 사람들에게 버튼 하나로 '농사 알림' 보내기
//    + 크루·거래처·농기구 대여 연락처 + 크루 소식(자랑 피드)
import { CROPS, ACTS } from '../data.js';
import { ICON } from '../art.js';
import { db, uid, settings } from '../db.js';
import { $, $$, esc, on, openSheet, closeSheet, toast, app, shareText, takePhoto, sure } from '../ui.js';
import { state, loadData, plan, tasksOn, mainField } from '../store.js';
import { todayIso, addDays, fmt, when } from '../planner.js';
import { regionLabel } from '../regions.js';
import { fieldName } from './common.js';

const ROLES = { crew: '크루', vendor: '거래처', rental: '농기구 대여' };
const phonesOf = (role) => state.contacts.filter((c) => c.role === role).map((c) => c.phone);

// 오늘 작업일지 (귀여운 말투로 자동 작성)
function todayNote() {
  const t = todayIso();
  const done = tasksOn(t).filter((x) => x.done);
  const left = tasksOn(t).filter((x) => !x.done);
  const logs = state.logs.filter((l) => l.date === t);
  const acts = [...new Set(logs.flatMap((l) => l.acts.map((a) => `${fieldName(l.fieldId)} ${ACTS.find((x) => x.id === a)?.name || ''}`)))];
  const w = state.wx[mainField()?.id]?.daily?.[0];
  return `🌾 ${state.profile.name}네 농사 알림 🌾\n${fmt(t)}${w ? ` · ${Math.round(w.min)}~${Math.round(w.max)}℃` : ''}\n\n`
    + (acts.length || done.length ? `오늘 해낸 일 💪\n${[...acts, ...done.filter((x) => x.doneBy !== 'log').map((x) => `${fieldName(x.fieldId)} ${x.title}`)].map((x) => `✔ ${x}`).join('\n')}\n\n` : '')
    + (left.length ? `아직 남은 일 🙏\n${left.slice(0, 5).map((x) => `☐ ${fieldName(x.fieldId)} ${x.title}`).join('\n')}\n\n` : '')
    + (plan().alerts[0] ? `${plan().alerts[0].icon} ${plan().alerts[0].title}! ${plan().alerts[0].text}\n\n` : '')
    + '오늘도 다들 고생 많았어요 🍚🌾';
}

function presets() {
  const f = mainField();
  const p = plan();
  const rent = p.tasks.find((t) => t.kind === 'rental' && !t.done);
  const al = p.alerts.find((a) => a.date === addDays(todayIso(), 1)) || p.alerts[0];
  return [
    al && `${al.icon} ${al.title}래요! ${al.type === 'frost' ? '퇴근 전에 부직포 같이 덮어요 🧣' : al.type === 'heat' ? '한낮엔 그늘에서 쉬고 물 많이 마시기! 🧊' : al.type === 'wind' ? '하우스랑 지주 같이 묶어요 💪' : '오늘 작업은 쉬어요. 푹 쉬고 내일 봐요 ☔'}`,
    `🌾 내일 아침 7시, ${f?.name || '논'}에서 만나요! 밀짚모자 꼭 챙기기~ 👒`,
    '🍚 새참 준비됐어요! 다들 논두렁으로 모여요~ 🥤',
    '💧 물꼬 다 봤어요! 논이 촉촉해요, 걱정 마세요~',
    rent ? `🚜 ${rent.title.replace(' 예약', '')}! ${fmt(addDays(rent.date, 7))}쯤 벼 베기 들어가요. 일정 비워 두세요~` : '🚜 농기구 빌렸어요! 같이 일할 사람 손 들어요 ✋',
    '🐛 벌레 봤어요! 내일 아침 일찍 약 치러 가요. 마스크 챙기기 😷',
    '🎉 오늘 일 끝! 다들 진짜 고생했어요. 푹 쉬세요 🛌',
  ].filter(Boolean);
}

export function crewView() {
  const group = (role) => state.contacts.filter((c) => c.role === role);
  const row = (c) => `<li class="person"><span class="avatar">${esc(c.name[0])}</span>
    <span class="pinfo"><b>${esc(c.name)}</b>${c.auto ? '<em class="badge">자동 추가</em>' : ''}<small>${esc(c.phone)}</small></span>
    <a class="btn sm call" href="tel:${esc(c.phone.replace(/-/g, ''))}" aria-label="${esc(c.name)}에게 전화">📞 전화</a>
    <button class="link" data-act="del-contact" data-id="${c.id}">빼기</button></li>`;
  const posts = [...state.posts].sort((a, b) => b.at - a.at);

  return `
  <section class="send-card">
    <button class="btn huge full" data-act="crew-quick">📣 농사 알림 보내기</button>
    <p class="small center">오늘 작업일지를 귀엽게 정리해서 ${group('crew').length ? `크루 ${group('crew').length}명에게` : '카톡·문자로'} 보내요</p>
    <div class="presets">${presets().map((t, i) => `<button class="preset" data-act="crew-preset" data-i="${i}">${esc(t)}</button>`).join('')}</div>
  </section>

  <section>
    <div class="sec-title"><h2>우리 크루</h2><button class="link" data-act="add-contact" data-role="crew">+ 추가</button></div>
    <ul class="people card">${group('crew').map(row).join('') || '<li class="muted">같이 일하는 사람을 추가해 보세요</li>'}</ul>
  </section>

  <section>
    <div class="sec-title"><h2>거래처 · 농기구 대여</h2><button class="link" data-act="add-contact" data-role="vendor">+ 추가</button></div>
    <ul class="people card">${[...group('vendor'), ...group('rental')].map((c) => row(c).replace('<b>', `<span class="tag">${ROLES[c.role]}</span><b>`)).join('')
      || '<li class="muted">일기나 비서에 "농약사 010-1234-5678"처럼 적으면 자동으로 저장돼요</li>'}</ul>
    <button class="btn ghost full" data-act="rental">🚜 근처 농기계임대사업소 찾기</button>
  </section>

  <section>
    <div class="banner tall" style="background-image:url(img/birds.jpg)"><button class="btn" data-act="new-post">📸 크루 소식 올리기</button></div>
    ${posts.map((p) => `<article class="post">
      <div class="head"><div class="avatar">${esc(p.author[0])}</div><div><b>${esc(p.author)}</b>${p.crop ? `<span class="tag">${CROPS[p.crop]?.icon} ${CROPS[p.crop]?.name}</span>` : ''}<div class="small">${timeAgo(p.at)}</div></div></div>
      ${p.photo ? `<img src="${p.photo}" alt="게시글 사진">` : ''}
      <div class="acts"><button data-act="like" data-id="${p.id}" class="${p.liked ? 'liked' : ''}">${p.liked ? '❤️' : '🤍'} ${p.likes}</button>
        <button data-act="comment" data-id="${p.id}">💬 ${p.comments.length}</button>
        ${p.mine ? `<button data-act="del-post" data-id="${p.id}" style="margin-left:auto">🗑️</button>` : ''}</div>
      <div class="body" style="padding-top:0"><b>${esc(p.author)}</b> ${esc(p.text)}</div>
      ${p.comments.length ? `<div class="comments">${p.comments.map((m) => `<div><b>${esc(m.author)}</b> ${esc(m.text)}</div>`).join('')}</div>` : ''}
    </article>`).join('')}
    <p class="sample">지금은 소식이 이 폰에만 저장돼요. 처음 보이는 글 몇 개는 예시예요.</p>
  </section>`;
}

const timeAgo = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };

// 버튼 하나로 보내기
on('crew-quick', async () => {
  const r = await shareText(todayNote(), phonesOf('crew'));
  if (r === 'shared' || r === 'sms') toast('📣 농사 알림을 보냈어요!');
});
on('crew-send', () => app.go('crew'));
on('crew-preset', (el) => shareText(presets()[+el.dataset.i], phonesOf('crew')));

// ── 연락처 ───────────────────────────────────────────────
on('add-contact', (el) => {
  let role = el.dataset.role || 'crew';
  openSheet(`<h2>연락처 추가</h2>
    <div class="field"><span>누구예요?</span><div class="chips">${Object.entries(ROLES).map(([k, n]) => `<button type="button" class="chip" data-r="${k}" aria-pressed="${k === role}">${n}</button>`).join('')}</div></div>
    <label class="field"><span>이름</span><div class="with-mic"><input id="ct-name" maxlength="14" placeholder="예) 김씨 아저씨, 홍성농협"><button type="button" class="mic" data-mic="ct-name" aria-label="말로 입력">${ICON.mic}</button></div></label>
    <label class="field"><span>전화번호</span><input id="ct-phone" type="tel" inputmode="tel" placeholder="010-1234-5678"></label>
    <button class="btn full" id="ct-save">저장</button>`, (s) => {
    s.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (b?.dataset.r) { role = b.dataset.r; $$('[data-r]', s).forEach((x) => x.setAttribute('aria-pressed', x === b)); }
      if (b?.id === 'ct-save') {
        const name = $('#ct-name', s).value.trim(), phone = $('#ct-phone', s).value.replace(/[^0-9-]/g, '');
        if (!name || phone.replace(/-/g, '').length < 9) return toast('이름과 전화번호를 확인해 주세요');
        await db.put('contacts', { id: uid(), name, phone, role, at: Date.now() });
        await loadData(); closeSheet(); app.render(); toast('저장했어요 📇');
      }
    });
  });
});
on('del-contact', async (el) => { if (!sure(el, '뺄까요?')) return; await db.del('contacts', el.dataset.id); await loadData(); app.render(); });

// ── 농기구 대여 연계 ───────────────────────────────────────
on('rental', () => {
  const p = plan();
  const rent = p.tasks.filter((t) => t.kind === 'rental' && !t.done);
  const places = [...new Set(state.fields.map((f) => f.region?.sigungu ? `${regionLabel({ sido: f.region.sido, sigungu: f.region.sigungu })}` : null).filter(Boolean))];
  const rental = state.contacts.filter((c) => c.role === 'rental');
  openSheet(`<h2>🚜 농기구 대여</h2>
    ${rent.length ? `<div class="card"><div class="label">AI가 잡아둔 대여 일정</div><ul class="mini-list">${rent.map((t) => `<li><b>${fmt(t.date)}</b> ${esc(t.title)} <small>${esc(fieldName(t.fieldId))} 수확 7일 전</small></li>`).join('')}</ul></div>` : ''}
    <div class="field"><span>대여소 연락처</span><ul class="people">${rental.map((c) => `<li class="person"><span class="avatar">${esc(c.name[0])}</span><span class="pinfo"><b>${esc(c.name)}</b><small>${esc(c.phone)}</small></span><a class="btn sm call" href="tel:${esc(c.phone.replace(/-/g, ''))}">📞 전화</a></li>`).join('') || '<li class="muted">아직 없어요. 아래에서 찾아서 저장해 두세요.</li>'}</ul></div>
    <div class="field"><span>근처 대여소 찾기 (지도)</span>
      ${(places.length ? places : ['내 주변']).map((pl) => `<a class="btn ghost full map-link" href="https://map.naver.com/p/search/${encodeURIComponent(`${pl} 농기계임대사업소`)}" target="_blank" rel="noopener">🗺️ ${esc(pl)} 농기계임대사업소</a>`).join('')}
      <p class="small">지도에서 번호를 보고 아래 버튼으로 저장하면, 다음부터 바로 전화할 수 있어요.</p></div>
    <button class="btn full" data-act="add-contact" data-role="rental">+ 대여소 연락처 저장</button>`);
});

// ── 크루 소식 (피드) ─────────────────────────────────────
on('like', async (el) => { const p = state.posts.find((x) => x.id === el.dataset.id); p.liked = !p.liked; p.likes += p.liked ? 1 : -1; await db.put('posts', p); app.render(); });
on('del-post', async (el) => { if (!sure(el, '삭제?')) return; await db.del('posts', el.dataset.id); await loadData(); app.render(); });
on('comment', (el) => {
  const p = state.posts.find((x) => x.id === el.dataset.id);
  openSheet(`<h2>댓글</h2>${p.comments.map((m) => `<p><b>${esc(m.author)}</b> ${esc(m.text)}</p>`).join('') || '<p class="muted">첫 댓글을 남겨 보세요</p>'}
    <form class="row" id="cm-form"><div class="with-mic" style="flex:1"><input id="cm-text" required autocomplete="off" placeholder="댓글"><button type="button" class="mic" data-mic="cm-text" aria-label="말로 입력">${ICON.mic}</button></div><button class="btn" style="flex:none">등록</button></form>`,
  (s) => $('#cm-form', s).addEventListener('submit', async (e) => {
    e.preventDefault();
    p.comments.push({ author: state.profile.name, text: $('#cm-text', s).value.trim() });
    await db.put('posts', p); closeSheet(); app.render();
  }));
});
on('new-post', () => {
  let photo = null;
  openSheet(`<h2>크루 소식 올리기</h2>
    <button type="button" class="photo-pick" id="np-photo">📷 눌러서 사진 찍기</button>
    <label class="field"><span>내용</span><div class="with-mic"><textarea id="np-text" placeholder="오늘 우리 밭 이야기"></textarea><button type="button" class="mic" data-mic="np-text" aria-label="말로 입력">${ICON.mic}</button></div></label>
    <button class="btn full" id="np-save">올리기</button>`, (s) => {
    s.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (b?.id === 'np-photo') { photo = await takePhoto(); if (photo) b.innerHTML = `<img src="${photo}" alt="고른 사진">`; }
      if (b?.id === 'np-save') {
        const text = $('#np-text', s).value.trim();
        if (!text && !photo) return toast('사진이나 내용을 넣어 주세요');
        await db.put('posts', { id: uid(), author: state.profile.name, crop: '', text, photo, likes: 0, liked: false, comments: [], mine: true, at: Date.now() });
        await loadData(); closeSheet(); app.render(); toast('올렸어요!');
      }
    });
  });
});

// 처음 열 때 예시 소식
export async function seedPosts() {
  if (settings.get('seeded', false)) return;
  const h = 3600000, now = Date.now();
  const samples = [
    { author: '황금들녘', crop: 'rice', photo: 'img/harvest.jpg', text: '벼가 고개를 푹 숙였어요. 이번 주말에 드디어 추수합니다!', likes: 21, at: now - 2 * h, comments: [{ author: '감자왕', text: '들판이 완전 황금빛이네요 ✨' }] },
    { author: '허수아비지기', crop: 'rice', photo: 'img/scarecrow.jpg', text: '참새들 때문에 허수아비 새로 세웠어요. 모자가 포인트!', likes: 14, at: now - 20 * h, comments: [{ author: '주말농부', text: '모자 색이 가을이랑 딱이에요' }] },
    { author: '낫질장인', crop: 'rice', photo: 'img/reaper.jpg', text: '오늘은 낫으로 한 줄 베고 볏짚 묶었습니다. 허리가 아파도 뿌듯해요', likes: 9, at: now - 50 * h, comments: [] },
  ];
  for (const p of samples) await db.put('posts', { id: uid(), liked: false, mine: false, ...p });
  settings.set('seeded', true);
}
export { when };
