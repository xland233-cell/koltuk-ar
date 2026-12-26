// Koltuğun ölçü, biçim ve kumaşını AR bağlantısına sığacak kısa koda çevirir ve geri okur.
// Oda, müşteri ve fotoğraf bilgisi koda girmez.
import { YENI_KOLTUK } from './koltuk.js';
import { TURLER, ILK_KUMAS } from './kumas.js';

const ALAN = Object.keys(YENI_KOLTUK).filter((a) => a !== 'fotolar');
const b64 = (s) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const coz = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function arKod(k, f) {
  const o = {}; for (const a of ALAN) if (k[a] !== YENI_KOLTUK[a] && k[a] != null) o[a] = k[a];
  if (o.ad) o.ad = String(o.ad).slice(0, 60);
  return b64(JSON.stringify([1, o, f.id === ILK_KUMAS.id ? 0 : [f.tur, f.renk, f.renk2 || '', String(f.ad || '').slice(0, 40)]]));
}

export function arOku(kod) {
  const [s, o, f] = JSON.parse(coz(kod));
  if (s !== 1 || !o || typeof o !== 'object') throw new Error('Bilinmeyen kod');
  const k = { ...YENI_KOLTUK };
  for (const a of ALAN) if (typeof o[a] === typeof YENI_KOLTUK[a]) k[a] = o[a];
  if (!f) return { koltuk: k, kumas: ILK_KUMAS };
  const renk = (r) => (/^#[0-9a-f]{6}$/i.test(r) ? r : '');
  return { koltuk: k, kumas: { id: 'ar', tur: TURLER[f[0]] ? f[0] : 'keten', renk: renk(f[1]) || '#b8ab99', renk2: renk(f[2]), ad: String(f[3] || '') } };
}
