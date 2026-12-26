// Girilen ölçülerden (cm) gerçek boyutlu (metre) 3D koltuk üretir.
// Koltuğun ortası x=0, z=0; arkası -z yönünde; zemin y=0.
import * as THREE from 'three';

export const TIPLER = { silindir: 'Silindir kollu', duz: 'Klasik düz koltuk', kose: 'Köşe takımı', sezlong: 'Uzanmalı (şezlong)' };
export const KOLLAR = { duz: 'Düz kol', yuvarlak: 'Yuvarlak kol', yok: 'Kolsuz' };
export const SIRTLAR = { minderli: 'Ayrı minderli', tek: 'Tek parça', kapitone: 'Kapitone' };
export const AYAKLAR = { top: 'Yuvarlak (top)', konik: 'Konik', blok: 'Kare blok', metal: 'İnce metal', gizli: 'Gizli (baza)' };
export const AYAK_RENK = {
  ceviz: ['Ceviz', '#5a3a26'], mese: ['Meşe', '#b98d5e'], siyah: ['Siyah', '#1d1b1c'],
  krom: ['Krom', '#c9ccd0'], altin: ['Altın', '#c39a4e'],
};

export const YENI_KOLTUK = {
  ad: '', tip: 'duz', genislik: 220, derinlik: 95, sirt: 85, oturma: 45, ayak: 12, kol: 62, kolGen: 18,
  uzun: 240, yon: 'sag', minder: 3, kolTip: 'duz', sirtTip: 'minderli', ayakTip: 'konik', ayakRenk: 'ceviz',
  kirlent: 2, biye: false, basYastik: true, rulo: true, desenli: false, tahmini: false, fotolar: [],
};

/** Mağazanın ilk koltuğu. Ölçüleri fotoğraftan tahmin edildi. */
export const ILK_KOLTUK = {
  ...YENI_KOLTUK, ad: 'Silindir kollu koltuk', tip: 'silindir', genislik: 260, derinlik: 105, sirt: 84, oturma: 43, ayak: 13,
  kol: 70, kolGen: 30, minder: 2, ayakTip: 'top', ayakRenk: 'ceviz', kirlent: 4, desenli: true, tahmini: true,
};

const kanatli = (k) => k.tip === 'kose' || k.tip === 'sezlong';

const kollu = (k) => k.tip === 'silindir' || k.kolTip !== 'yok';

/** Ölçülerdeki hataları, düzeltmenin nasıl yapılacağını söyleyen cümlelerle döner. */
export function koltukHatalari(k) {
  const h = [];
  const ara = (ad, v, a, b) => { if (!(v >= a && v <= b)) h.push(`${ad} ${a} ile ${b} cm arasında olmalı.`); };
  ara('Genişlik', k.genislik, 50, 500);
  ara('Derinlik', k.derinlik, 50, 200);
  ara('Sırt yüksekliği', k.sirt, 50, 180);
  ara('Oturma yüksekliği', k.oturma, 20, 70);
  ara('Ayak yüksekliği', k.ayak, 0, 40);
  if (kollu(k)) { ara('Kol yüksekliği', k.kol, 25, 150); ara('Kol genişliği', k.kolGen, 5, 45); }
  if (h.length) return h;
  if (k.oturma - k.ayak < 14) h.push('Oturma yüksekliği, ayak yüksekliğinden en az 14 cm fazla olmalı.');
  if (k.sirt - k.oturma < 12) h.push('Sırt yüksekliği, oturma yüksekliğinden en az 12 cm fazla olmalı.');
  if (kollu(k)) {
    if (k.tip === 'silindir' && k.kol < k.oturma + 12) h.push('Kol yüksekliği, oturma yüksekliğinden en az 12 cm fazla olmalı.');
    if (k.kol > k.sirt) h.push('Kol yüksekliği, sırt yüksekliğini geçemez.');
    if (k.kol < k.ayak + 10) h.push('Kol yüksekliği, ayak yüksekliğinden en az 10 cm fazla olmalı.');
    if (k.genislik - 2 * k.kolGen < 35) h.push('Kollar çok geniş; aralarında en az 35 cm oturma yeri kalmalı.');
  }
  if (kanatli(k)) {
    if (!(k.uzun >= k.derinlik + 40 && k.uzun <= 450)) h.push(`Uzun kenar ${k.derinlik + 40} ile 450 cm arasında olmalı.`);
    if (k.genislik < k.derinlik + 70) h.push(`Bu tipte genişlik en az ${k.derinlik + 70} cm olmalı.`);
  }
  return h;
}

