// ⑤ AI 쇼핑 상담 (규칙 기반 예시 AI — API 키 없이 동작)
//   질문 속 단어·숫자를 읽고, 내 체형·취향·방 크기로 상품을 골라 답해요.
//   나중에 실제 AI(Claude API 등)로 바꾸려면 reply() 함수만 교체하면 돼요.
import { PRODUCTS, MALLS, CATS, isFurn, byId } from './data.js';
import { S } from './store.js';
import { ergoFor, VERDICT } from './ergo.js';
import { sizeFor, roomFit, rank, bodyDims, topStyles, pyeongToCm, PREF_NAME, RISK, ROOM_STATUS } from './fit.js';

const won = (n) => n.toLocaleString('ko-KR') + '원';
const price = (p) => p.sale || p.price;

const WORDS = {
  cat: {
    top: ['티셔츠', '티', '반팔', '셔츠', '후드', '니트', '스웨터', '상의', '맨투맨'],
    outer: ['아우터', '자켓', '재킷', '코트', '블루종', '점퍼'],
    bottom: ['바지', '팬츠', '슬랙스', '청바지', '데님', '치노', '하의'],
    sofa: ['소파', '쇼파'],
    bed: ['침대', '매트리스'],
    desk: ['책상', '테이블', '식탁', '데스크'],
    chair: ['의자', '체어'],
    storage: ['수납', '선반', '서랍', '서랍장', '책장', '정리'],
  },
  // 상황 → 어울리는 스타일
  scene: {
    '출근': ['classic', 'minimal', 'modern'], '회사': ['classic', 'minimal', 'modern'], '면접': ['classic', 'modern'],
    '데이트': ['classic', 'casual', 'natural'], '소개팅': ['classic', 'natural'],
    '주말': ['casual', 'street'], '여행': ['casual', 'natural'], '캠퍼스': ['casual', 'street'], '학교': ['casual', 'street'],
    '원룸': ['minimal', 'modern'], '신혼': ['natural', 'classic'], '자취': ['minimal', 'casual'],
  },
};

function detectCats(q) {
  const out = [];
  for (const [c, ws] of Object.entries(WORDS.cat)) if (ws.some((w) => q.includes(w))) out.push(c);
  return out;
}

function detectBudget(q) {
  const m = q.match(/(\d+(?:\.\d+)?)\s*만\s*원?\s*(이하|아래|미만|까지|안쪽)?/);
  if (m) return Math.round(parseFloat(m[1]) * 10000);
  const m2 = q.match(/(\d{4,})\s*원\s*(이하|아래|미만|까지)/);
  return m2 ? +m2[1] : null;
}

// "가로 300 세로 350", "300x350", "5평" → 방 크기
function detectRoom(q) {
  let m = q.match(/(\d{2,4})\s*[x×*]\s*(\d{2,4})/);
  if (m) return { w: +m[1], d: +m[2] };
  m = q.match(/가로\s*(\d{2,4}).*?세로\s*(\d{2,4})/);
  if (m) return { w: +m[1], d: +m[2] };
  m = q.match(/(\d+(?:\.\d+)?)\s*평/);
  if (m) { const s = pyeongToCm(parseFloat(m[1])); return { w: s, d: s, pyeong: m[1] }; }
  return null;
}

function findProduct(q, ctx) {
  // 상품 이름의 단어가 질문에 몇 개 들어 있는지로 찾아요 (예: "오버핏 후드" → 오버핏 후드)
  let best = null;
  for (const p of PRODUCTS) {
    if (q.includes(p.name)) return p;
    const n = p.name.split(' ').filter((w) => w.length >= 2 && q.includes(w)).length;
    if (n >= 2 && (!best || n > best.n)) best = { p, n };
  }
  if (best) return best.p;
  if (/(이거|이 상품|이 옷|이 가구|방금|저거)/.test(q) && ctx) return byId(ctx);
  return null;
}

