// Bağlantıdaki koddan koltuğu gerçek ölçüsünde kurar, telefonun AR görünümüne verir. Hiçbir bilgi gönderilmez.
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import './model-viewer/model-viewer-module.min.js';
import qrcode from './qrcode.js';
import { koltukYap, koltukHatalari, disOlcu, ILK_KOLTUK } from './koltuk.js';
import { kumasGiydir, desenliGiydir, TURLER, ILK_KUMAS } from './kumas.js';
import { arOku } from './ar-kod.js';

const $ = (i) => document.getElementById(i), mv = $('mv');
addEventListener('hashchange', () => location.reload());

async function hazirla() {
  let { koltuk: k, kumas: f } = { koltuk: ILK_KOLTUK, kumas: ILK_KUMAS };
  if (location.hash.length > 1) ({ koltuk: k, kumas: f } = arOku(location.hash.slice(1)));
  const h = koltukHatalari(k); if (h.length) throw new Error(h[0]);
  const { w, d } = disOlcu(k), ad = `${TURLER[f.tur].ad}, ${f.ad}`;
  $('ad').textContent = k.ad || 'Koltuk';
  $('olcu').textContent = `${w} × ${d} × ${k.sirt} cm${k.tahmini ? ' (tahmini ölçü)' : ''}. ${ad}`;
  const a = new THREE.MeshPhysicalMaterial(), b = new THREE.MeshPhysicalMaterial();
  await kumasGiydir(a, f); desenliGiydir(b, f);
  const m = koltukYap(k, a, b); m.updateMatrixWorld(true);
  const kutu = new THREE.Box3().setFromObject(m); window.olculen = kutu.getSize(new THREE.Vector3()).toArray();
  const glb = await new GLTFExporter().parseAsync(m, { binary: true, maxTextureSize: 1024 });
  return URL.createObjectURL(new Blob([glb], { type: 'model/gltf-binary' }));
}

function arHazir() {
  $('durum').hidden = true;
  const mobil = /Android|iPhone|iPad/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (mv.canActivateAR) {
    $('ac').hidden = false; $('yazi').textContent = 'Telefonu yere doğru tutup yavaşça gezdir. Koltuk zemine gerçek boyunda yerleşir. Parmağınla taşı, iki parmakla döndür.';
  } else if (mobil) {
    $('yazi').textContent = /Android/i.test(navigator.userAgent) ? 'Bu tarayıcı AR açamıyor. Bağlantıyı Chrome’da aç. Yine olmazsa telefonun “Google Play Hizmetleri AR” desteği olmayabilir.' : 'Bu tarayıcı AR açamıyor. Bağlantıyı Safari’de aç.';
  } else {
    const q = qrcode(0, 'L'); q.addData(location.href); q.make();
    $('kare').innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); $('kare').hidden = false;
    $('yazi').textContent = 'Koltuğu odanda görmek için bu kareyi telefonunun kamerasıyla okut.';
  }
}
$('ac').onclick = () => mv.activateAR();
mv.addEventListener('ar-status', (e) => { if (e.detail.status === 'failed') $('yazi').textContent = 'AR açılamadı. Kamera iznini kontrol edip tekrar dene.'; });
try {
  const adres = await hazirla();
  mv.addEventListener('load', () => setTimeout(arHazir, 400), { once: true });
  mv.addEventListener('error', () => { $('durum').hidden = false; $('durum').textContent = 'Koltuk gösterilemedi. Sayfayı yenile.'; });
  mv.src = adres;
} catch (e) { console.error(e); $('durum').textContent = 'Bu bağlantı açılamadı. Mağazadan yeni bağlantı iste.'; }
