/* MERGEN: Ayarlar ekranı (seçilen tasarım S1): solda bölüm menüsü, ortada seçilen bölüm,
   tüfek bölümünde sağda hedef kâğıdı. Bölümlerin içeriği ve düğmeleri aynen korunur. */
(function () {
  'use strict';
  const q = (s, k) => (k || document).querySelector(s);
  const kok = q('#v-s');
  if (!kok) return;
  const tufek = q('#s0').closest('.card'), yedek = q('#apYedekAyar'), cop = q('#mgCop'), gunluk = q('#mgGunluk'), ince = q('#ayD');

  // Analiz ince ayarı kendi kartına alınır (yalnızca masaüstünde görünür).
  const inceKart = document.createElement('div');
  inceKart.className = 'card';
  if (ince) inceKart.appendChild(ince);

  const BOLUM = [
    ['tufek', 'Tüfek ve hedef', tufek, () => `${(q('#s0').selectedOptions[0] || {}).textContent || ''}`.split(' ')[0] + ' · 25 m'],
    ['yedek', 'Yedekleme', yedek, () => 'Şifreli yedek al, geri yükle'],
    ['ince', 'Analiz ince ayarı', inceKart, () => 'Ayar dosyası'],
    ['cop', 'Çöp kutusu', cop, () => ((db.trash || []).length ? db.trash.length + ' öğe' : 'Boş')],
    ['gunluk', 'Değişiklik geçmişi', gunluk, () => (db.log || []).length + ' işlem']
  ];
  let secili = 'tufek';

  const menu = document.createElement('div'), onizleme = document.createElement('div'), orta = document.createElement('div');
  menu.className = 'card ayMenu';
  menu.setAttribute('role', 'group');
  menu.setAttribute('aria-label', 'Ayar bölümleri');
  orta.className = 'ayOrta';
  onizleme.className = 'card ayKagit';
  BOLUM.forEach((b) => orta.appendChild(b[2]));
  kok.append(menu, orta, onizleme);

  // Ana yöneticiye özel yedek bölümü ve masaüstüne özel ince ayar, yoksa menüde çıkmaz.
  const gorunur = (k) => (k === 'yedek' ? !yedek.hidden : k === 'ince' ? !!ince && !ince.hidden : true);

  function ciz() {
    if (!gorunur(secili)) secili = 'tufek';
    menu.innerHTML = BOLUM.filter((b) => gorunur(b[0])).map(([k, ad, , alt]) => `<button type="button" data-b="${k}"${k === secili ? ' class="on" aria-current="true"' : ''}><b>${ad}</b><small>${E(alt())}</small></button>`).join('');
    BOLUM.forEach(([k, , kart]) => kart.classList.toggle('ayGizli', k !== secili));
    const d = q('details', gunluk);
    if (d) d.open = true;
    onizleme.hidden = secili !== 'tufek';
    kok.classList.toggle('ayTek', secili !== 'tufek');
    if (secili === 'tufek') onizleme.innerHTML = '<div class="ayBaslik">Hedef kâğıdı</div>' + mgKagit.ciz([], { tf: q('#s0').value });
  }

  menu.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]');
    if (b) { secili = b.dataset.b; ciz(); }
  });
  q('#s0').addEventListener('change', ciz);
  const rs0 = rs;
  rs = function () { const v = rs0.apply(this, arguments); ciz(); return v; };
  if (!kok.hidden) ciz();
})();