export function reply(qRaw, ctx) {
  const q = qRaw.replace(/\s+/g, ' ').trim();
  const cats = detectCats(q);
  const budget = detectBudget(q);
  const roomQ = detectRoom(q);
  const p = findProduct(q, ctx);
  const scene = Object.keys(WORDS.scene).find((k) => q.includes(k));

  if (/^(안녕|하이|hi|hello|반가)/i.test(q)) {
    return { text: `안녕하세요! 저는 나에게 맞는 것만 골라주는 쇼핑 AI예요.\n체형·취향·방 크기를 알고 있어서 사이즈, 코디, 가구 크기까지 같이 고민해 드려요.`, chips: CHIPS };
  }

  // 0) 인체공학 질문
  if (/(인체공학|편할까|편해|편한|앉으면|앉았을|누우면|허리|자세|높이)/.test(q)) {
    const target = p && isFurn(p) ? p : null;
    if (!S.body) return { text: '키를 알려주시면 앉았을 때 발이 닿는지, 등이 기대지는지까지 분석해 드려요.', action: { label: '체형 입력하기', href: '#/my/body' } };
    if (target) return aboutErgo(target);
    let list = PRODUCTS.filter((x) => x.ergo && (!cats.length || cats.includes(x.cat)));
    list = list.map((x) => ({ x, g: ergoFor(x) })).sort((a, b) => b.g.score - a.g.score);
    return { text: `키 ${S.body.height}cm 체형 기준 인체공학 점수가 높은 순서예요.\n${list.slice(0, 4).map(({ x, g }) => `· ${x.name} — ${g.score}점`).join('\n')}`, cards: list.slice(0, 6).map(({ x }) => x.id) };
  }

  // 1) 특정 상품 사이즈/공간 질문
  if (p && (/(사이즈|맞을|맞아|클까|작을|들어가|놓을|크기|어때)/.test(q) || /(이거|이 상품)/.test(q))) {
    return aboutProduct(p);
  }

  // 2) 비교
  if (/비교/.test(q)) {
    const ids = S.compare.length >= 2 ? S.compare : S.likes.slice(0, 3);
    if (ids.length < 2) return { text: '비교하려면 상품 상세에서 "비교함 담기"를 2개 이상 눌러 주세요. 무신사·이케아 상품을 나란히 놓고 가격·사이즈·반품 위험을 비교해 드려요.', chips: ['소파 추천해줘', '데일리 티셔츠 추천'] };
    const list = ids.map(byId);
    const best = rank(list)[0];
    const cheap = [...list].sort((a, b) => price(a) - price(b))[0];
    return {
      text: `${list.length}개를 비교했어요.\n· 가장 잘 맞는 건 "${best.name}" (${MALLS[best.mall].name})\n· 가장 저렴한 건 "${cheap.name}" ${won(price(cheap))}\n비교표에서 자세히 볼 수 있어요.`,
      cards: ids, action: { label: '비교표 보기', href: '#/compare' },
    };
  }

  // 3) 반품 걱정
  if (/(반품|교환|환불)/.test(q)) {
    return { text: `반품의 대부분은 "사이즈가 안 맞아서"예요. 그래서 상품마다 내 체형 기준 추천 사이즈와 확신도를 보여드리고, 확신도가 낮으면 "반품 위험 높음"으로 알려드려요.\n가구는 방 크기와 통로(70cm)까지 계산해서 "안 들어가요"를 미리 막아요.\n실제 반품·교환 규정은 각 쇼핑몰(무신사·이케아) 정책을 따라요.`, chips: ['내 사이즈 알려줘', '내 방에 맞는 가구'] };
  }

  // 4) 내 사이즈 일반 질문
  if (/(내 사이즈|사이즈 알려|무슨 사이즈|몇 사이즈|체형)/.test(q) && !cats.length) {
    if (!S.body) return { text: '아직 체형 정보가 없어요. 마이 탭에서 키·몸무게를 입력하면 상품마다 맞는 사이즈를 알려드려요.', action: { label: '체형 입력하기', href: '#/my/body' } };
    const d = bodyDims();
    const tops = rank(PRODUCTS.filter((x) => x.cat === 'top')).slice(0, 3);
    const s = sizeFor(tops[0]);
    return { text: `키 ${S.body.height}cm · ${S.body.weight}kg 기준으로 가슴둘레 약 ${d.chest}cm, 허리 약 ${d.waist}cm로 계산했어요.\n"${PREF_NAME[S.body.pref]}" 입는 걸 좋아하셔서 레귤러핏 상의는 보통 ${s.size} 근처예요. 단, 오버핏·슬림핏 제품은 달라지니 상품마다 추천 사이즈를 확인해 주세요.`, cards: tops.map((x) => x.id) };
  }

  // 5) 가구 / 방
  const furnCats = cats.filter((c) => CATS[c].kind === 'furn');
  if (furnCats.length || roomQ || /(가구|방에|내 방|인테리어)/.test(q)) {
    const room = roomQ || S.room;
    let list = PRODUCTS.filter((x) => isFurn(x) && (!furnCats.length || furnCats.includes(x.cat)));
    if (budget) list = list.filter((x) => price(x) <= budget);
    if (!room) {
      return { text: '방 크기를 알려주시면 들어가는 가구만 골라 드릴게요. 예: "가로 300 세로 350 방에 소파" 또는 "5평 원룸 책상"', cards: rank(list).slice(0, 4).map((x) => x.id), action: { label: '내 방 크기 입력', href: '#/my/room' } };
    }
    const fits = list.map((x) => ({ x, r: roomFit(x, room) }));
    const ok = fits.filter((f) => f.r.status !== 'no').sort((a, b) => (a.r.status === 'ok' ? -1 : 1) - (b.r.status === 'ok' ? -1 : 1));
    const no = fits.filter((f) => f.r.status === 'no');
    const roomTxt = room.pyeong ? `${room.pyeong}평(약 ${room.w}×${room.d}cm)` : `${room.w}×${room.d}cm`;
    let text = `${roomTxt} 공간 기준으로 골랐어요.`;
    if (ok.length) text += `\n${ok.slice(0, 4).map((f) => `· ${f.x.name} (${f.x.dims.w}×${f.x.dims.d}) → ${ROOM_STATUS[f.r.status].name}`).join('\n')}`;
    if (no.length) text += `\n안 들어가는 ${no.length}개(${no.map((f) => f.x.name.split(' ').slice(-2).join(' ')).join(', ')})는 뺐어요.`;
    if (!ok.length) text = `${roomTxt}에는 조건에 맞는 가구가 들어가지 않아요. 더 작은 사이즈를 찾아볼까요?`;
    return { text, cards: ok.slice(0, 6).map((f) => f.x.id), chips: roomQ && !S.room ? ['이 크기를 내 방으로 저장'] : null, saveRoom: roomQ };
  }

  // 6) 옷 추천 (카테고리·상황·예산)
  const clothCats = cats.filter((c) => CATS[c].kind === 'cloth');
  if (clothCats.length || scene || budget || /(추천|코디|옷|입을|룩)/.test(q)) {
    let list = PRODUCTS.filter((x) => !isFurn(x) && (!clothCats.length || clothCats.includes(x.cat)));
    const st = scene ? WORDS.scene[scene] : null;
    if (st) list = list.filter((x) => x.styles.some((s) => st.includes(s)));
    if (budget) list = list.filter((x) => price(x) <= budget);
    list = rank(list);
    // 상황에 어울리는 스타일이 많이 겹칠수록 앞으로
    if (st) list = list.map((x, i) => ({ x, k: i - x.styles.filter((s) => st.includes(s)).length * 3 })).sort((a, b) => a.k - b.k).map((o) => o.x);
    list = list.slice(0, 6);
    if (!list.length) return { text: '조건에 맞는 상품이 없어요. 예산을 조금 올리거나 다른 종류로 찾아볼까요?', chips: CHIPS };
    const taste = topStyles();
    const parts = [];
    if (scene) parts.push(`"${scene}" 상황`);
    if (budget) parts.push(`${won(budget)} 이하`);
    if (taste.length) parts.push(`${taste.join('·')} 취향`);
    const first = list[0];
    const f = sizeFor(first);
    let text = `${parts.length ? parts.join(', ') + '에 맞춰 ' : ''}골랐어요.\n1순위는 "${first.name}" ${won(price(first))}`;
    if (f) text += ` — ${f.size} 사이즈 추천, ${RISK[f.risk].name}.`;
    if (scene && /(출근|회사|면접)/.test(scene)) text += '\n셔츠나 니트에 테이퍼드 슬랙스를 매치하면 단정해 보여요.';
    if (scene && /(주말|캠퍼스|학교)/.test(scene)) text += '\n오버핏 상의에 스트레이트 데님이면 편하고 무난해요.';
    return { text, cards: list.map((x) => x.id) };
  }

  return { text: '이렇게 물어보세요!\n· "출근룩 5만원 이하로 추천해줘"\n· "오버핏 후드 무슨 사이즈?"\n· "가로 300 세로 350 방에 소파 들어가?"\n· "좋아요한 거 비교해줘"', chips: CHIPS };
}

