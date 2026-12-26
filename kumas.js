// Kumaşlar: 10 türün gerçek ölçekli dokusu, 60 örnek kumaş ve fotoğraftan kumaş.
import * as THREE from 'three';

// kabart: ipliğin kabarıklığı (mm). boy: desenin tekrar ettiği gerçek uzunluk (m). purz: pürüzlülük. parlak: kadife tipi yumuşak parlama.
export const TURLER = {
  keten: { ad: 'Keten', boy: 0.12, purz: 0.95, kabart: 0.22 },
  kadife: { ad: 'Kadife', boy: 0.4, purz: 0.7, parlak: 1, kabart: 0.05 },
  bukle: { ad: 'Bukle', boy: 0.13, purz: 1, kabart: 1.1 },
  sonil: { ad: 'Şönil', boy: 0.1, purz: 0.85, parlak: 0.4, kabart: 0.5 },
  nubuk: { ad: 'Nubuk', boy: 0.5, purz: 0.95, parlak: 0.25, kabart: 0.05 },
  deri: { ad: 'Deri', boy: 0.12, purz: 0.42, kabart: 0.16 },
  dokuma: { ad: 'Panama dokuma', boy: 0.12, purz: 0.95, kabart: 0.55 },
  baliksirti: { ad: 'Balıksırtı', boy: 0.12, purz: 0.95, kabart: 0.3, cift: true },
  ekose: { ad: 'Ekose', boy: 0.24, purz: 0.95, kabart: 0.22, cift: true },
  fitilli: { ad: 'Fitilli kadife', boy: 0.1, purz: 0.8, parlak: 0.7, kabart: 1.1 },
};

const RENKLER = {
  keten: ['Kum #cdbfa6', 'Kırık beyaz #e6e0d3', 'Taş grisi #9d9a93', 'Haki #7d7a5c', 'Kiremit #a8573f', 'İndigo #3e4a66'],
  kadife: ['Zümrüt #1f5a48', 'Lacivert #232f55', 'Bordo #6b1f2e', 'Hardal #b98a2c', 'Gül kurusu #b27d7c', 'Antrasit #3b3c40'],
  bukle: ['Krem #e7dfd0', 'Bej #c9b8a0', 'Gri #a3a19e', 'Karamel #a87547', 'Antrasit #48474a', 'Pudra #d3b1a6'],
  sonil: ['Vizon #9c8674', 'Bej #cbb99d', 'Petrol #24555f', 'Gümüş #b3b4b6', 'Mürdüm #58324a', 'Çağla #8e9c74'],
  nubuk: ['Taba #9a6238', 'Vizon #89786b', 'Füme #55565a', 'Kum #c7ae8b', 'Kahve #523a2c', 'Mavi gri #6c7f8e'],
  deri: ['Konyak #8b4b26', 'Siyah #222021', 'Krem #dccfb6', 'Koyu kahve #42291f', 'Bordo #59191f', 'Taş #a39c90'],
  dokuma: ['Doğal #d2c4a9', 'Açık gri #bcbbb7', 'Koyu gri #65666a', 'Mavi #54708f', 'Zeytin #6b6c45', 'Tarçın #a2653f'],
  baliksirti: ['Gri #8f8f8e #d2d0ca', 'Kahve #6f5440 #b89f82', 'Lacivert #2f3a57 #8f98ab', 'Bej #b5a184 #ded3bd', 'Siyah beyaz #2a2a2b #d9d6cf', 'Yeşil #4a5e4c #a4ae95'],
  ekose: ['Krem kahve #d9ccb3 #7a5638', 'Gri siyah #b9b8b5 #3a3a3d', 'Bordo #7c2b33 #d8c6a8', 'Lacivert #33415f #c7c3b6', 'Yeşil #44604d #d1c79f', 'Hardal #c49a45 #5a4632'],
  fitilli: ['Hardal #ba8c34', 'Bej #cdb999', 'Pas #9b4c2b', 'Zeytin #626240', 'Lacivert #2d3a57', 'Pudra #cda597'],
};

