/* MERGEN: Analiz ekranının görünümü (işaretleme düzeni ve rapor görünümü).
   Yalnızca mevcut öğeleri yeniden yerleştirir; analiz hesaplarına ve kayda dokunmaz.
   Öğe kimlikleri (#sy, #sf, #srDevam ...) korunur, düğmelerin işlevi aynıdır. */
(function () {
  const q = (s, k) => (k || document).querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const va = q('#v-a'), bol = q('.mgBol', va);
  if (!bol) return;
  const [sol, sag] = bol.children;
  const res = q('#res'), ph = q('#ph'), kam = q('#kamBtn'), kart = q('#silahSec').closest('.card');

  /* ---- işaretleme düzeni ---- */
  sag.prepend(kart);
  const sec = el('button', 'p', 'Fotoğraf seç'); sec.type = 'button'; sec.onclick = () => ph.click();
  ph.before(sec); ph.classList.add('anGizliGirdi');
  /* Fotoğraf seçilmeden önce: sonuç ekranıyla aynı düzen, fotoğraf kartı yok, vuruş haritası geniş. */
  const izgara = () => {
    let g = '';
    for (let x = -12; x <= 12; x++) g += `<line x1="${x}" y1="-7" x2="${x}" y2="7"/>`;
    for (let y = -7; y <= 7; y++) g += `<line x1="-12" y1="${y}" x2="12" y2="${y}"/>`;
    return g;
  };
  const olcu = (ad) => `<div><small>${ad}</small><b>—</b></div>`;
  const bos = el('div', 'anSayfa anBekle',
    '<div class="card anSerit"><div class="anBaslik"><h2>Hedef fotoğrafını seçin</h2><p class="mut"></p></div>'
    + '<div class="anEylem"><select aria-label="Silah"></select><button type="button" class="p" data-a="sec">Fotoğraf seç</button><button type="button" data-a="kam">📷 Kamera</button></div></div>'
    + '<div class="anUc"><div class="card anKart"><div class="anKBas"><span>Vuruş haritası</span></div>'
    + `<svg class="anHarita" viewBox="-12 -7 24 14" role="img" aria-label="Boş vuruş haritası"><g class="anIzgara">${izgara()}</g><path class="anEksen" d="M-12 0H12M0 -7V7"/><circle class="anNisan" cx="0" cy="0" r="1.5"/><circle class="anMerkez" cx="0" cy="0" r=".18"/><text class="anSoluk" x="-.4" y="2.2" font-size=".55" text-anchor="end">Nişan noktası</text></svg></div>`
    + '<div class="card anKart"><div class="anKBas"><span>Yapılacak düzeltme</span></div><p class="mut anBekleNot">Analizden sonra arpacık ve gez ayarı burada görünür.</p><div class="anOlcu">' + olcu('Yatay') + olcu('Dikey') + olcu('Grup çapı') + '</div></div></div>'
    + '<div class="anAlt"><div class="card anKart"><div class="anKBas"><span>Değerlendirme</span></div><p class="mut">Kâğıdı dik ve tam karede çekin, atışları işaretleyin; değerlendirme burada yazılır.</p></div>'
    + '<div class="card anKart"><div class="anKBas"><span>Ölçümler</span></div><dl>' + ['Tespit edilen mermi', 'Siyah bölgeye göre', 'Yatay / dikey yayılım', 'Görüntü güveni'].map((t) => `<dt>${t}</dt><dd>—</dd>`).join('') + '</dl></div></div>');
  bos.onclick = (e) => { const b = e.target.closest('button'); if (b) (b.dataset.a === 'sec' ? ph : kam).click(); };
  bol.before(bos);
  const asilSilah = q('#silahSec'), silah = q('select', bos);
  const silahEsle = () => {
    silah.innerHTML = asilSilah.innerHTML;
    silah.value = asilSilah.value;
    const m76 = cf().tf === '76';
    q('.anBaslik p', bos).textContent = 'MPT-' + (m76 ? '76' : '55') + ' · 25 metre · 3 atış';
  };
  silah.onchange = () => { asilSilah.value = silah.value; asilSilah.dispatchEvent(new Event('change', { bubbles: true })); silahEsle(); };
  asilSilah.addEventListener('change', () => setTimeout(silahEsle, 0));
  const don = el('button', 'p anRaporaDon', 'Rapora dön'); don.type = 'button'; don.hidden = true; sag.prepend(don);
  const fotoDurumu = () => { va.classList.toggle('anFotosuz', !img); if (!img) silahEsle(); };
  new MutationObserver(() => { if (!va.hidden) fotoDurumu(); }).observe(va, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(fotoDurumu).observe(q('#cv'), { attributes: true, attributeFilter: ['width', 'height'] });
  fotoDurumu();

  const raporModu = (acik) => {
    va.classList.toggle('anRapor', acik);
    don.hidden = acik || !res.firstElementChild;
  };
  don.onclick = () => { raporModu(true); window.scrollTo(0, 0); };
  new MutationObserver(() => { if (!res.firstElementChild) raporModu(false); }).observe(res, { childList: true });

  /* ---- vuruş haritası (santimetre, y yukarı) ---- */
  function cevreleyen(P) {
    const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const kapsar = (c) => P.every((p) => d(p, c) <= c[2] + 1e-9);
    const A = [];
    P.forEach((a, i) => P.slice(i + 1).forEach((b) => A.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d(a, b) / 2])));
    if (P.length === 3) {
      const [a, b, c] = P, D = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
      if (Math.abs(D) > 1e-9) {
        const k = (p) => p[0] * p[0] + p[1] * p[1];
        const x = (k(a) * (b[1] - c[1]) + k(b) * (c[1] - a[1]) + k(c) * (a[1] - b[1])) / D;
        const y = (k(a) * (c[0] - b[0]) + k(b) * (a[0] - c[0]) + k(c) * (b[0] - a[0])) / D;
        A.push([x, y, d(a, [x, y])]);
      }
    }
    return A.filter(kapsar).sort((a, b) => a[2] - b[2])[0];
  }
  const sayi = (v) => Math.abs(v).toFixed(1).replace('.', ',');

  function harita(S, m76) {
    const C = db.cfg, P = S.P, daire = cevreleyen(P), onceki = seri.S.flatMap((z, i) => z.P.map((p) => [p[0], p[1], SR[i]]));
    const tum = P.concat(onceki, [[-C.w / 2, -C.spread / 2], [C.w / 2, C.spread / 2], [S.cx, S.cy]], daire ? [[daire[0] - daire[2], daire[1] - daire[2]], [daire[0] + daire[2], daire[1] + daire[2]]] : []);
    let x0 = Math.min(...tum.map((p) => p[0])) - 1, x1 = Math.max(...tum.map((p) => p[0])) + 1.4;
    let y0 = Math.min(...tum.map((p) => p[1])) - 1, y1 = Math.max(...tum.map((p) => p[1])) + 1;
    /* en az 4:3 oranı koru */
    let w = x1 - x0, h = y1 - y0;
    if (w < h * 1.15) { const e = (h * 1.15 - w) / 2; x0 -= e; x1 += e; w = x1 - x0; }
    if (h < w * 0.75) { const e = (w * 0.75 - h) / 2; y0 -= e; y1 += e; h = y1 - y0; }
    const b = w / 40, Y = (y) => -y;
    let g = '';
    for (let x = Math.ceil(x0); x <= x1; x++) g += `<line x1="${x}" y1="${Y(y1)}" x2="${x}" y2="${Y(y0)}"/>`;
    for (let y = Math.ceil(y0); y <= y1; y++) g += `<line x1="${x0}" y1="${Y(y)}" x2="${x1}" y2="${Y(y)}"/>`;
    const nokta = (p, renk, soluk) => `<circle cx="${p[0]}" cy="${Y(p[1])}" r="${b * 0.6}" fill="${renk}"${soluk ? ' opacity=".55"' : ''}/>`;
    const yazi = (x, y, t, ek) => `<text x="${x}" y="${y}" font-size="${b * 1.15}" ${ek || ''}>${t}</text>`;
    return `<svg class="anHarita" viewBox="${x0} ${Y(y1)} ${w} ${h}" role="img" aria-label="Vuruş haritası">`
      + `<g class="anIzgara">${g}</g>`
      + `<path class="anEksen" d="M${x0} 0H${x1}M0 ${Y(y1)}V${Y(y0)}"/>`
      + `<circle class="anNisan" cx="0" cy="0" r="${m76 ? 1.5 : C.spread / 2}"/><circle class="anMerkez" cx="0" cy="0" r="${b * 0.35}"/>`
      + `<path class="anSapma" d="M0 0H${S.cx}V${Y(S.cy)}"/>`
      + (daire ? `<circle class="anGrup" cx="${daire[0]}" cy="${Y(daire[1])}" r="${daire[2] + b * 0.6}"/>` : '')
      + onceki.map((p) => nokta(p, p[2], true)).join('')
      + P.map((p) => nokta(p, SR[seri.n])).join('')
      + `<circle class="anOvn" cx="${S.cx}" cy="${Y(S.cy)}" r="${b * 0.4}"/>`
      + yazi(S.cx + b * 1.6, Y(S.cy) - b * 0.8, 'OVN')
      + yazi(-b * 0.8, b * 2.2, 'Nişan noktası', 'class="anSoluk" text-anchor="end"')
      + (Math.abs(S.cx) < w / 10 ? '' : yazi(S.cx / 2, b * 1.6, sayi(S.cx) + ' cm', 'text-anchor="middle"'))
      + (Math.abs(S.cy) < h / 12 ? '' : yazi(S.cx + b * 0.8, Y(S.cy / 2) + b * 0.4, sayi(S.cy) + ' cm'))
      + '</svg>';
  }

  function duzeltme(S) {
    if (S.d !== 2) return '';
    const K = cf(), don = (TF[K.tf] || TF['55']).sifir.donus;
    const na = Math.round(Math.abs(S.cy) / K.ca), ng = Math.round(Math.abs(S.cx) / K.cg);
    const satir = (ok, ad, alt, n) => `<div class="anAyar"><span class="anOk">${ok}</span><span><b>${ad}</b><small>${alt}</small></span><em>${n} çıt</em></div>`;
    let h = '';
    if (na >= 1) h += satir(S.cy > 0 ? '↑' : '↓', 'Arpacık ' + (S.cy > 0 ? 'yukarı' : 'aşağı'), don ? 'Ayarlama aparatıyla saat yönün' + (S.cy > 0 ? 'ün tersine' : 'de') : 'Yükseliş ayarı', na);
    if (ng >= 1) h += satir(S.cx > 0 ? '←' : '→', 'Gez ' + (S.cx > 0 ? 'sola' : 'sağa'), don ? 'Yan ayar vidası ' + (S.cx > 0 ? 'sol' : 'sağ') + ' yönde' : 'Yan ayarı', ng);
    return h;
  }

  /* ---- rapor ---- */
  function buyut(src) {
    const o = el('div', 'kpBuyuk'), i = el('img'); i.src = src; i.alt = 'Hedef fotoğrafı';
    const kapat = () => { o.remove(); document.removeEventListener('keydown', tus); };
    const tus = (e) => { if (e.key === 'Escape') kapat(); };
    o.onclick = kapat; document.addEventListener('keydown', tus); o.appendChild(i); document.body.appendChild(o);
  }

  function raporKur() {
    const S = last, c = res.firstElementChild;
    if (!S || !c || c.classList.contains('anSayfa')) return;
    const dur = q('.dur', c), dl = q('dl', c), sq = q('#sq', c), sf = q('#sf', c);
    if (!dur || !dl || !sq || !sf) return; /* beklenmeyen yapı: eski görünüm kalır */
    const m76 = cf().tf === '76', C = db.cfg;
    const oneri = q('.sifOneri', c), islem = q('.talref', c), sorusu = sq.previousElementSibling;
    /* "Görüntü bulguları" ile kayıt sorusu arasındaki her şey değerlendirme kartına taşınır. */
    const yorum = [];
    for (let n = (islem || dl).nextElementSibling; n && n !== sorusu && n !== sq; n = n.nextElementSibling) yorum.push(n);
    const foto = q('#cv').toDataURL('image/jpeg', 0.9);

    const serit = el('div', 'card anSerit d' + S.d), bas = el('div', 'anBaslik');
    const [kod, ...ad] = DN[S.d].split(': ');
    bas.append(el('span', 'anRozet', kod), el('h2', null, ad.join(': ')));
    const gs = q('dd:last-of-type', dl);
    const alt = el('p', 'mut'); alt.textContent = ['MPT-' + (m76 ? '76' : '55') + ' · 25 metre', S.eks ? '2 mermi girişi' : '3 atış', gs ? gs.textContent : ''].filter(Boolean).join(' · ');
    bas.appendChild(alt);
    q('#sy', sq).textContent = 'Personele kaydet'; q('#sn', sq).style.display = 'none'; /* "Yeni kâğıt" aynı işi görür */
    const eylem = el('div', 'anEylem'); eylem.appendChild(sq);
    const proxy = (kimlik) => {
      const asil = q('#' + kimlik); if (!asil) return;
      const b = el('button'); b.type = 'button'; b.textContent = asil.textContent.replace(/^Aynı kâğıda /, ''); b.onclick = () => asil.click();
      eylem.appendChild(b);
      asil.closest('.card').classList.add('anVekilli');
    };
    proxy('srDevam'); proxy('srYeni');
    const duzenle = el('button', null, 'İşaretlere dön'); duzenle.type = 'button'; duzenle.onclick = () => raporModu(false);
    serit.append(bas, eylem);

    const k1 = el('div', 'card anKart', '<div class="anKBas"><span>Hedef fotoğrafı</span><button type="button">Büyüt</button></div>');
    const im = el('img', 'anFoto'); im.src = foto; im.alt = 'İşaretlenmiş hedef fotoğrafı'; k1.appendChild(im);
    im.onclick = q('button', k1).onclick = () => buyut(foto);
    const k2 = el('div', 'card anKart', '<div class="anKBas"><span>Vuruş haritası</span></div>' + harita(S, m76));
    const eski = q('svg.pl', c); if (eski) eski.remove();
    const k3 = el('div', 'card anKart', '<div class="anKBas"><span>' + (S.d === 2 ? 'Yapılacak düzeltme' : 'Grup özeti') + '</span></div>' + duzeltme(S)
      + '<div class="anOlcu">'
      + `<div><small>Yatay</small><b>${sayi(S.cx)} cm</b><i>${S.cx < 0 ? 'solda' : 'sağda'}</i></div>`
      + `<div><small>Dikey</small><b>${sayi(S.cy)} cm</b><i>${S.cy < 0 ? 'aşağıda' : 'yukarıda'}</i></div>`
      + `<div><small>Grup çapı</small><b>${sayi(S.sp)} cm</b><i>sınır ${String(C.spread).replace('.', ',')} cm</i></div></div>`);
    if (islem) k3.appendChild(islem);
    const uc = el('div', 'anUc'); uc.append(k1, k2, k3);

    /* Seçilen tasarımdaki gibi kısa iki kart; geri kalan her şey altta "Ayrıntılar" içinde durur. */
    const ayrinti = el('details', 'card anAyrinti', '<summary>Ayrıntılar</summary>');
    const kNeden = el('div', 'card anKart anNeden', '<div class="anKBas"><span>Değerlendirme</span></div>');
    const neden = yorum.find((n) => n.tagName === 'P' && /^Olası neden:/.test(n.textContent));
    if (neden) { neden.querySelector('b')?.remove(); kNeden.appendChild(neden); }
    else kNeden.appendChild(el('p', null, S.d === 1 ? 'Belirgin bir neden görünmüyor.' : 'Ayrıntılar bölümüne bakın.'));
    const uyari = yorum.find((n) => n.classList.contains('mut') && /üç atışa/.test(n.textContent));
    if (uyari) { uyari.textContent = 'Bu yorum yalnızca üç atışa dayanır ve kesin değildir.'; kNeden.appendChild(uyari); }

    const satirlar = [...dl.querySelectorAll('dt')].map((dt) => [dt.textContent, dt.nextElementSibling.textContent]);
    const bul = (bas) => (satirlar.find(([t]) => t.startsWith(bas)) || [])[1];
    const kisa = el('dl');
    [['Tespit edilen mermi', String(S.P.length)],
      m76 ? ['Vuruş noktasına uzaklık', bul('Vuruş noktasına')] : ['Siyah bölgeye göre', bul('Siyah bölgeye')],
      ['Yatay / dikey yayılım', sayi(S.hx) + ' / ' + sayi(S.hy) + ' cm'],
      ['Görüntü güveni', gs && gs.textContent.replace(/^Elle işaretleme, kullanıcı onaylı.*/, 'Elle, onaylı')]
    ].forEach(([t, v]) => { if (!v) return; const d = el('dt'), m = el('dd'); d.textContent = t; m.textContent = v; kisa.append(d, m); });
    const kOlcum = el('div', 'card anKart', '<div class="anKBas"><span>Ölçümler</span></div>'); kOlcum.appendChild(kisa);

    yorum.forEach((n) => { if (n !== neden && n !== uyari) ayrinti.appendChild(n); });
    if (oneri) ayrinti.appendChild(oneri);
    ayrinti.appendChild(dl);
    ayrinti.appendChild(duzenle);
    const alt2 = el('div', 'anAlt'); alt2.append(kNeden, kOlcum);

    sf.classList.add('card', 'anForm');
    if (sorusu && sorusu !== dl) sorusu.remove();
    dur.remove();
    c.className = 'anSayfa';
    c.replaceChildren(serit, sf, uc, alt2, ayrinti);
    raporModu(true);
    window.scrollTo(0, 0);
  }

  const run0 = run;
  run = function () { const v = run0.apply(this, arguments); try { raporKur(); } catch (e) { console.error('Rapor görünümü', e); } return v; };
})();