function aboutErgo(p) {
  const g = ergoFor(p);
  if (!g) return aboutProduct(p);
  return { text: `"${p.name}" 인체공학 점수 ${g.score}점\n${g.items.map((it) => `· ${it.label}: ${VERDICT[it.v].name} — ${it.tip}`).join('\n')}`, cards: [p.id] };
}

function aboutProduct(p) {
  if (isFurn(p)) {
    if (!S.room) return { text: `"${p.name}" 크기는 가로 ${p.dims.w} × 깊이 ${p.dims.d} × 높이 ${p.dims.h}cm예요. 방 크기를 입력하면 들어가는지 계산해 드려요.`, cards: [p.id], action: { label: '내 방 크기 입력', href: '#/my/room' } };
    const r = roomFit(p);
    return { text: `"${p.name}" (${p.dims.w}×${p.dims.d}cm)\n${S.room.name || '내 방'}(${S.room.w}×${S.room.d})에 → ${ROOM_STATUS[r.status].name}\n${r.text}${r.rot ? '\n90° 돌려서 놓으면 더 잘 맞아요.' : ''}`, cards: [p.id] };
  }
  if (!S.body) return { text: '체형 정보가 있으면 이 상품의 맞는 사이즈를 바로 알려드려요.', action: { label: '체형 입력하기', href: '#/my/body' } };
  const f = sizeFor(p);
  return { text: `"${p.name}" 추천 사이즈는 ${f.size}예요 (확신도 ${f.conf}%, ${RISK[f.risk].name}).\n${f.lines.slice(1).join('\n')}`, cards: [p.id] };
}

export const CHIPS = ['출근룩 추천해줘', '내 사이즈 알려줘', '내 방에 맞는 소파', '나한테 편한 의자', '5만원 이하 바지', '좋아요한 거 비교해줘'];