/** 60 örnek kumaş (10 tür × 6 renk). */
export const ORNEK_KUMASLAR = Object.entries(RENKLER).flatMap(([tur, l]) => l.map((s, i) => {
  const [ad, renk, renk2] = s.split(/ (?=#)/);
  return { id: `ornek-${tur}-${i + 1}`, ad, tur, renk, renk2: renk2 || '', kod: '', ornek: true };
}));

/** İlk koltuğun fotoğrafından alınan kumaş. */
export const ILK_KUMAS = {
  id: 'ilk-kumas', ad: 'Bej (fotoğraftaki)', tur: 'bukle', renk: '#bcb09f', kod: '', foto: './foto/kumas-1.jpg', enCm: 17,
};

const rgb = (h) => { const n = parseInt(/^#[0-9a-f]{6}$/i.test(h || '') ? h.slice(1) : '999999', 16); return [n >> 16, (n >> 8) & 255, n & 255]; };

// Tekrarlayan (dikişsiz) sabit rastgele değerler
const R = new Float32Array(65536);
{ let s = 1234567; for (let i = 0; i < R.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; R[i] = (s >> 8) / 0x7fffff; } }
export const rnd = (x, y, k = 0) => R[((x * 131 + y * 7919 + k * 3571) & 65535)];
const mod = (a, n) => ((a % n) + n) % n;
const yum = (t) => t * t * (3 - 2 * t);
export function gurultu(u, v, n, k = 0) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = yum(x - i), b = yum(y - j);
  const i0 = mod(i, n), i1 = mod(i + 1, n), j0 = mod(j, n), j1 = mod(j + 1, n);
  return (rnd(i0, j0, k) * (1 - a) + rnd(i1, j0, k) * a) * (1 - b) + (rnd(i0, j1, k) * (1 - a) + rnd(i1, j1, k) * a) * b;
}
// Hücre deseni: en yakın iki noktaya uzaklık
function hucre(u, v, n, k = 0) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y);
  let a = 9, b = 9, c = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
    const X = mod(i + p, n), Y = mod(j + q, n);
    const d = Math.hypot(i + p + 0.1 + 0.8 * rnd(X, Y, k) - x, j + q + 0.1 + 0.8 * rnd(X, Y, k + 5) - y);
    if (d < a) { b = a; a = d; c = rnd(X, Y, k + 9); } else if (d < b) b = d;
  }
  return [a, b, c];
}
const S = (x) => Math.abs(Math.sin(Math.PI * x));