const sinir = (v, a, b) => Math.min(b, Math.max(a, v));

// Bir eksendeki örnek noktaları: köşe yuvarlaması için sık, düz kısımda "adim" aralıklı.
function noktalar(uz, r, adim, oluk = []) {
  const N = 4, u = uz / 2 - r, l = [];
  for (let i = 0; i < N; i++) l.push(-u - r * Math.tan((1 - i / N) * Math.PI / 4));
  const n = Math.max(1, Math.ceil(2 * u / adim));
  for (let i = 0; i <= n; i++) l.push(-u + 2 * u * i / n);
  for (const o of oluk) for (const f of [-0.03, -0.018, -0.011, -0.006, 0, 0.006, 0.011, 0.018, 0.03]) l.push(o + f);
  l.sort((a, b) => a - b);
  for (let i = 1; i <= N; i++) l.push(u + r * Math.tan(i / N * Math.PI / 4));
  return l;
}

// Yumuşak 3B gürültü (0..1): kumaşın hafif dalgası ve kırışıkları için
const kar = (i, j, k) => { const t = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return t - Math.floor(t); };
function dalga(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k);
  const kx = (J, K) => kar(i, J, K) * (1 - a) + kar(i + 1, J, K) * a, ky = (K) => kx(j, K) * (1 - b) + kx(j + 1, K) * b;
  return ky(k) * (1 - c) + ky(k + 1) * c;
}
const sirt3 = (x, y, z) => (1 - Math.abs(2 * dalga(x, y, z) - 1)) ** 3;

/**
 * Kumaşı canlı gösteren küçük içe çökmeler (en çok ~1 cm). Yüzey hiçbir yerde dışa taşmaz,
 * bu yüzden koltuğun dış ölçüsü değişmez. kiris: kırışıkların toplandığı x konumları.
 */
function kiristir(geo, { kiris = [], guc = 1, tohum = 0 }) {
  const p = geo.attributes.position, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    let d = 0.004 * dalga(x * 3 + tohum, y * 4, z * 4) ** 1.5 + 0.0009 * sirt3(x * 4 + tohum, y * 7, z * 7);
    for (const o of kiris) {
      const u = Math.abs(x - o);
      if (u < 0.3) d += 0.0065 * Math.exp(-u / 0.075) * sirt3(x * 3 + tohum, y * 17 + o * 9, z * 17);
    }
    d *= guc;
    p.setXYZ(i, x - n.getX(i) * d, y - n.getY(i) * d, z - n.getZ(i) * d);
  }
  yumusat(geo);
}

const EKSEN = { x: 0, y: 1, z: 2 };

/**
 * Köşeleri yuvarlatılmış, istenirse bir yüzü şişkin kutu. Dış ölçüsü tam olarak w×h×d olur.
 * UV değerleri metredir; böylece kumaş deseni her parçada gerçek boyutunda görünür.
 * sis: {eksen, yon, m, cift, kapitone}; ek: {plan: üstten bakınca köşe yarıçapı, oluk: [x...] dikiş olukları}
 */
