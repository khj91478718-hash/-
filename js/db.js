// 저장소: 모든 데이터는 "내 폰"에만 저장돼요. (서버 없음)
// - 설정(평수, 지역 등): localStorage (작고 간단한 값)
// - 작물·일기·게시글(사진 포함): IndexedDB (사진처럼 큰 데이터도 OK)

const DB_NAME = 'farm-ai';
// crops 작물 / diary 기록 / posts 크루 소식 / fields 농지(필지) / contacts 연락처 / tasks 내가 넣은 일정
const STORES = ['crops', 'diary', 'posts', 'fields', 'contacts', 'tasks'];
let dbPromise;

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 2); // 저장 칸이 늘면 숫자를 올려요
    req.onupgradeneeded = () => {
      for (const s of STORES) {
        if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const db = {
  all: (store) => run(store, 'readonly', (s) => s.getAll()),
  put: (store, item) => run(store, 'readwrite', (s) => s.put(item)),
  del: (store, id) => run(store, 'readwrite', (s) => s.delete(id)),
};

export const settings = {
  get(key, fallback) {
    try {
      const v = localStorage.getItem('farm.' + key);
      return v == null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem('farm.' + key, JSON.stringify(value)); } catch {}
  },
};

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// 사진을 줄여서 저장 (폰 사진은 너무 커서 그대로 저장하면 금방 꽉 차요)
export function shrinkPhoto(file, max = 900) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