// Her desen [yükseklik 0..1, parlaklık çarpanı, ikinci renk oranı] döner. u,v: 0..1 bir tekrar.
function atki(u, v, N, kal = 0) {
  const x = u * N, y = v * N, i = mod(Math.floor(x), N), j = mod(Math.floor(y), N), ust = (i + j) % 2;
  const h = ust ? S(x) * (0.55 + 0.45 * S(y)) : S(y) * (0.55 + 0.45 * S(x));
  const ip = ust ? rnd(i, 3, 1) * 0.6 + 0.4 * gurultu(u, v, N, 2) : rnd(7, j, 2) * 0.6 + 0.4 * gurultu(u, v, N, 3);
  return [h * (1 - kal) + kal * ip, 0.72 + 0.26 * h + 0.2 * (ip - 0.4)];
}
const DESEN = {
  keten: (u, v) => atki(u, v, 66, 0.3),
  dokuma: (u, v) => atki(u, v, 30, 0.12),
  kadife: (u, v) => { const g = gurultu(u, v, 220), b = gurultu(u, v, 7, 4); return [g, 0.93 + 0.07 * g + 0.09 * (b - 0.5)]; },
  nubuk: (u, v) => { const g = gurultu(u, v, 180), b = gurultu(u, v, 9, 4) * 0.6 + gurultu(u, v, 23, 6) * 0.4; return [g, 0.94 + 0.08 * (g - 0.5) + 0.2 * (b - 0.5)]; },
  bukle: (u, v) => {
    const a = hucre(u + 0.012 * Math.sin(v * 50.27), v, 30), h = Math.sqrt(Math.max(0, 1 - a[0] * 1.15)), g = gurultu(u, v, 110);
    return [h * 0.85 + g * 0.15, 0.62 + 0.4 * h + 0.12 * (a[2] - 0.5) + 0.08 * g];
  },
  sonil: (u, v) => {
    const N = 26, y = v * N + 0.25 * (gurultu(u, v, 20) - 0.5), j = mod(Math.floor(y), N), h = S(y), g = gurultu(u, v, 128);
    return [h * 0.75 + g * 0.25, 0.7 + 0.24 * h + 0.16 * g + 0.12 * (rnd(j, 2) - 0.5)];
  },
  deri: (u, v) => { const [a, b] = hucre(u, v, 42), k = Math.min(1, (b - a) * 3.2), g = gurultu(u, v, 11, 3); return [k, 0.84 + 0.14 * k + 0.1 * (g - 0.5)]; },
  baliksirti: (u, v) => {
    const N = 6, x = u * N, i = Math.floor(x), f = x - i, t = v * 24 + (i % 2 ? f : 1 - f) * 4, h = S(t * 1), p = mod(t, 1);
    return [h, 0.88 + 0.12 * h + 0.08 * (gurultu(u, v, 128) - 0.5), p < 0.5 ? 1 : 0];
  },
  ekose: (u, v) => {
    const [h, p] = atki(u, v, 100, 0.2), b = (t) => (t > 0.12 && t < 0.4 ? 0.5 : t > 0.62 && t < 0.67 ? 0.42 : t > 0.73 && t < 0.78 ? 0.42 : 0);
    return [h, p + 0.08, b(u) + b(v)];
  },
  fitilli: (u, v) => { const N = 22, h = S(u * N) ** 0.7, g = gurultu(u, v, 128); return [h, 0.5 + 0.46 * h + 0.1 * g]; },
};

/** Kumaş dokusunu çizer. kesit: desenin ne kadarı görünsün (küçük örnekler için < 1). */
export function dokuCiz(kumas, boyut, kesit = 1, kabart = false) {
  const f = DESEN[kumas.tur] || DESEN.keten, a = rgb(kumas.renk), b = rgb(kumas.renk2 || kumas.renk);
  const c = document.createElement('canvas'); c.width = c.height = boyut;
  const x = c.getContext('2d'), d = x.createImageData(boyut, boyut), p = d.data;
  let c2, d2, p2;
  if (kabart) { c2 = document.createElement('canvas'); c2.width = c2.height = boyut; d2 = c2.getContext('2d').createImageData(boyut, boyut); p2 = d2.data; }
  for (let j = 0, o = 0; j < boyut; j++) for (let i = 0; i < boyut; i++, o += 4) {
    const [h, s, m = 0] = f(i / boyut * kesit, j / boyut * kesit), t = Math.min(1, m);
    for (let n = 0; n < 3; n++) p[o + n] = (a[n] * (1 - t) + b[n] * t) * s;
    p[o + 3] = 255;
    if (kabart) { p2[o] = p2[o + 1] = p2[o + 2] = h * 255; p2[o + 3] = 255; }
  }
  x.putImageData(d, 0, 0);
  if (kabart) c2.getContext('2d').putImageData(d2, 0, 0);
  return { renk: c, kabart: c2 };
}

const tuvalYap = (n, m = n) => { const c = document.createElement('canvas'); c.width = n; c.height = m; return c; };
export const doku = (c, boy, srgb, boyV = boy) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / boy, 1 / boyV);
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Gri yükseklik resminden kabartma (normal) resmi. mm: en derin-en yüksek farkı, boy: resmin gerçek eni (m). */
export function normalYap(c, mm, boy) {
  const n = c.width, m = c.height, h = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, n, m).data;
  const o = tuvalYap(n, m), x = o.getContext('2d'), d = x.createImageData(n, m), k = mm / 1000 / 255 / (2 * boy / n);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const a = (h[(j * n + (i + n - 1) % n) * 4] - h[(j * n + (i + 1) % n) * 4]) * k;
    const b = (h[(((j + 1) % m) * n + i) * 4] - h[(((j + m - 1) % m) * n + i) * 4]) * k;
    const L = Math.hypot(a, b, 1), q = (j * n + i) * 4;
    d.data[q] = (a / L * 0.5 + 0.5) * 255; d.data[q + 1] = (b / L * 0.5 + 0.5) * 255; d.data[q + 2] = (1 / L * 0.5 + 0.5) * 255; d.data[q + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return o;
}

