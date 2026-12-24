/* MERGEN: Ana Sayfa (seçilen tasarım C1). Solda hedef tarama animasyonlu karşılama ve birlik durumu,
   sağda son atışlar ve dikkat gerektirenler. Yalnızca görünüm; kayıtları değiştirmez. */
(function () {
  'use strict';
  const kok = document.getElementById('v-h');
  if (!kok) return;
  const DURUM = { 1: 'Başarılı', 2: 'Sıfırlama gerekli', 3: 'Dağınık' };
  const RENK = { 1: 'var(--ok)', 2: 'var(--warn)', 3: 'var(--bad)' };
  const cm = (v) => (+v || 0).toFixed(1).replace('.', ',') + ' cm';
  const gun = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const rozet = (d) => `<span class="asRozet d${d}">${DURUM[d] || '-'}</span>`;

  /* ---- karşılama animasyonu: tarama çizgisi isabetleri bulur, grubu çizer (yazısız) ---- */
  function animasyon() {
    const T = 7, V = [[14, -22], [30, -6], [8, -2]];
    let kf = '', ic = '';
    const kare = (ad, L) => { kf += `@keyframes ${ad}{${L.map(([t, c]) => `${(Math.max(0, Math.min(T, t)) / T * 100).toFixed(3)}%{${c}}`).join('')}}`; };
    const stil = (ad, ek, orta) => `style="animation:${ad} ${T}s infinite both;transform-box:fill-box;transform-origin:${orta || 'center'};${ek || ''}"`;
    const belir = (ad, bas) => kare(ad, [[0, 'opacity:0'], [bas, 'opacity:0'], [bas + 0.25, 'opacity:1'], [6.35, 'opacity:1'], [6.8, 'opacity:0'], [T, 'opacity:0']]);
    const ciz = (ad, bas, son) => kare(ad, [[0, 'opacity:0;stroke-dashoffset:1'], [bas, 'opacity:0;stroke-dashoffset:1'], [bas + 0.01, 'opacity:1;stroke-dashoffset:1;animation-timing-function:ease-in-out'], [son, 'opacity:1;stroke-dashoffset:0'], [6.35, 'opacity:1;stroke-dashoffset:0'], [6.8, 'opacity:0;stroke-dashoffset:0'], [T, 'opacity:0;stroke-dashoffset:1']]);
    ic += `<g fill="none" stroke="#bccb77">${[40, 75, 112, 150, 190].map((r, i) => `<circle r="${r}" opacity="${((0.5 - i * 0.08) * 0.7).toFixed(2)}" stroke-width="1.2"/>`).join('')}<path d="M-198 0H-20M20 0H198M0-198V-20M0 20V198" opacity=".21"/></g><circle r="24" fill="#bccb77" opacity=".14"/><circle r="3" fill="#bccb77"/>`;
    V.forEach(([x, y]) => { ic += `<circle cx="${x}" cy="${y}" r="6" fill="#0b0c09" stroke="#8d8a70"/>`; });
    kare('asCizgi', [[0, 'opacity:0;transform:translateY(-135px)'], [0.2, 'opacity:1;transform:translateY(-135px);animation-timing-function:ease-in-out'], [2.4, 'opacity:1;transform:translateY(120px)'], [2.7, 'opacity:0;transform:translateY(130px)'], [T, 'opacity:0;transform:translateY(-135px)']]);
    const sira = V.map((v, i) => i).sort((a, b) => V[a][1] - V[b][1]);
    V.forEach(([x, y], i) => {
      const t = 1 + sira.indexOf(i) * 0.3;
      kare('asKutu' + i, [[0, 'opacity:0;transform:scale(2.6)'], [t, 'opacity:0;transform:scale(2.6)'], [t + 0.3, 'opacity:1;transform:scale(1)'], [6.35, 'opacity:1;transform:scale(1)'], [6.8, 'opacity:0'], [T, 'opacity:0']]);
      belir('asDolu' + i, t + 0.25);
      const k = (dx, dy) => `M${x + dx * 11} ${y + dy * 6}V${y + dy * 11}H${x + dx * 6}`;
      ic += `<circle cx="${x}" cy="${y}" r="6" fill="#f0c063" ${stil('asDolu' + i)}/><path d="${k(-1, -1)}${k(1, -1)}${k(-1, 1)}${k(1, 1)}" fill="none" stroke="#9fe0b4" stroke-width="1.6" ${stil('asKutu' + i)}/>`;
    });
    ciz('asGrup', 2.8, 3.6); ciz('asSapma', 3.6, 4.2); belir('asMerkez', 4.1);
    ic += `<circle cx="18" cy="-11" r="27" fill="none" stroke="#f5ead0" stroke-width="1.3" pathLength="1" stroke-dasharray="1" ${stil('asGrup')}/>`
      + `<path d="M0 0H18V-11" fill="none" stroke="#f0c063" stroke-width="1.8" pathLength="1" stroke-dasharray="1" ${stil('asSapma')}/>`
      + `<circle cx="18" cy="-11" r="3.2" fill="#4a9be8" stroke="#fff" ${stil('asMerkez')}/>`
      + '<defs><linearGradient id="asIz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe0b4" stop-opacity="0"/><stop offset="1" stop-color="#9fe0b4" stop-opacity=".25"/></linearGradient></defs>'
      + `<g style="animation:asCizgi ${T}s infinite both"><rect x="-190" y="-34" width="380" height="34" fill="url(#asIz)"/><path d="M-190 0H190" stroke="#9fe0b4" stroke-width="1.6"/></g>`;
    return `<svg class="asSanat" viewBox="-200 -200 400 400" aria-hidden="true"><style>${kf}</style>${ic}</svg>`;
  }
  const SANAT = animasyon();

  // Kayıttaki gerçek vuruş konumlarıyla küçük hedef simgesi.
  function kucukHedef(r) {
    const sinirla = (v) => Math.max(-17, Math.min(17, v));
    const P = Array.isArray(r.P) ? r.P : [];
    return `<svg class="asKucuk" viewBox="-22 -22 44 44" aria-hidden="true"><circle r="21" fill="#0c0d0a"/><circle r="13" fill="none" stroke="#ffffff1c"/><circle r="6" fill="none" stroke="#ffffff1c"/><path d="M-21 0H21M0-21V21" stroke="#ffffff14"/>${P.map((p) => `<circle cx="${sinirla(p[0] * 1.8)}" cy="${sinirla(-p[1] * 1.8)}" r="2.8" fill="${RENK[r.d]}"/>`).join('')}</svg>`;
  }

  function halka(say, toplam) {
    const C = 2 * Math.PI * 52;
    let kay = 0;
    const dilim = toplam ? [1, 2, 3].map((d) => {
      const L = say[d] / toplam * C;
      const s = L ? `<circle cx="65" cy="65" r="52" fill="none" stroke="${RENK[d]}" stroke-width="11" stroke-dasharray="${Math.max(0.5, L - 3)} ${C}" stroke-dashoffset="${-kay}" transform="rotate(-90 65 65)"/>` : '';
      kay += L;
      return s;
    }).join('') : '';
    return `<svg class="asHalka" viewBox="0 0 130 130" role="img" aria-label="Başarı oranı"><circle cx="65" cy="65" r="52" fill="none" stroke="var(--line)" stroke-width="11"/>${dilim}<text x="65" y="69" text-anchor="middle" font-size="30" font-weight="300" fill="var(--fg)">${toplam ? '%' + Math.round(100 * say[1] / toplam) : '–'}</text><text x="65" y="86" text-anchor="middle" font-size="11" fill="var(--mut)">başarı</text></svg>`;
  }

  function ciz() {
    const R = (db.recs || []).slice().sort((a, b) => b.t - a.t);
    const kisi = (id) => db.people.find((p) => p.id === id) || { ad: '?', rutbe: '' };
    const n = R.length, say = { 1: 0, 2: 0, 3: 0 };
    R.forEach((r) => { if (say[r.d] !== undefined) say[r.d]++; });
    const bugun = R.filter((r) => new Date(r.t).toDateString() === new Date().toDateString()).length;
    const sonKayit = {};
    R.forEach((r) => { if (!sonKayit[r.pid]) sonKayit[r.pid] = r; });
    const dikkat = Object.values(sonKayit).filter((r) => r.d > 1 && db.people.some((p) => p.id === r.pid && !p.off));

    const son = R.slice(0, 6).map((r) => {
      const p = kisi(r.pid);
      return `<button type="button" class="asSatir" data-kisi="${E(r.pid)}">${kucukHedef(r)}<span class="asKim"><b>${E(p.ad)}</b><small>${E(p.rutbe || '-')} · ${gun(r.t)}</small></span><span class="asCap"><b>${cm(r.sp)}</b><small>grup çapı</small></span><span class="asSag">${rozet(r.d)}</span></button>`;
    }).join('');
    const uyari = dikkat.slice(0, 3).map((r) => {
      const p = kisi(r.pid);
      return `<button type="button" class="asUyari" data-kisi="${E(r.pid)}" style="border-left-color:${RENK[r.d]}">${kucukHedef(r)}<span class="asKim"><b>${E(p.ad)}</b><small>${r.d === 2 ? 'Sıfırlama gerekli' : 'Atışlar dağınık'} · ${gun(r.t)}</small></span><span class="asGit">${r.d === 2 ? 'Tekrar analiz' : 'Planı aç'} →</span></button>`;
    }).join('');

    kok.innerHTML = `<div class="asIzgara">
      <div class="asSutun">
        <div class="asKart asKarsilama">${SANAT}
          <span class="asUst">MPT-55 · 25 METRE · 3 ATIŞ</span>
          <h3>Atışı değerlendirin,<b>hatayı görün.</b></h3>
          <p>Bugün ${bugun} analiz yapıldı · kayıtlı personel ${db.people.length}</p>
          <div class="asDugmeler"><button type="button" class="asAna" data-git="a">◎ Analize başla</button><button type="button" data-git="p">Personel ekle</button></div>
          <div class="asEkip" aria-label="Yapan ve geliştiren ekip">Yapan: P.Uzm.Çvş. Kenan DEMET · Geliştiren: P.Uzm.Onb. Mahmut Can BOLAT</div>
        </div>
        <div class="asKart"><div class="asBaslik"><span>Birlik durumu</span><em>${n} analiz</em></div>
          <div class="asDurum">${halka(say, n)}<div>${[1, 2, 3].map((d) => `<div class="asCubukAd"><span><i style="background:${RENK[d]}"></i>${DURUM[d]}</span><b>${say[d]}</b></div><div class="asCubuk"><i style="width:${n ? 100 * say[d] / n : 0}%;background:${RENK[d]}"></i></div>`).join('')}</div></div>
        </div>
      </div>
      <div class="asSutun">
        <div class="asKart asSonlar"><div class="asBaslik"><span>Son atışlar</span>${n ? '<button type="button" class="asBag" data-git="k">Tümünü gör →</button>' : ''}</div>
          ${son || '<p class="mut">Henüz kayıt yok. İlk analizi yapıp kaydettiğinizde burada görünür.</p>'}</div>
        <div class="asKart"><div class="asBaslik"><span>Dikkat gerektirenler</span>${dikkat.length ? `<em class="asRozet d2">${dikkat.length} kişi</em>` : ''}</div>
          ${uyari || '<p class="mut">Şu an dikkat gerektiren personel yok.</p>'}</div>
      </div>
    </div>`;
  }

  kok.addEventListener('click', (e) => {
    const g = e.target.closest('[data-git]'), k = e.target.closest('[data-kisi]');
    if (g) {
      go(g.dataset.git);
      if (g.dataset.git === 'p' && window.mgPersonel) mgPersonel.ekle();
    } else if (k && db.people.some((p) => p.id === k.dataset.kisi)) {
      const son = db.recs.filter((r) => r.pid === k.dataset.kisi).sort((a, b) => b.t - a.t)[0];
      if (k.classList.contains('asUyari') && son && son.d === 2 && window.mgPersonel) mgPersonel.analiz(k.dataset.kisi);
      else personelPencere(k.dataset.kisi);
    }
  });

  window.mgAnaSayfa = ciz;
  if (!kok.hidden) ciz();
})();
