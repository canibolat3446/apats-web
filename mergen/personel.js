/* MERGEN: Personel ekranı (seçilen tasarım P1: solda liste, sağda kişi kartı) ve
   kişiye kilitli analiz. Ekleme, pasife alma ve silme işlemleri mevcut işlevlerle yapılır. */
(function () {
  'use strict';
  const q = (s, k) => (k || document).querySelector(s);
  const kok = q('#v-p'), va = q('#v-a');
  if (!kok || !va) return;
  const DURUM = { 1: 'Başarılı', 2: 'Sıfırlama gerekli', 3: 'Dağınık' };
  const RENK = { 1: 'var(--ok)', 2: 'var(--warn)', 3: 'var(--bad)' };
  const FILTRE = [['tum', 'Tümü'], ['aktif', 'Aktif'], ['dikkat', 'Dikkat gerektiren'], ['pasif', 'Pasif']];
  const cm = (v) => (+v || 0).toFixed(1).replace('.', ',') + ' cm';
  const gun = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  const sade = (s) => String(s || '').toLocaleLowerCase('tr');
  const harf = (ad) => mgBasHarf(ad);
  const kayitlari = (pid) => db.recs.filter((r) => r.pid === pid).sort((a, b) => b.t - a.t);
  const basari = (R) => (R.length ? Math.round(100 * R.filter((r) => r.d === 1).length / R.length) : null);
  const ovnYaz = (r) => `${cm(Math.abs(r.cx))} ${r.cx < 0 ? 'sol' : 'sağ'}, ${cm(Math.abs(r.cy))} ${r.cy < 0 ? 'aşağı' : 'yukarı'}`;
  const rozet = (p, son) => (p.off ? '<span class="psRozet pasif">Pasif</span>' : son ? `<span class="psRozet d${son.d}">${DURUM[son.d]}</span>` : '<span class="psRozet">Atış yok</span>');

  let secili = null, filtre = 'tum', formAcik = false;

  /* ---- kabuk: mevcut form, liste yükleme düğmesi ve durum yazısı yeni yerlerine taşınır ---- */
  const formKart = q('#pa').closest('.card'), pm = q('#pm'), yukle = q('#pyukle', kok);
  const kabuk = document.createElement('div');
  kabuk.id = 'psKabuk';
  kabuk.innerHTML = `<div class="psUst"><input type="search" id="psAra" placeholder="Ad, rütbe veya sicil ara" aria-label="Personel ara">
      <div class="psCipler">${FILTRE.map(([k, a]) => `<button type="button" data-f="${k}">${a}</button>`).join('')}</div>
      <button type="button" class="p" id="psEkle">＋ Personel ekle</button></div>
    <div class="psIki"><div class="psKart psListe"></div><div class="psSag"><div class="psKart psProfil"></div></div></div>`;
  kok.prepend(kabuk);
  const ust = q('.psUst', kabuk), liste = q('.psListe', kabuk), sag = q('.psSag', kabuk), profil = q('.psProfil', kabuk);
  if (yukle) ust.insertBefore(yukle, q('#psEkle', kabuk));
  ust.after(pm);
  sag.prepend(formKart);
  formKart.hidden = true;

  function gorunenler() {
    const ara = sade(q('#psAra').value).trim();
    return rutbeSirala(db.people, (p) => p.rutbe, (p) => p.ad).filter((p) => {
      if (ara && !sade(p.ad + ' ' + p.rutbe + ' ' + p.sicil).includes(ara)) return false;
      if (filtre === 'aktif') return !p.off;
      if (filtre === 'pasif') return p.off;
      if (filtre === 'dikkat') { const son = kayitlari(p.id)[0]; return !p.off && !!son && son.d > 1; }
      return true;
    });
  }

  function halka(pct) {
    const C = 2 * Math.PI * 52;
    return `<svg class="psHalka" viewBox="0 0 130 130" role="img" aria-label="Başarı oranı"><circle cx="65" cy="65" r="52" fill="none" stroke="var(--line)" stroke-width="11"/>${pct ? `<circle cx="65" cy="65" r="52" fill="none" stroke="var(--brass2)" stroke-width="11" stroke-linecap="round" stroke-dasharray="${pct / 100 * C} ${C}" transform="rotate(-90 65 65)"/>` : ''}<text x="65" y="69" text-anchor="middle" font-size="30" font-weight="300" fill="var(--fg)">${pct === null ? '–' : '%' + pct}</text><text x="65" y="87" text-anchor="middle" font-size="11" fill="var(--mut)">başarı</text></svg>`;
  }

  /* Pasif personelin bilgisi, kişi kartının altında ayrı kartta. */
  const pasifKart = document.createElement('div'); pasifKart.className = 'psPasif'; pasifKart.hidden = true; sag.appendChild(pasifKart);
  function pasifCiz(p) {
    pasifKart.hidden = !(p && p.off);
    if (pasifKart.hidden) return;
    const b = p.pasif || {}, t = b.t && new Date(b.t);
    const satir = (ad, deger) => `<dt>${ad}</dt><dd>${E(deger || 'Kayıt yok')}</dd>`;
    pasifKart.innerHTML = '<h3>PASİF</h3><dl>'
      + satir('Pasife alınma nedeni', String(b.neden || '').toLocaleUpperCase('tr'))
      + satir('Pasife alan kişi', b.kim)
      + satir('Tarih ve saat', t ? t.toLocaleDateString('tr-TR') + ' · ' + t.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '')
      + (b.duzelten ? satir('Düzelten', b.duzelten) : '')
      + '</dl>';
  }

  function profilCiz() {
    const p = db.people.find((x) => x.id === secili);
    if (!p) { profil.innerHTML = '<p class="mut">Kartını görmek için listeden bir personel seçin.</p>'; pasifCiz(null); return; }
    const R = kayitlari(p.id), ort = R.length ? cm(R.reduce((a, r) => a + +r.sp, 0) / R.length) : '–';
    const kare = R.slice(0, p.off ? 3 : 6).map((r) => `<button type="button" class="psKare" data-r="${E(r.id)}" aria-label="${gun(r.t)} atışını büyüt">${mgKagit.ciz(r.P, { tf: r.tf, merkez: [r.cx, r.cy] })}<span><span><b>${cm(r.sp)}</b> <small>· ${gun(r.t)}</small></span><i style="background:${RENK[r.d]}" title="${DURUM[r.d]}"></i></span></button>`).join('');
    pasifCiz(p);
    profil.innerHTML = `<div class="psKimlik"><span class="psAv buyuk">${E(harf(p.ad))}</span><div><h3>${E(p.ad)}</h3><p>${E(p.rutbe || '-')} · Sicil ${E(p.sicil)}</p>${rozet(p, R[0])}</div>${halka(basari(R))}</div>
      <div class="psSayilar"><div><small>Toplam atış</small><b>${R.length}</b></div><div><small>Ortalama grup</small><b>${ort}</b></div><div><small>Son atış</small><b>${R[0] ? gun(R[0].t) : '–'}</b></div></div>
      <div class="psBaslik">Son atışlar <span>· büyütmek için kâğıda dokunun</span></div>
      ${kare ? `<div class="psKareler">${kare}</div>` : '<p class="mut">Bu personelin kayıtlı atışı yok.</p>'}
      <div class="psDugmeler"><button type="button" class="p" data-is="analiz"${p.off ? ' disabled title="Pasif personel için analiz yapılamaz"' : ''}>◎ Atış analizi yap</button><button type="button" data-is="gecmis">Tüm geçmiş</button><button type="button" data-is="plan">Eğitim planı</button><button type="button" data-is="durum">${p.off ? 'Aktif et' : 'Pasife al'}</button><button type="button" class="silBtn" data-is="sil">Sil</button></div>`;
  }

  function ciz() {
    const L = gorunenler();
    if (!L.some((p) => p.id === secili)) secili = L.length ? L[0].id : null;
    kabuk.querySelectorAll('.psCipler button').forEach((b) => b.classList.toggle('on', b.dataset.f === filtre));
    liste.innerHTML = `<div class="psBaslik">Personel · ${L.length} kişi</div>` + (L.map((p) => {
      const R = kayitlari(p.id), pct = basari(R), plan = db.plans && db.plans[p.id];
      let planYazi = '';
      if (plan && plan.adimlar.length) { const o = mgPlan.planOzeti(mgPlan.planDurum(plan, R)); planYazi = o.aktif < 0 ? ' · plan tamamlandı' : ` · plan ${o.tamam}/${o.toplam}`; }
      return `<button type="button" class="psSatir${p.id === secili ? ' on' : ''}${p.off ? ' off' : ''}" data-pid="${E(p.id)}"><span class="psAv">${E(harf(p.ad))}</span><span class="psKim"><b>${E(p.ad)}</b><small>${E(p.rutbe || '-')} · ${E(p.sicil)}${planYazi}</small></span><span class="psNoktalar">${R.slice(0, 6).reverse().map((r) => `<i style="background:${RENK[r.d]}"></i>`).join('')}</span><span class="psYuzde"><b>${pct === null ? '–' : '%' + pct}</b><small>başarı</small></span><span class="psSon">${rozet(p, R[0])}</span></button>`;
    }).join('') || `<p class="mut">${db.people.length ? 'Aramaya uyan personel yok.' : 'Henüz personel yok. “Personel ekle” ile ilk kaydı oluşturun.'}</p>`);
    profilCiz();
  }

  function buyut(rid) {
    const r = db.recs.find((x) => x.id === rid);
    if (!r) return;
    const p = db.people.find((x) => x.id === r.pid), foto = fotoAl(rid);
    const o = document.createElement('div');
    o.className = 'psPencere';
    o.innerHTML = `<div class="psKutu" role="dialog" aria-label="Atış ayrıntısı"><div class="psBuyukKagit">${mgKagit.ciz(r.P, { tf: r.tf, merkez: [r.cx, r.cy], buyuk: true })}</div>
      <div class="psBilgi"><h3>${E(p ? p.ad : '?')}</h3><p class="mut">${new Date(r.t).toLocaleString('tr-TR')}</p><span class="psRozet d${r.d}">${DURUM[r.d]}</span>
        <div><small>Grup çapı</small><b>${cm(r.sp)}</b></div><div><small>Orta vuruş (OVN)</small><b>${ovnYaz(r)}</b></div>
        ${Array.isArray(r.P) && r.P.length ? '' : '<p class="mut">Bu eski kayıtta vuruş konumu saklanmamış.</p>'}
        <span class="psBosluk"></span>${foto ? '<button type="button" data-is="foto">Atış fotoğrafı</button>' : ''}<button type="button" data-is="kapat">Kapat</button></div></div>`;
    const kapat = () => { o.remove(); document.removeEventListener('keydown', tus); };
    const tus = (e) => { if (e.key === 'Escape') kapat(); };
    o.onclick = (e) => {
      const is = e.target.dataset.is;
      if (e.target === o || is === 'kapat') kapat();
      else if (is === 'foto') q('.psBuyukKagit', o).innerHTML = `<img src="${E(foto)}" alt="Atış fotoğrafı">`;
    };
    document.addEventListener('keydown', tus);
    document.body.appendChild(o);
  }

  kabuk.addEventListener('input', (e) => { if (e.target.id === 'psAra') ciz(); });
  kabuk.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || formKart.contains(b)) return;
    if (b.dataset.f) { filtre = b.dataset.f; ciz(); }
    else if (b.id === 'psEkle') { formAcik = !formAcik; formKart.hidden = !formAcik; if (formAcik) q('#pa').focus(); }
    else if (b.dataset.pid) { secili = b.dataset.pid; ciz(); }
    else if (b.dataset.r) buyut(b.dataset.r);
    else if (b.dataset.is && secili) {
      const pid = secili;
      if (b.dataset.is === 'analiz') kilitle(pid);
      else if (b.dataset.is === 'gecmis') { go('k'); q('#kf').value = pid; rk(pid); }
      else if (b.dataset.is === 'plan') personelPencere(pid);
      else if (b.dataset.is === 'durum') q('#pl').onclick({ target: { dataset: { t: pid } } });
      else if (b.dataset.is === 'sil') personelSil(pid);
    }
  });

  rp = ciz;

  /* Ana sayfadaki "Personel ekle" ve kartlardan gelen istekler. */
  window.mgPersonel = {
    ekle: () => { formAcik = true; formKart.hidden = false; q('#pa').focus(); },
    sec: (pid) => { secili = pid; filtre = 'tum'; q('#psAra').value = ''; ciz(); },
    analiz: (pid) => kilitle(pid),
    buyut
  };

  // Profilim ekranındaki küçük kâğıtlar da aynı pencerede büyür.
  document.addEventListener('click', (e) => {
    const k = e.target.closest && e.target.closest('[data-kagit]');
    if (k) buyut(k.dataset.kagit);
  });

  /* ---- kişiye kilitli analiz ---- */
  let kilit = null;
  const serit = document.createElement('div');
  serit.id = 'psKilit';
  serit.hidden = true;
  va.prepend(serit);

  function analiziSifirla() {
    clearPhoto();
    seri = { k: null, n: 0, S: [], cur: null };
    const srb = q('#srb');
    if (srb) srb.innerHTML = '';
    msg('');
  }
  function coz() {
    if (!kilit) return;
    kilit = null;
    serit.hidden = true;
    serit.innerHTML = '';
    analiziSifirla();
  }
  function kilitle(pid) {
    const p = db.people.find((x) => x.id === pid && !x.off);
    if (!p) return;
    go('a');
    analiziSifirla();
    kilit = p.id;
    serit.innerHTML = `<span class="psAv">${E(harf(p.ad))}</span><div><small>ANALİZ YAPILAN PERSONEL</small><b>${E(p.ad)}</b><span>${E(p.rutbe || '-')} · Sicil ${E(p.sicil)}</span></div><em>Sonuç yalnızca bu kişiye kaydedilir</em><button type="button">Kişiden çık</button>`;
    q('button', serit).onclick = () => go('a');
    serit.hidden = false;
  }

  // Kayıt formunda kişi bilgisi sorulmaz: kilitli kişinin bilgileri doldurulup gizlenir.
  function kayitFormunuKilitle() {
    const p = kilit && db.people.find((x) => x.id === kilit);
    const sf = q('#sf');
    if (!p || !sf) return;
    [['#fa', p.ad], ['#fr', p.rutbe], ['#fs', p.sicil]].forEach(([s, v]) => {
      const a = q(s, sf);
      if (!a) return;
      a.value = v;
      a.hidden = true;
      if (a.previousElementSibling && a.previousElementSibling.tagName === 'LABEL') a.previousElementSibling.hidden = true;
    });
    const yaz = p.ad + ' adına kaydet';
    [q('#fk'), q('#sy')].forEach((b) => { if (b) b.textContent = yaz; });
  }
  const run0 = run;
  run = function () { const v = run0.apply(this, arguments); try { kayitFormunuKilitle(); } catch (e) { console.error('Kilitli analiz', e); } return v; };

  // Başka bir sayfaya (menüden Analiz dahil) geçilince kilit kalkar.
  const go0 = window.go;
  window.go = function () { coz(); return go0.apply(this, arguments); };
  document.querySelectorAll('nav button[data-v]').forEach((b) => { if (b.dataset.v === 'm') b.addEventListener('click', coz); });

  // Oturum kapanınca kilit kalkar: bir sonraki kullanıcı önceki kişiye kilitli analizle karşılaşmasın.
  const kapi = q('#authGate');
  if (kapi) new MutationObserver(() => { if (!kapi.hidden) coz(); }).observe(kapi, { attributes: true, attributeFilter: ['hidden'] });

  if (!kok.hidden) ciz();
})();