export const resimAc = (adres) => new Promise((ok, no) => {
  const r = new Image(); r.onload = () => ok(r); r.onerror = () => no(new Error('Resim açılamadı')); r.src = adres;
});

/** Fotoğraftaki ışık farkını siler: köşesi karanlık çekilen kumaş her yerde aynı parlaklıkta olur. */
function isikEsitle(c) {
  const n = c.width, k = tuvalYap(16), b = tuvalYap(n);
  for (let m = c, u = 256; u >= 16; u /= 2) { const t = u > 16 ? tuvalYap(u) : k; t.getContext('2d').drawImage(m, 0, 0, u, u); m = t; }
  const bx = b.getContext('2d', { willReadFrequently: true }); bx.imageSmoothingQuality = 'high'; bx.drawImage(k, 0, 0, n, n);
  const x = c.getContext('2d'), a = x.getImageData(0, 0, n, n), g = bx.getImageData(0, 0, n, n).data, t = [0, 0, 0];
  for (let i = 0; i < g.length; i += 4) for (let q = 0; q < 3; q++) t[q] += g[i + q];
  for (let i = 0; i < g.length; i += 4) for (let q = 0; q < 3; q++) a.data[i + q] = a.data[i + q] * (t[q] / (n * n)) / Math.max(8, g[i + q]);
  x.putImageData(a, 0, 0);
}

/**
 * Kumaş fotoğrafından ek yeri görünmeyen, iki kat geniş bir kaplama yapar.
 * Düz dokular rastgele parçalarla döşenir; çizgili ve kareli desenler bozulmasın diye aynalanır.
 */
function fotoDose(r, desenli) {
  const n = 512, N = 1024, k = Math.min(r.width, r.height), c = tuvalYap(n), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(r, (r.width - k) / 2, (r.height - k) / 2, k, k, 0, 0, n, n);
  isikEsitle(c);
  const o = tuvalYap(N), y = o.getContext('2d', { willReadFrequently: true });
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
    y.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, i ? N : 0, j ? N : 0); y.drawImage(c, 0, 0);
  }
  y.setTransform(1, 0, 0, 1, 0, 0);
  if (desenli) return o;
  // Parçaların kenarı girintili ve keskin: iplikler bulanıklaşmaz, ek yeri de seçilmez
  const R0 = 120;
  for (let i = 0; i < 190; i++) {
    const X = ((i % 13) + rnd(i, 3)) / 13 * N, Y = rnd(i, 4) * N, sx = R0 + rnd(i, 1) * (n - R0 * 2), sy = R0 + rnd(i, 2) * (n - R0 * 2);
    for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (X + a > -R0 && X + a < N + R0 && Y + b > -R0 && Y + b < N + R0) {
      y.save(); y.beginPath();
      for (let k = 0; k < 44; k++) { const r = R0 * (0.72 + 0.28 * rnd(i, k, 6)), t = k / 44 * Math.PI * 2; y.lineTo(X + a + Math.cos(t) * r, Y + b + Math.sin(t) * r); }
      y.closePath(); y.clip(); y.drawImage(c, sx - R0, sy - R0, R0 * 2, R0 * 2, X + a - R0, Y + b - R0, R0 * 2, R0 * 2); y.restore();
    }
  }
  return o;
}

function giydir(m, renk, normal, tur) {
  for (const n of ['map', 'normalMap']) m[n]?.dispose();
  m.map = renk; m.normalMap = normal || null;
  m.roughness = tur.purz;
  // Kumaş lifleri kenarda ışığı hafifçe toplar; kadifede daha belirgin, deride yok
  m.sheen = tur === TURLER.deri ? 0 : 0.12 + (tur.parlak || 0) * 0.5; m.sheenRoughness = 0.55;
  m.needsUpdate = true;
}