export function kutuGeo(w, h, d, r, sis, ek = {}) {
  const dis = [w, h, d], boy = [w, h, d];
  let kay = 0, se = -1;
  if (sis) {
    se = EKSEN[sis.eksen];
    boy[se] -= sis.m * (sis.cift ? 2 : 1);
    if (!sis.cift) kay = -sis.yon * sis.m / 2;
  }
  r = Math.max(0.001, Math.min(r, boy[0] / 2 - 1e-3, boy[1] / 2 - 1e-3, boy[2] / 2 - 1e-3));
  const adim = sis?.kapitone ? 0.02 : ek.kiris ? (ek.adim || 0.022) : sis || ek.plan ? 0.05 : 0.6;
  const g = boy.map((b, n) => noktalar(b, r, adim, n ? [] : ek.oluk));
  const pos = [], uv = [], idx = [], teg = [];
  const ic = boy.map((b) => b / 2 - r);
  for (const [e, a, b] of [[0, 2, 1], [1, 0, 2], [2, 0, 1]]) {
    for (const y of [-1, 1]) {
      const bas = pos.length / 3, na = g[a].length, nb = g[b].length;
      for (let j = 0; j < nb; j++) for (let i = 0; i < na; i++) {
        const p = [0, 0, 0];
        p[e] = y * boy[e] / 2; p[a] = g[a][i]; p[b] = g[b][j];
        const c = p.map((v, n) => sinir(v, -ic[n], ic[n]));
        const f = p.map((v, n) => v - c[n]);
        const L = Math.hypot(...f) || 1;
        const q = c.map((v, n) => v + f[n] / L * r);
        if (sis) {
          const yon = Math.sign(q[se]) || 1;
          if (sis.cift || yon === sis.yon) {
            let k = 1;
            for (let n = 0; n < 3; n++) if (n !== se) k *= 1 - Math.abs(sinir(2 * q[n] / boy[n], -1, 1)) ** 2.6;
            // yalnızca şişen yüze yakın noktalar hareket eder
            k *= sinir((Math.abs(q[se]) - boy[se] / 2 + r) / r, 0, 1);
            if (sis.kapitone) {
              const o = [0, 1, 2].filter((n) => n !== se);
              const s = q[o.find((n) => n !== 1)] / 0.2, t = q[1] / 0.24;
              const dugme = Math.abs(Math.sin(Math.PI * (s + t)) * Math.sin(Math.PI * (s - t)));
              k = Math.min(1, k * 3) * dugme ** 0.4;
            }
            q[se] += yon * sis.m * k;
          }
          q[se] += kay;
        }
        for (const o of ek.oluk || []) {
          const t = 0.028 * Math.exp(-(((q[0] - o) / 0.011) ** 2));
          q[1] *= 1 - t / (h / 2); q[2] *= 1 - t / (d / 2);
        }
        if (ek.plan) [q[0], q[2]] = planYuvarla(q[0], q[2], w, d, ek.plan);
        pos.push(...q);
        const us = e === 0 ? -y : e === 2 ? y : 1;
        uv.push(p[a] * us, p[b] * (e === 1 ? -1 : 1));
        teg.push(a, us, b, e === 1 ? -1 : 1);
      }
      for (let j = 0; j < nb - 1; j++) for (let i = 0; i < na - 1; i++) {
        const A = bas + j * na + i, B = A + 1, C = A + na, D = C + 1;
        // yüz yönü dışarı bakacak şekilde sıralanır
        const duz = (e === 2 ? y > 0 : y < 0);
        if (duz) idx.push(A, B, D, A, D, C); else idx.push(A, D, B, A, C, D);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  yumusat(geo);
  if (ek.kiris) kiristir(geo, ek);
  tegetYaz(geo, teg);
  geo.userData.dis = dis;
  return geo;
}

// Kumaş kabartması için yüzey teğetleri (u yönü)
function tegetYaz(geo, teg) {
  const n = geo.attributes.normal, t = new Float32Array(n.count * 4);
  for (let i = 0; i < n.count; i++) {
    const N = [n.getX(i), n.getY(i), n.getZ(i)], T = [0, 0, 0], B = [0, 0, 0];
    T[teg[i * 4]] = teg[i * 4 + 1]; B[teg[i * 4 + 2]] = teg[i * 4 + 3];
    const d = N[0] * T[0] + N[1] * T[1] + N[2] * T[2];
    for (let k = 0; k < 3; k++) T[k] -= N[k] * d;
    const L = Math.hypot(...T) || 1;
    const c = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]];
    t.set([T[0] / L, T[1] / L, T[2] / L, c[0] * B[0] + c[1] * B[1] + c[2] * B[2] < 0 ? -1 : 1], i * 4);
  }
  geo.setAttribute('tangent', new THREE.BufferAttribute(t, 4));
}

/** Kenarları dikişli, köşeleri çıkık, ortası dolgun kırlent. */
export function kirlentGeo(b, kalin = 0.17, tohum = 0) {
  const N = 40, pos = [], uv = [], idx = [], teg = [];
  for (const y of [1, -1]) {
    const bas = pos.length / 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const u = Math.sin((i / N - 0.5) * Math.PI), v = Math.sin((j / N - 0.5) * Math.PI);
      const cek = 0.07, x = u * (1 - cek * (1 - v * v) * Math.abs(u) ** 1.5), w = v * (1 - cek * (1 - u * u) * Math.abs(v) ** 1.5);
      const dol = ((1 - u * u) * (1 - v * v)) ** 0.42;
      const kiris = 1 - 0.13 * sirt3(u * 3 + tohum, v * 3, y) * (1 - dol * 0.5) - 0.08 * dalga(u * 2 + tohum, v * 2, y);
      pos.push(x * b / 2, w * b / 2, y * kalin / 2 * dol * kiris);
      uv.push(x * b / 2 * y, w * b / 2); teg.push(0, y, 1, 1);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const A = bas + j * (N + 1) + i, B = A + 1, C = A + N + 1, D = C + 1;
      if (y > 0) idx.push(A, B, D, A, D, C); else idx.push(A, D, B, A, C, D);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  g.computeVertexNormals(); tegetYaz(g, teg);
  return g;
}
/** Kırlentin çevresindeki fitil. */
function kirlentFitil(b) {
  const l = [], N = 24, cek = 0.07;
  const nk = (u, v) => l.push(new THREE.Vector3(u * (1 - cek * (1 - v * v) * Math.abs(u) ** 1.5) * b / 2, v * (1 - cek * (1 - u * u) * Math.abs(v) ** 1.5) * b / 2, 0));
  for (let i = 0; i < N; i++) nk(-1 + 2 * i / N, -1);
  for (let i = 0; i < N; i++) nk(1, -1 + 2 * i / N);
  for (let i = 0; i < N; i++) nk(1 - 2 * i / N, 1);
  for (let i = 0; i < N; i++) nk(-1, 1 - 2 * i / N);
  return boru(new THREE.CatmullRomCurve3(l, true), 200, 0.0045, true);
}
function boru(egri, n, r, kapali) {
  const g = new THREE.TubeGeometry(egri, n, r, 6, kapali), t = new Float32Array(g.attributes.position.count * 4);
  for (let i = 0; i <= n; i++) { const q = egri.getTangentAt((i / n) % 1); for (let j = 0; j <= 6; j++) t.set([q.x, q.y, q.z, 1], (i * 7 + j) * 4); }
  g.setAttribute('tangent', new THREE.BufferAttribute(t, 4));
  const u = g.attributes.uv, L = egri.getLength(); // kumaş ölçeği burada da metre
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * L, u.getY(i) * r * 6.28);
  return g;
}

// Dikdörtgen planın dış köşelerini R yarıçapıyla yuvarlar; en ve boy değişmez.
function planYuvarla(x, z, w, d, R) {
  R = Math.min(R, w / 2, d / 2);
  const u = (Math.abs(x) - w / 2 + R) / R, v = (Math.abs(z) - d / 2 + R) / R;
  if (u <= 0 || v <= 0) return [x, z];
  return [Math.sign(x) * (w / 2 - R + R * u * Math.sqrt(1 - v * v / 2)), Math.sign(z) * (d / 2 - R + R * v * Math.sqrt(1 - u * u / 2))];
}

// Aynı yerdeki noktaların normallerini birleştirir; yüz birleşimlerinde çizgi görünmez.
function yumusat(geo) {
  geo.computeVertexNormals();
  const p = geo.attributes.position, n = geo.attributes.normal, m = new Map(), k = [];
  for (let i = 0; i < p.count; i++) {
    const a = (Math.round(p.getX(i) * 1e4) + 60000) * 1.44e10 + (Math.round(p.getY(i) * 1e4) + 60000) * 120000 + Math.round(p.getZ(i) * 1e4) + 60000;
    k.push(a);
    const t = m.get(a) || [0, 0, 0];
    t[0] += n.getX(i); t[1] += n.getY(i); t[2] += n.getZ(i);
    m.set(a, t);
  }
  for (let i = 0; i < p.count; i++) {
    const t = m.get(k[i]), L = Math.hypot(...t) || 1;
    n.setXYZ(i, t[0] / L, t[1] / L, t[2] / L);
  }
}

/** Koltuğun plandaki dış ölçüsü (cm). */
export const disOlcu = (k) => ({ w: k.genislik, d: kanatli(k) ? k.uzun : k.derinlik, h: k.sirt });

/** Uzanan bölümün eni (m). */
const kanatEni = (k) => Math.min(k.derinlik, k.genislik - 70, k.tip === 'sezlong' ? 100 : 999) / 100;

/** Orta sehpanın konacağı boşluğun, koltuk ortasına göre yeri (m). */
export function onBosluk(k) {
  const { d } = disOlcu(k);
  if (!kanatli(k)) return { x: 0, z: d / 200, en: k.genislik / 100 };
  const e = kanatEni(k), s = k.yon === 'sol' ? -1 : 1;
  return { x: -s * e / 2, z: k.derinlik / 100 - d / 200, en: k.genislik / 100 - e };
}

export function koltukYap(k, kumas, desenli = kumas) {
  if (k.tip === 'silindir') return silindirYap(k, kumas, desenli);
  const g = new THREE.Group();
  const W = k.genislik / 100, D = k.derinlik / 100, H = k.sirt / 100, S = k.oturma / 100, A = k.ayak / 100;
  const L = disOlcu(k).d / 100, kanat = kanatli(k), E = kanat ? kanatEni(k) : 0;
  const kw = k.kolTip === 'yok' ? 0 : k.kolGen / 100, kh = k.kol / 100;
  const s = k.yon === 'sol' ? -1 : 1;
  const mt = sinir((S - A) * 0.5, 0.07, 0.18), govde = S - mt;

  // Koordinatlar: x soldan sağa -W/2..W/2, z arkadan öne 0..L. "sol" yönde x aynalanır.
  let tohum = 0;
  const parca = (x0, x1, y0, y1, z0, z1, r, sis, malz = kumas) => {
    if (s < 0 && kanat) { [x0, x1] = [-x1, -x0]; if (sis?.eksen === 'x') sis = { ...sis, yon: -sis.yon }; }
    const m = new THREE.Mesh(kutuGeo(x1 - x0, y1 - y0, z1 - z0, r, sis, malz === kumas && sis && !sis.kapitone ? { kiris: [-(x1 - x0) / 2, (x1 - x0) / 2], tohum: tohum += 3.7 } : {}), malz);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2 - L / 2);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // Gövde
  parca(-W / 2, W / 2, A, govde, 0, D, 0.025);
  if (kanat) parca(W / 2 - E, W / 2, A, govde, D - 0.05, L, 0.025);

  // Kollar
  const kr = k.kolTip === 'yuvarlak' ? kw / 2 : Math.min(0.035, kw / 3);
  if (kw) {
    parca(-W / 2, -W / 2 + kw, A, kh, 0, D, kr);
    if (k.tip === 'kose') parca(W / 2 - E, W / 2, A, kh, L - kw, L, kr);
    else parca(W / 2 - kw, W / 2, A, kh, 0, k.tip === 'sezlong' ? Math.min(L, D * 1.0) : D, kr);
  }

  // Sırt
  const minderli = k.sirtTip === 'minderli';
  const st = minderli ? 0.13 : 0.23, sm = minderli ? 0.16 : 0;
  const sirtSis = (eksen, yon) => k.sirtTip === 'kapitone' ? { eksen, yon, m: 0.035, kapitone: true }
    : k.sirtTip === 'tek' ? { eksen, yon, m: 0.03 } : undefined;
  const sagIc = k.tip === 'kose' ? W / 2 : W / 2 - kw;
  const y0 = govde - 0.03;
  parca(-W / 2 + kw, sagIc, y0, H, 0, st, 0.05, sirtSis('z', 1));
  if (k.tip === 'kose') parca(W / 2 - st, W / 2, y0, H, st * 0.6, L - kw, 0.05, sirtSis('x', -1));

  // Oturma minderleri
  const b = 0.004, on = 0.012, mz = st + sm * 0.35;
  const minder = (x0, x1, z0, z1) => {
    parca(x0 + b, x1 - b, govde, S, z0 + b, z1 - b, Math.min(0.045, mt * 0.42), { eksen: 'y', yon: 1, m: 0.018 });
    if (k.biye) biye(x0 + b, x1 - b, z0 + b, z1 - b);
  };
  const biye = (x0, x1, z0, z1) => {
    const r = 0.03, y = S - 0.022, o = 0.004, w = x1 - x0 - 2 * o, d = z1 - z0 - 2 * o;
    const yol = new THREE.Shape();
    yol.moveTo(-w / 2 + r, -d / 2); yol.lineTo(w / 2 - r, -d / 2); yol.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
    yol.lineTo(w / 2, d / 2 - r); yol.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
    yol.lineTo(-w / 2 + r, d / 2); yol.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
    yol.lineTo(-w / 2, -d / 2 + r); yol.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
    const c = new THREE.CatmullRomCurve3(yol.getSpacedPoints(90).slice(0, -1).map((p) => new THREE.Vector3(p.x, 0, p.y)), true);
    const m = new THREE.Mesh(boru(c, 160, 0.005, true), kumas);
    m.position.set((s < 0 && kanat ? -1 : 1) * (x0 + x1) / 2, y, (z0 + z1) / 2 - L / 2);
    m.castShadow = true;
    g.add(m);
  };
  const sol = -W / 2 + kw;
  const sira = (a, z, n, f) => { for (let i = 0; i < n; i++) f(a + (z - a) * i / n, a + (z - a) * (i + 1) / n); };
  const n = sinir(Math.round(k.minder) || 1, 1, 5);
  const anaSag = kanat ? W / 2 - E : W / 2 - kw;
  sira(sol, anaSag, n, (a, z) => minder(a, z, mz, D - on));
  if (k.tip === 'sezlong') minder(W / 2 - E, W / 2 - kw, mz, D - on), minder(W / 2 - E, W / 2, D - on, L - on);
  let kn = 1;
  if (k.tip === 'kose') {
    const ix = W / 2 - mz, son = L - kw;
    minder(W / 2 - E + on, ix, mz, D - on);
    kn = Math.max(1, Math.round((son - D) / 0.75));
    sira(D - on, son, kn, (a, z) => minder(W / 2 - E + on, ix, a, z));
  }

  // Sırt minderleri
  if (minderli) {
    const ust = H - 0.015, sr = 0.06;
    const arka = (a, z) => parca(a + b, z - b, S - 0.01, ust, st - 0.02, st + sm, sr, { eksen: 'z', yon: 1, m: 0.035 });
    sira(sol, anaSag, n, arka);
    if (k.tip === 'sezlong') arka(anaSag, W / 2 - kw);
    if (k.tip === 'kose') {
      arka(anaSag, W / 2 - st);
      sira(st + sm, L - kw, kn + 1, (a, z) =>
        parca(W / 2 - st - sm, W / 2 - st + 0.02, S - 0.01, ust, a + b, z - b, sr, { eksen: 'x', yon: -1, m: 0.035 }));
    }
  }

  // Kırlentler
  const kb = Math.min(0.44, (H - S) * 0.95), kz = st + sm + 0.075;
  const kSag = k.tip === 'kose' ? W / 2 - st - sm : W / 2 - kw;
  const yerler = [[sol + kb * 0.55, 0.1], [kSag - kb * 0.55, -0.1], [sol + kb * 1.35, -0.06], [kSag - kb * 1.35, 0.06]];
  for (let i = 0; i < Math.min(k.kirlent || 0, 4); i++) {
    if (yerler[i][0] - kb / 2 < sol - 0.02 || (i > 1 && kSag - sol < kb * 4)) continue;
    const m = kirlentYap(kb, i, kumas);
    m.position.set((s < 0 && kanat ? -1 : 1) * yerler[i][0], S - 0.01 + kb / 2, kz - L / 2);
    g.add(m);
    m.rotation.set(-0.16, 0, 0);
    m.position.y -= 0.01;
    m.position.z += 0.02 + (i > 1 ? 0.05 : 0);
  }

  // Ayaklar
  if (A > 0) {
    const malz = ayakMalzemesi(k);
    if (k.ayakTip === 'gizli') {
      const siyah = new THREE.MeshStandardMaterial({ color: '#151314', roughness: 0.9 });
      siyah.userData.gecici = true;
      parca(-W / 2 + 0.06, W / 2 - 0.06, 0, A + 0.01, 0.05, D - 0.07, 0.004, undefined, siyah);
      if (kanat) parca(W / 2 - E + 0.06, W / 2 - 0.06, 0, A + 0.01, D - 0.1, L - 0.07, 0.004, undefined, siyah);
    } else {
      const i = 0.075, yer = [[-W / 2 + i, i], [W / 2 - i, i], [-W / 2 + i, D - i]];
      if (W > 1.9) yer.push([0, i], ...(kanat ? [] : [[0, D - i]]));
      if (kanat) yer.push([W / 2 - E + i, D - i], [W / 2 - i, L - i], [W / 2 - E + i, L - i]);
      else yer.push([W / 2 - i, D - i]);
      const geo = ayakGeo(k.ayakTip, A + 0.01);
      for (const [x, z] of yer) {
        const m = new THREE.Mesh(geo, malz);
        m.position.set((s < 0 && kanat ? -1 : 1) * x, (A + 0.01) / 2, z - L / 2);
        m.castShadow = true;
        g.add(m);
      }
    }
  }
  return g;
}

function kirlentYap(b, i, malz, fitil = malz) {
  const g = new THREE.Group();
  for (const [geo, m] of [[kirlentGeo(b, 0.15, i * 5.3), malz], [kirlentFitil(b), fitil]]) {
    const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; g.add(q);
  }
  return g;
}

function ayakMalzemesi(k) {
  const metal = ['krom', 'altin'].includes(k.ayakRenk);
  const m = new THREE.MeshStandardMaterial({ color: AYAK_RENK[k.ayakRenk]?.[1] || '#5a3a26', roughness: metal ? 0.25 : 0.5, metalness: metal ? 0.9 : 0 });
  m.userData.gecici = true;
  return m;
}

function ayakGeo(tip, h) {
  if (tip === 'blok') return new THREE.BoxGeometry(0.07, h, 0.07);
  if (tip === 'metal') return new THREE.CylinderGeometry(0.011, 0.011, h, 14);
  if (tip !== 'top') return new THREE.CylinderGeometry(0.028, 0.016, h, 20);
  const p = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    p.push(new THREE.Vector2(i === 0 ? 0 : 0.024 + 0.023 * Math.sin(Math.PI * Math.min(1, t * 1.08 + 0.02)) ** 0.8, (t - 0.5) * h));
  }
  return new THREE.LatheGeometry(p, 28);
}

