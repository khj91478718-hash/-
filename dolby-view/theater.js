// 상영관 3D 장면
import * as THREE from './vendor/three.module.min.js';
import { ROWS, COLS, EYE, seatPos, seatId } from './geometry.js';

const RATIOS = { 1.85: 1.85, 2.39: 2.39 };

// 스크린에 띄울 예시 장면: 저녁 바다 + 자막
function paintFrame(ratio, subtitle) {
  const W = 2048, H = Math.round(W / ratio);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, '#12384f'); sky.addColorStop(0.6, '#d9826b'); sky.addColorStop(1, '#ffd9a0');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fff3d2';
  g.beginPath(); g.arc(W * 0.62, H * 0.5, H * 0.085, 0, 7); g.fill();
  const ridge = (y, amp, color, seed) => {
    g.fillStyle = color; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      g.lineTo(x, H * (y + amp * (Math.sin(x / 210 + seed) + 0.5 * Math.sin(x / 83 + seed * 2))));
    }
    g.lineTo(W, H); g.fill();
  };
  ridge(0.53, 0.035, '#a8606a', 1); ridge(0.58, 0.025, '#5f4560', 4);
  const sea = g.createLinearGradient(0, H * 0.62, 0, H);
  sea.addColorStop(0, '#c98672'); sea.addColorStop(0.35, '#3d5568'); sea.addColorStop(1, '#0d2333');
  g.fillStyle = sea; g.fillRect(0, H * 0.62, W, H);
  g.fillStyle = '#ffe2ad';
  for (let i = 0; i < 26; i++) {
    const w = 150 - i * 3 + 50 * Math.sin(i * 2.3);
    g.globalAlpha = 0.75 - i * 0.025;
    g.fillRect(W * 0.62 - w / 2 + 14 * Math.sin(i * 1.7), H * (0.63 + i * 0.012), w, 4);
  }
  g.globalAlpha = 1;
  // 돛단배
  const bx = W * 0.3, by = H * 0.7, s = H * 0.13;
  g.fillStyle = '#1a1c26';
  g.beginPath(); g.moveTo(bx - s * 0.5, by); g.quadraticCurveTo(bx, by + s * 0.3, bx + s * 0.55, by); g.fill();
  g.beginPath(); g.moveTo(bx, by - s * 0.06); g.lineTo(bx, by - s * 1.2);
  g.quadraticCurveTo(bx + s * 0.55, by - s * 0.5, bx + s * 0.45, by - s * 0.06); g.fill();
  if (subtitle) {
    g.font = `600 ${Math.round(W * 0.027)}px "IBM Plex Sans KR", "Noto Sans KR", sans-serif`;
    g.textAlign = 'center'; g.lineJoin = 'round';
    g.lineWidth = 8; g.strokeStyle = '#000'; g.fillStyle = '#fff';
    g.strokeText('이 자리에서 자막이 잘 보이나요?', W / 2, H * 0.93);
    g.fillText('이 자리에서 자막이 잘 보이나요?', W / 2, H * 0.93);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function curved(w, h, sag, fullW) {
  const geo = new THREE.PlaneGeometry(w, h, 48, 1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, sag * ((2 * p.getX(i)) / fullW) ** 2);
  geo.computeVertexNormals();
  return geo;
}

export class Theater {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#050506');
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.15, 80);
    this.cam.rotation.order = 'YXZ';
    this.room = new THREE.Group();
    this.hemi = new THREE.HemisphereLight('#cfe0ee', '#3a3432', 1);
    this.glow = new THREE.DirectionalLight('#ffd8b8', 1);
    this.scene.add(this.room, this.hemi, this.glow);
  }

  // o: { dims, missing:Set, ratio, subtitle, heads, lights }
  build(o) {
    this.dims = o.dims;
    this.room.traverse((m) => {
      m.geometry?.dispose();
      if (m.material) { m.material.map?.dispose(); m.material.dispose(); }
      if (m.isInstancedMesh) m.dispose();
    });
    this.room.clear();
    const d = o.dims, cy = d.base + d.h / 2;
    const last = seatPos(d, ROWS.length - 1, 1);
    const half = Math.max(d.w / 2, -last.x) + 0.8;
    const depth = last.z + 1.6;
    const ceil = Math.max(d.base + d.h + 1, last.floor + 3);
    const lam = (color) => new THREE.MeshLambertMaterial({ color });
    const box = (w, h, dp, x, y, z, mat) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), mat);
      m.position.set(x, y, z); this.room.add(m);
    };
    this.hemi.intensity = o.lights ? 2.4 : 0.5;
    this.glow.intensity = o.lights ? 0.4 : 0.9;
    this.glow.position.set(0, 0.35, -1);

    const wall = lam('#24252b'), floor = lam('#1b1b20');
    box(half * 2, 0.1, depth + 1, 0, -0.05, depth / 2 - 0.5, floor);
    box(half * 2, 0.1, depth + 1, 0, ceil, depth / 2 - 0.5, lam('#131317'));
    box(half * 2, ceil, 0.1, 0, ceil / 2, -0.6, lam('#101013'));
    box(half * 2, ceil, 0.1, 0, ceil / 2, depth, wall);
    for (const s of [-1, 1]) {
      box(0.1, ceil, depth + 1, s * half, ceil / 2, depth / 2 - 0.5, wall);
      for (let z = 3; z < depth - 1; z += 3.2) {   // 벽 패널과 스피커
        box(0.12, ceil * 0.62, 2.7, s * (half - 0.1), ceil * 0.55, z, lam('#30313a'));
        box(0.35, 0.6, 0.5, s * (half - 0.3), ceil * 0.72, z, lam('#0c0c0e'));
      }
    }

    // 스크린: 바탕 전체 + 영화 화면비만큼의 영상
    const base = new THREE.Mesh(curved(d.w, d.h, d.sag, d.w), new THREE.MeshBasicMaterial({ color: '#08080a' }));
    base.position.set(0, cy, 0);
    const ratio = RATIOS[o.ratio] || 1.85;
    const iw = Math.min(d.w, d.h * ratio);
    const img = new THREE.Mesh(curved(iw, iw / ratio, d.sag, d.w),
      new THREE.MeshBasicMaterial({ map: paintFrame(ratio, o.subtitle), toneMapped: false }));
    img.position.set(0, cy, 0.02);
    this.room.add(base, img);

    // 계단식 객석 바닥
    ROWS.forEach((_, r) => {
      if (!r) return;
      const h = r * d.rise, z = d.first + r * d.pitch;
      box(half * 2, h, d.pitch, 0, h / 2, z - d.pitch * 0.1, floor);
    });

    // 좌석과 앞사람
    const seats = [];
    ROWS.forEach((_, r) => { for (let c = 1; c <= COLS; c++) if (!o.missing.has(seatId(r, c))) seats.push(seatPos(d, r, c)); });
    const put = (geo, mat, place) => {
      const im = new THREE.InstancedMesh(geo, mat, seats.length);
      const m = new THREE.Matrix4();
      seats.forEach((p, i) => { const [x, y, z] = place(p); im.setMatrixAt(i, m.makeTranslation(x, y, z)); });
      im.frustumCulled = false;
      this.room.add(im);
    };
    const leather = lam('#4a4a54');
    put(new THREE.BoxGeometry(d.seat * 0.86, 0.72, 0.14), leather, (p) => [p.x, p.floor + 0.68, p.z + 0.24]);
    put(new THREE.BoxGeometry(d.seat * 0.86, 0.16, 0.5), leather.clone(), (p) => [p.x, p.floor + 0.42, p.z - 0.06]);
    if (o.heads) {
      const head = new THREE.SphereGeometry(0.105, 16, 12); head.scale(0.85, 1.15, 1);
      put(head, lam('#2c2624'), (p) => [p.x, p.floor + EYE, p.z]);
      const body = new THREE.SphereGeometry(0.22, 16, 12); body.scale(1, 1.1, 0.55);
      put(body, lam('#26272e'), (p) => [p.x, p.floor + 0.82, p.z + 0.08]);
    }
  }

  // views: [{r,c}] 한 개 또는 두 개(위아래 비교). look: {yaw,pitch} 드래그한 만큼
  render(views, look, hfov) {
    const el = this.r.domElement, w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.r.setSize(w, h, false);
    this.r.setScissorTest(true);
    const gap = views.length > 1 ? 3 : 0, vh = (h - gap) / views.length;
    views.forEach((s, i) => {
      const y = h - vh * (i + 1) - gap * i;
      this.r.setViewport(0, y, w, vh); this.r.setScissor(0, y, w, vh);
      const p = seatPos(this.dims, s.r, s.c);
      const cy = this.dims.base + this.dims.h / 2;
      this.cam.aspect = w / vh;
      this.cam.fov = (2 * Math.atan(Math.tan((hfov * Math.PI) / 360) / this.cam.aspect) * 180) / Math.PI;
      this.cam.updateProjectionMatrix();
      this.cam.position.set(p.x, p.y, p.z);
      this.cam.rotation.set(
        Math.atan2(cy - p.y, Math.hypot(p.x, p.z)) + look.pitch,
        Math.atan2(p.x, p.z) + look.yaw, 0);
      this.r.render(this.scene, this.cam);
    });
  }
}