/** Kumaşı koltuğun malzemesine giydirir. Fotoğraflı kumaşta fotoğrafın kendisi kaplanır. */
export async function kumasGiydir(m, kumas, gecerli = () => true) {
  const tur = TURLER[kumas.tur] || TURLER.keten;
  m.sheenColor.set(kumas.renk).lerp(new THREE.Color('#ffffff'), 0.2);
  if (kumas.foto) {
    try {
      const r = await resimAc(kumas.foto);
      if (!gecerli()) return false;
      const c = fotoDose(r, ['baliksirti', 'ekose', 'fitilli'].includes(kumas.tur)), g = tuvalYap(1024), gx = g.getContext('2d', { willReadFrequently: true });
      gx.drawImage(c, 0, 0);
      const d = gx.getImageData(0, 0, 1024, 1024); // iOS'ta tuval filtresi olmadığı için gri elle yapılır
      for (let i = 0; i < d.data.length; i += 4) d.data[i] = d.data[i] * 0.3 + d.data[i + 1] * 0.6 + d.data[i + 2] * 0.1;
      gx.putImageData(d, 0, 0);
      const boy = 2 * Math.max(2, kumas.enCm || 20) / 100;
      giydir(m, doku(c, boy, true), doku(normalYap(g, tur.kabart * 1.8, boy), boy, false), tur);
      return true;
    } catch (e) { console.warn(e); if (!gecerli()) return false; }
  }
  const d = dokuCiz(kumas, 512, 1, true);
  giydir(m, doku(d.renk, tur.boy, true), doku(normalYap(d.kabart, tur.kabart, tur.boy), tur.boy, false), tur);
  return true;
}

/** İlk koltuktaki kahverengi parçalı kırlent deseni; zemini seçilen kumaşın rengidir. */
export function desenliGiydir(m, kumas, renk = '#64453a') {
  const c = document.createElement('canvas'), N = 384; c.width = c.height = N;
  const x = c.getContext('2d'), d = x.createImageData(N, N), a = rgb(renk), z = rgb(kumas.renk).map((v) => v + (235 - v) * 0.3);
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o += 4) {
    const u = i / N, v = j / N, w = 0.02 * Math.sin(v * 12.566 * 2) + 0.02 * gurultu(u, v, 8);
    const [p, q] = hucre(u + w, v + w * 0.7, 7), t = Math.min(1, Math.max(0, (q - p - 0.17) * 14)), s = 0.8 + 0.3 * gurultu(u, v, 128);
    for (let n = 0; n < 3; n++) d.data[o + n] = (a[n] * t + z[n] * (1 - t)) * s;
    d.data[o + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  const f = dokuCiz({ tur: 'dokuma', renk: '#888888' }, 256, 1, true), b = doku(normalYap(f.kabart, 0.5, 0.12), 0.12, false);
  giydir(m, doku(c, 0.42, true), b, TURLER.keten);
}

/** Fotoğrafı kumaş kaydı için küçültür, ortalama rengini bulur. */
export async function kumasFotografi(dosya) {
  const adres = URL.createObjectURL(dosya);
  try {
    const r = await resimAc(adres), c = document.createElement('canvas'), k = Math.min(r.width, r.height);
    c.width = c.height = 384;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(r, (r.width - k) / 2, (r.height - k) / 2, k, k, 0, 0, 384, 384);
    const p = x.getImageData(0, 0, 384, 384).data, t = [0, 0, 0];
    for (let i = 0; i < p.length; i += 4) for (let n = 0; n < 3; n++) t[n] += p[i + n];
    const renk = '#' + t.map((v) => Math.round(v / (p.length / 4)).toString(16).padStart(2, '0')).join('');
    return { foto: c.toDataURL('image/jpeg', 0.82), renk };
  } finally { URL.revokeObjectURL(adres); }
}