/**
 * Silindir kollu model: ahşap kasa üstünde boydan boya yuvarlak hatlı oturum, oturumun üstüne oturan
 * silindir kollar, alçak rulo sırt, ayrı baş yastıkları ve ortada rulo yastık.
 */
function silindirYap(k, kumas, desenli) {
  const g = new THREE.Group();
  const W = k.genislik / 100, D = k.derinlik / 100, H = k.sirt / 100, S = k.oturma / 100, A = k.ayak / 100;
  const kw = k.kolGen / 100, kh = k.kol / 100, n = sinir(Math.round(k.minder) || 1, 1, 5);
  const ahsap = ayakMalzemesi(k), plan = Math.min(0.26, D * 0.27, W * 0.27);
  const koy = (geo, x, y, z, malz = kumas) => {
    const m = new THREE.Mesh(geo, malz);
    m.position.set(x, y, z - D / 2);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const parca = (x0, x1, y0, y1, z0, z1, r, sis, ek, malz) =>
    koy(kutuGeo(x1 - x0, y1 - y0, z1 - z0, r, sis, ek), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, malz);
  const dikis = (noktalari, kapali = true) => {
    const c = new THREE.CatmullRomCurve3(noktalari.map((p) => new THREE.Vector3(...p)), kapali);
    koy(boru(c, noktalari.length * 2, 0.0042, kapali), 0, 0, D / 2);
  };

  // Ahşap kasa ve ayaklar
  const kasa = Math.min(0.035, (S - A) * 0.2);
  parca(-W / 2 + 0.045, W / 2 - 0.045, A, A + kasa, 0.045, D - 0.045, 0.012, undefined, { plan: plan - 0.03 }, ahsap);
  if (A > 0) {
    const i = plan * 0.62, geo = ayakGeo(k.ayakTip === 'gizli' ? 'blok' : k.ayakTip, A + 0.004);
    const xs = W > 3 ? [-W / 2 + i, 0, W / 2 - i] : [-W / 2 + i, W / 2 - i];
    for (const x of xs) for (const z of [i, D - i]) koy(geo, x, (A + 0.004) / 2, z, ahsap);
  }

  // Oturum: tek gövde, parça sayısı kadar dikiş oluğu
  const y0 = A + kasa - 0.004, sh = S - y0, sr = Math.min(0.125, sh * 0.44);
  const oluk = Array.from({ length: n - 1 }, (_, i) => -W / 2 + W * (i + 1) / n);
  parca(-W / 2, W / 2, y0, S, 0, D, sr, { eksen: 'y', yon: 1, m: 0.012 }, { plan, oluk, kiris: oluk, adim: 0.02 });
  const ic = sr * 0.26, dw = W - 2 * ic, dd = D - 2 * ic, yol = [];
  const kenar = (a, b, m) => { for (let i = 0; i < m; i++) yol.push([a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]); };
  kenar([-dw / 2, dd / 2], [dw / 2, dd / 2], 90); kenar([dw / 2, dd / 2], [dw / 2, -dd / 2], 40);
  kenar([dw / 2, -dd / 2], [-dw / 2, -dd / 2], 60); kenar([-dw / 2, -dd / 2], [-dw / 2, dd / 2], 40);
  dikis(yol.map(([x, z]) => {
    const [a, b] = planYuvarla(x, z, dw, dd, plan);
    const t = oluk.reduce((s, o) => s + 0.028 * Math.exp(-(((x - o) / 0.011) ** 2)), 0);
    return [a, S - 0.012 - sr * 0.27 - t * 0.6, b * (1 - t / (D / 2))];
  }));

  // Silindir kollar
  const kx = Math.min(0.05, W * 0.03), ky = S - 0.035, kr = Math.min(kw, kh - ky) * 0.47, kz = D * 0.76;
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - kx - kw / 2);
    koy(kutuGeo(kw, kh - ky, kz - 0.02, kr, undefined, { plan: 0.03, kiris: [], tohum: s * 4 }), x, (kh + ky) / 2, (kz + 0.02) / 2);
    const e = kw / 2 - kr * 0.16, f = (kh - ky) / 2 - kr * 0.16;
    dikis(Array.from({ length: 40 }, (_, i) => {
      const a = i / 40 * Math.PI * 2;
      return [x + e * Math.cos(a), (kh + ky) / 2 + f * Math.sin(a), kz - kr * 0.47 - D / 2];
    }));
  }

  // Alçak sırt ve baş yastıkları
  const ix = W / 2 - kx - kw + 0.03, bas = k.basYastik && H - S > 0.24;
  const sirtUst = bas ? S + Math.max(0.14, (H - S) * 0.62) : H;
  const sd = Math.min(0.3, D * 0.3);
  for (let i = 0; i < n; i++) {
    const a = -ix + 2 * ix * i / n, z = -ix + 2 * ix * (i + 1) / n;
    parca(a + 0.002, z - 0.002, S - 0.03, sirtUst, 0.015, sd, Math.min(0.12, (sirtUst - S) * 0.45), { eksen: 'z', yon: 1, m: 0.02 }, { kiris: [-(z - a) / 2, (z - a) / 2], tohum: i * 6.1 });
    if (!bas) continue;
    const e = (z - a) * 0.13, bh = H - sirtUst;
    parca(a + e, z - e, sirtUst + 0.002, H, 0.05, 0.05 + Math.min(0.19, sd * 0.7), Math.min(0.09, bh * 0.44), undefined, { plan: 0.03, kiris: [-(z - a) / 2 + e, (z - a) / 2 - e], guc: 0.8, tohum: i * 3 + 1 });
  }

  // Rulo yastık
  if (k.rulo) {
    const rh = Math.min(0.17, (sirtUst - S) * 0.75), rw = Math.min(0.56, ix * 1.1);
    parca(-rw / 2, rw / 2, S - 0.006, S - 0.006 + rh, sd + 0.012, sd + 0.19, rh * 0.46, undefined, { plan: 0.03, kiris: [-rw / 2, rw / 2], guc: 0.8 });
  }

  // Kırlentler: dışta kumaşın kendisi, içte desenli
  const kb = Math.min(0.45, (H - S) * 1.02);
  const adet = Math.min(k.kirlent || 0, 4);
  for (let i = 0; i < adet; i++) {
    const s = i % 2 ? 1 : -1, ikinci = i > 1;
    if (ix < kb * (adet > 2 ? 1.5 : 0.9)) break;
    const icteki = adet > 2 ? ikinci : true;
    const kh2 = kb * (icteki && adet > 2 ? 0.94 : 0.98);
    const m = kirlentYap(kh2, i, k.desenli && icteki ? desenli : kumas, kumas);
    g.add(m);
    m.rotation.set(-0.2, -s * (ikinci ? 0.3 : 0.5), 0, 'YXZ');
    m.position.set(s * (ix - kb * (ikinci ? 0.86 : 0.42)), S - 0.012 + kh2 * 0.49, sd + (ikinci ? 0.17 : 0.1) - D / 2);
  }
  return g;
}
