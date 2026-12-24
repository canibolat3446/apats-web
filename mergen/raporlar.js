/* MERGEN: Raporlar ekranı (seçilen tasarım R2): solda rapor türü ve seçimi, sağda basılacak
   sayfanın önizlemesi. Rapor içeriği rapor.js'te, dosya çıktısı arayuz.js'te üretilir. */
(function () {
  'use strict';
  const q = (s, k) => (k || document).querySelector(s);
  const kok = q('#v-r');
  if (!kok) return;
  const R = window.mgRapor;
  const TIPLER = [
    ['personel', 'Personel atış raporu', 'Son atış hedefleri, atış kayıtları, gelişim, faktörler ve plan durumu.'],
    ['gun', 'Atış günü raporu', 'Seçilen gün atış yapan herkes, hedef kâğıtlarıyla.'],
    ['birlik', 'Birlik özeti', 'Dönem ortalamaları, sıfırlama gereken silahlar, gelişen ve geride kalan personel.']
  ];
  const S = { tip: 'personel', pid: '', gun: '', t0: '', t1: '', gizli: true };
  const gunAnahtari = R.gunAnahtari;

  const kabuk = document.createElement('div');
  kabuk.id = 'rpKabuk';
  kabuk.innerHTML = `<div class="rpSol">
      ${TIPLER.map(([k, ad, ac]) => `<button type="button" class="rpTip" data-tip="${k}"><b>${ad}</b><small>${ac}</small></button>`).join('')}
      <div class="rpKart">
        <div data-alan="personel"><label for="mgRk">Personel</label><select id="mgRk"></select></div>
        <div data-alan="gun"><label for="mgRg">Atış günü</label><select id="mgRg"></select></div>
        <div data-alan="birlik" class="rpAralik"><label>Başlangıç<input id="mgR0" type="date"></label><label>Bitiş<input id="mgR1" type="date"></label></div>
        <label class="rpOnay"><input type="checkbox" id="rpGizli" checked> “Hizmete özel” ibaresi basılsın</label>
        <div class="rpDugmeler"><button type="button" class="p" data-t="pdf">PDF kaydet</button><button type="button" data-t="xlsx">Excel</button><button type="button" data-t="yazdir">Yazdır</button></div>
        <p class="mut" id="mgRd" role="status"></p>
      </div>
    </div>
    <div class="rpKart rpOnizleme"><div class="rpBaslik">Önizleme</div><p class="mut" id="rpBos" hidden></p><div class="rpSayfa"><iframe title="Rapor önizlemesi" sandbox=""></iframe></div></div>`;
  kok.appendChild(kabuk);
  const cerceve = q('iframe', kabuk), alan = q('.rpSayfa', kabuk), bos = q('#rpBos', kabuk);
  let sayfa = '';

  // Seçime göre rapor modeli; hazırlanamıyorsa neden döner.
  function model() {
    let m;
    if (S.tip === 'personel') {
      if (!S.pid) return { neden: 'Rapor için önce personel ekleyin.' };
      m = R.personelRaporu(db, S.pid, fotoAl, silahAdi);
    } else if (S.tip === 'gun') {
      if (!S.gun) return { neden: 'Rapor için önce en az bir atış kaydı girin.' };
      m = R.gunRaporu(db, S.gun, fotoAl, silahAdi);
    } else {
      const t0 = new Date(S.t0 + 'T00:00:00').getTime(), t1 = new Date(S.t1 + 'T23:59:59.999').getTime();
      if (!(t0 <= t1)) return { neden: 'Geçerli bir tarih aralığı girin.' };
      m = R.birlikRaporu(db, t0, t1, silahAdi, (r) => (r.tf === (db.cfg.tf || '55') ? sifirOneri(+r.cx, +r.cy) : ''));
    }
    if (!S.gizli) m.gizli = '';
    return { m };
  }
  const silahAdi = (r) => (TF[r.tf] ? TF[r.tf].ad.split(' ')[0] : '-');

  function olcekle() {
    if (!alan.clientWidth) return;
    const k = Math.min(1, alan.clientWidth / 794);
    cerceve.style.transform = `scale(${k})`;
    cerceve.style.height = alan.clientHeight / k + 'px';
    cerceve.style.left = Math.max(0, (alan.clientWidth - 794 * k) / 2) + 'px';
  }

  function onizle() {
    const s = model();
    bos.hidden = !s.neden;
    bos.textContent = s.neden || '';
    alan.hidden = !!s.neden;
    if (s.neden) return;
    s.m.sayi = window.mgSayi().metin;
    sayfa = R.html(s.m, aktifAd());
    olcekle();
    // Ekran görünür olup bir kez çizildikten sonra yüklenir; aynı anda yüklenirse önizleme boş (beyaz) kalıyor.
    requestAnimationFrame(() => requestAnimationFrame(() => { cerceve.srcdoc = sayfa; }));
  }

  function ciz() {
    const kisiler = rutbeSirala(db.people, (p) => p.rutbe, (p) => p.ad);
    const gunler = [...new Set(db.recs.map((r) => gunAnahtari(r.t)))].sort().reverse();
    if (!kisiler.some((p) => p.id === S.pid)) S.pid = kisiler.length ? kisiler[0].id : '';
    if (!gunler.includes(S.gun)) S.gun = gunler[0] || '';
    S.t0 = S.t0 || gunAnahtari(Date.now() - 90 * 86400000);
    S.t1 = S.t1 || gunAnahtari(Date.now());
    q('#mgRk').innerHTML = kisiler.map((p) => `<option value="${E(p.id)}">${E(p.ad)} (${E(p.sicil)})</option>`).join('') || '<option value="">Personel yok</option>';
    q('#mgRg').innerHTML = gunler.map((g) => `<option value="${g}">${g.split('-').reverse().join('.')}</option>`).join('') || '<option value="">Kayıt yok</option>';
    q('#mgRk').value = S.pid;
    q('#mgRg').value = S.gun;
    q('#mgR0').value = S.t0;
    q('#mgR1').value = S.t1;
    q('#mgRd').textContent = '';
    kabuk.querySelectorAll('[data-tip]').forEach((b) => b.classList.toggle('on', b.dataset.tip === S.tip));
    kabuk.querySelectorAll('[data-alan]').forEach((d) => { d.hidden = d.dataset.alan !== S.tip; });
    onizle();
  }

  kabuk.addEventListener('change', (e) => {
    const k = { mgRk: 'pid', mgRg: 'gun', mgR0: 't0', mgR1: 't1' }[e.target.id];
    if (k) S[k] = e.target.value;
    else if (e.target.id === 'rpGizli') S.gizli = e.target.checked;
    else return;
    onizle();
  });
  kabuk.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tip) { S.tip = b.dataset.tip; ciz(); return; }
    const s = model(), durum = q('#mgRd');
    if (s.neden) { durum.textContent = s.neden; return; }
    await window.mgCikti(b.dataset.t, s.m, durum);
    const yazi = durum.textContent;
    onizle();
    durum.textContent = yazi;
  });
  new ResizeObserver(olcekle).observe(alan);

  window.mgRaporlar = ciz;
  /* Başka ekrandan gelen ön seçim (Kayıtlar > Rapor al). */
  window.mgRaporSec = (secim) => {
    Object.keys(secim).forEach((k) => { if (secim[k]) S[k] = secim[k]; });
    ciz();
  };
})();
