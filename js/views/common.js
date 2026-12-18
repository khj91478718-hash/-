// 여러 화면에서 같이 쓰는 조각들
import { CROPS, KINDS } from '../data.js';
import { ACT_ICON, TRACTOR, SHIELD, growth, FIELD_ICON } from '../art.js';
import { esc } from '../ui.js';
import { state, fieldById } from '../store.js';
import { predictHarvest } from '../assistant.js';
import { BLOCKS } from '../planner.js';

// 일의 종류 → 그림
export const kindIcon = (k) => ({ rental: TRACTOR, protect: SHIELD, care: ACT_ICON.stake })[k] || ACT_ICON[k] || ACT_ICON.look;
export const blockName = (id) => { const b = BLOCKS.find((x) => x.id === id); return b ? `${b.name} ${b.from}~${b.to}시` : ''; };
export const fieldName = (id) => fieldById(id)?.name || '';
export const fieldIcon = (f) => FIELD_ICON[f?.type] || FIELD_ICON.field;
export const cropName = (c) => c.nick || CROPS[c.type]?.name || '';

// 할 일 한 줄: 큰 체크 버튼 + 그림 + 제목 + (필지·시간대) + 바뀐 이유
export function taskRow(t, { reason = true } = {}) {
  return `<li class="task ${t.done ? 'done' : ''} k-${t.kind}">
    <button class="check" data-act="toggle-task" data-id="${esc(t.id)}" aria-label="${t.done ? '안 한 걸로' : '했어요'}" aria-pressed="${!!t.done}">${t.done ? '✔' : ''}</button>
    <i class="kico">${kindIcon(t.kind)}</i>
    <div class="tbody"><b>${esc(t.title)}</b>
      <span class="tmeta">${esc([fieldName(t.fieldId), t.cropName && t.cropName !== fieldName(t.fieldId) ? t.cropName : '', blockName(t.block)].filter(Boolean).join(' · '))}</span>
      ${reason && t.moved ? `<span class="why ${t.moved.dir}">${esc(t.moved.msg)}</span>` : ''}
      ${t.doneBy === 'log' ? '<span class="why skip">📒 일기 보고 완료로 표시했어요</span>' : ''}
      ${t.kind === 'rental' && !t.done ? `<button class="btn sm" data-act="rental" style="margin-top:6px">농기구 대여소 찾기</button>` : ''}
    </div></li>`;
}

// 작물 성장 링 (벼가 자라서 고개 숙이는 그림 + 작물 배지)
export function ring(c, cls = '') {
  const p = predictHarvest(c, state.wx[c.fieldId]?.daily);
  return { p, html: `<div class="ring ${cls}" style="--p:${p.progress}"><span>${growth(p.stage.level)}</span><em>${CROPS[c.type].icon}</em></div>` };
}

// 큰 버튼 고르기 (칩)
export const chip = (label, attrs, on) => `<button type="button" class="chip" ${attrs} aria-pressed="${!!on}">${label}</button>`;
export const kindName = (k) => KINDS[k]?.name || '';
