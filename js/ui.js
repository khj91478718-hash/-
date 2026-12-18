// 화면 공통 도구: 시트, 알림 토스트, 음성 입력, 사진, 공유, 연락처 자동 인식
import { shrinkPhoto } from './db.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const won = (n) => Math.round(n).toLocaleString('ko-KR') + '원';

// 버튼 동작 등록부: data-act="이름" 이 붙은 버튼을 누르면 실행돼요
export const actions = {};
export const on = (name, fn) => (actions[name] = fn);
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el, e); }
});

// 다시 그리기 (app.js 가 채워 넣어요)
export const app = { render: () => {}, go: () => {} };

export function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), ms);
}

// ── 아래에서 올라오는 시트 ────────────────────────────────
export function openSheet(html, onMount) {
  $('#sheet').innerHTML = `<button class="sheet-close" data-close aria-label="닫기">✕</button>${html}`;
  $('#sheet-bg').hidden = false;
  $('#sheet').scrollTop = 0;
  onMount?.($('#sheet'));
}
export function closeSheet() { $('#sheet-bg').hidden = true; $('#sheet').innerHTML = ''; stopListening(); }
$('#sheet-bg').addEventListener('click', (e) => { if (e.target.id === 'sheet-bg' || e.target.closest('[data-close]')) closeSheet(); });

// 두 번 눌러야 지워지는 버튼 (실수 방지)
export function sure(el, label = '한 번 더 누르면 지워져요') {
  if (el.dataset.sure === '1') return true;
  el.dataset.sure = '1'; el.textContent = label;
  return false;
}

// ── 음성 입력 (말로 쓰기) ──────────────────────────────────
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
export const canListen = !!SR;
export function stopListening() { try { rec?.stop(); } catch {} rec = null; $('#listen')?.setAttribute('hidden', ''); }

// onText(글자) 로 결과를 돌려줘요. 지원 안 되는 폰이면 키보드 마이크를 안내해요.
export function listen(onText, fallbackInput) {
  if (!SR) {
    toast('이 폰은 바로 듣기가 안 돼요. 키보드의 🎤 마이크를 눌러 말해 주세요', 4000);
    fallbackInput?.focus();
    return;
  }
  stopListening();
  rec = new SR();
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  const box = $('#listen');
  box.hidden = false;
  $('#listen-text').textContent = '말씀해 주세요…';
  let final = '';
  rec.onresult = (e) => {
    const r = [...e.results].map((x) => x[0].transcript).join('');
    $('#listen-text').textContent = r;
    if (e.results[e.results.length - 1].isFinal) final = r;
  };
  rec.onerror = (e) => { if (e.error === 'not-allowed') toast('마이크 사용을 허락해 주세요'); };
  rec.onend = () => { box.hidden = true; rec = null; if (final.trim()) onText(final.trim()); };
  try { rec.start(); } catch { box.hidden = true; }
}
document.addEventListener('click', (e) => { if (e.target.closest('#listen-stop')) { try { rec?.stop(); } catch {} } });

// 입력칸 옆 마이크 버튼:  <button data-mic="입력칸id">
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mic]');
  if (!b) return;
  e.preventDefault();
  const input = document.getElementById(b.dataset.mic);
  listen((t) => { input.value = input.value ? `${input.value} ${t}` : t; input.dispatchEvent(new Event('input', { bubbles: true })); }, input);
});

// ── 사진 찍기 ──────────────────────────────────────────
export function takePhoto() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*'; input.capture = 'environment';
    input.onchange = async () => resolve(input.files[0] ? await shrinkPhoto(input.files[0]) : null);
    input.click();
  });
}

// ── 크루에게 보내기: 공유창(카톡·문자) → 안 되면 문자 앱 → 복사 ──────
export async function shareText(text, phones = []) {
  if (navigator.share) {
    try { await navigator.share({ text }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'cancel'; }
  }
  if (phones.length) { location.href = `sms:${phones.join(',')}?&body=${encodeURIComponent(text)}`; return 'sms'; }
  try { await navigator.clipboard.writeText(text); toast('글을 복사했어요. 카톡에 붙여넣어 주세요'); return 'copied'; } catch { toast('보내기가 안 되는 환경이에요'); }
  return 'fail';
}

// ── 글 속 전화번호를 찾아서 연락처로 만들기 (거래처 자동 추가) ────
const PHONE = /(01[016789]|0[2-6]\d?|070)[-.\s]?(\d{3,4})[-.\s]?(\d{4})/g;
export function findContacts(text) {
  const out = [];
  for (const m of text.matchAll(PHONE)) {
    const phone = `${m[1]}-${m[2]}-${m[3]}`;
    const before = text.slice(Math.max(0, m.index - 16), m.index).replace(/[^가-힣A-Za-z0-9 ]/g, ' ').trim().split(/\s+/).slice(-2).join(' ');
    const name = before.replace(/(번호|전화|연락처|은|는|이|가)$/g, '').trim() || '새 연락처';
    const role = /임대|대여|콤바인|트랙터|이앙기|농기계/.test(before + text) ? 'rental'
      : /농협|농약|종묘|비료|자재|상회|마트|상사|거래/.test(before + text) ? 'vendor' : 'crew';
    out.push({ name, phone, role });
  }
  return out;
}
