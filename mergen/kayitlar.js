/* MERGEN: Kayıtlar ekranı (seçilen tasarım K2): üstte filtreler, solda sayfalı liste,
   sağda seçili atışın hedef kâğıdı. Silme ve gözlem işlemleri mevcut işlevlerle yapılır. */
(function () {
  'use strict';
  const q = (s, k) => (k || document).querySelector(s);
  const kok = q('#v-k');
  if (!kok) return;
  const DURUM = { 1: 'Başarılı', 2: 'Sıfırlama gerekli', 3: 'Dağınık' };
  const SAYFA_BOYU = 10;
  const cm = (v) => (+v || 0).toFixed(1).replace('.', ',') + ' cm';
  const gunSaat = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) + ' ' + new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const ovnYaz = (r) => `${cm(Math.abs(r.cx))} ${r.cx < 0 ? 'sol' : 'sağ'}, ${cm(Math.abs(r.cy))} ${r.cy < 0 ? 'aşağı' : 'yukarı'}`;
  const egitmen = (r) => r.kim || r.egKim || '';
  const kisiBul = (id) => db.people.find((p) => p.id === id) || { id, ad: '?', rutbe: '-', sicil: '?' };

  const F = { kisi: '', egitmen: '', durum: 0, bas: '', son: '' };
  let sayfa = 0, secili = null;

  const kabuk = document.createElement('div');
  kabuk.id = 'kyKabuk';
  kabuk.innerHTML = `<div class="kyUst">
      <select id="kyKisi" aria-label="Personel filtresi"></select>
      <select id="kyEgitmen" aria-label="Eğitmen filtresi"></select>
      <button type="button" id="kyTarih" aria-expanded="false">Tarih aralığı ▾</button>
      <div class="kyCipler"></div>
      <button type="button" id="kyRapor">Rapor al</button>
    </div>
    <div class="kyAralik" hidden><label>Başlangıç<input type="date" id="kyBas"></label><label>Bitiş<input type="date" id="kySon"></label><button type="button" id="kyTemizle">Temizle</button></div>
    <div class="kyIki"><div class="kyKart kyListe"></div><div class="kyKart kyDetay"></div></div>`;
  kok.prepend(kabuk);
  const liste = q('.kyListe', kabuk), detay = q('.kyDetay', kabuk);

  // Durum dışındaki filtreleri uygular (durum düğmelerindeki sayılar bu kümeden çıkar).
  function taban() {
    const t0 = F.bas ? new Date(F.bas + 'T00:00:00').getTime() : -Infinity;
    const t1 = F.son ? new Date(F.son + 'T23:59:59.999').getTime() : Infinity;
    return db.recs.filter((r) => (!F.kisi || r.pid === F.kisi) && (!F.egitmen || egitmen(r) === F.egitmen) && r.t >= t0 && r.t <= t1).sort((a, b) => b.t - a.t);
  }

  function detayCiz(r) {
    if (!r) { detay.innerHTML = '<p class="mut">Ayrıntısını görmek için bir kayıt seçin.</p>'; return; }
    const p = kisiBul(r.pid), foto = fotoAl(r.id);
    const goz = Array.isArray(r.eg) ? window.mgRapor.gozlem(r) : '';
    const ek = [r.dup ? '1 atış çift sayıldı' : '', r.eks ? '1 mermi kâğıda isabet etmedi' : '', r.sn ? 'Silah seri no: ' + r.sn : '', egitmen(r) ? 'Eğitmen: ' + egitmen(r) : ''].filter(Boolean).join(' · ');
    detay.innerHTML = `<div class="kyBas"><span class="psAv">${E(mgBasHarf(p.ad))}</span><div><b>${E(p.ad)}</b><small>${E(p.rutbe || '-')} · ${E(p.sicil)} · ${gunSaat(r.t)}</small></div><span class="psRozet d${r.d}">${DURUM[r.d]}</span></div>
      <div class="kyKagit">${mgKagit.ciz(r.P, { tf: r.tf, merkez: [r.cx, r.cy], buyuk: true })}</div>
      <div class="kyOlcu"><div><small>Grup çapı</small><b>${cm(r.sp)}</b></div><div><small>Orta vuruş (OVN)</small><b>${ovnYaz(r)}</b></div></div>
      ${goz ? `<p class="kyNot"><b>Gözlem:</b> ${E(goz)}</p>` : ''}${ek ? `<p class="kyNot mut">${E(ek)}</p>` : ''}
      <div class="kyDugmeler"><button type="button" class="p" data-is="gozlem">${goz ? 'Gözlemi düzenle' : 'Gözlem ekle'}</button>${foto ? '<button type="button" data-is="foto">Atış fotoğrafı</button>' : ''}<button type="button" data-is="kisi">Personel kartı</button><button type="button" class="silBtn" data-is="sil">Sil</button></div>`;
  }

  function ciz() {
    const kisiSec = q('#kyKisi'), egSec = q('#kyEgitmen');
    if (F.kisi && !db.people.some((p) => p.id === F.kisi)) F.kisi = '';
    kisiSec.innerHTML = '<option value="">Tüm personel</option>' + rutbeSirala(db.people, (p) => p.rutbe, (p) => p.ad).map((p) => `<option value="${E(p.id)}">${E(p.ad)} (${E(p.sicil)})</option>`).join('');
    const egitmenler = [...new Set(db.recs.map(egitmen).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
    if (!egitmenler.includes(F.egitmen)) F.egitmen = '';
    egSec.innerHTML = '<option value="">Tüm eğitmenler</option>' + egitmenler.map((e) => `<option value="${E(e)}">${E(e)}</option>`).join('');
    kisiSec.value = F.kisi;
    egSec.value = F.egitmen;

    const T = taban(), say = (d) => T.filter((r) => r.d === d).length;
    q('.kyCipler', kabuk).innerHTML = [[0, 'Tümü', T.length], [1, DURUM[1], say(1)], [2, DURUM[2], say(2)], [3, DURUM[3], say(3)]]
      .map(([d, ad, n]) => `<button type="button" data-d="${d}"${F.durum === d ? ' class="on"' : ''}>${ad} ${n}</button>`).join('');
    q('#kyTarih').classList.toggle('on', !!(F.bas || F.son));

    const L = F.durum ? T.filter((r) => r.d === F.durum) : T;
    const sayfaSayisi = Math.max(1, Math.ceil(L.length / SAYFA_BOYU));
    sayfa = Math.min(sayfa, sayfaSayisi - 1);
    const gorunen = L.slice(sayfa * SAYFA_BOYU, (sayfa + 1) * SAYFA_BOYU);
    if (!gorunen.some((r) => r.id === secili)) secili = gorunen.length ? gorunen[0].id : null;
    liste.innerHTML = (gorunen.map((r) => {
      const p = kisiBul(r.pid);
      return `<button type="button" class="kySatir${r.id === secili ? ' on' : ''}" data-r="${E(r.id)}"><span class="psAv">${E(mgBasHarf(p.ad))}</span><span class="kyKim"><b>${E(p.ad)}</b><small>${E(p.rutbe || '-')} · ${E(p.sicil)}</small></span><span class="mut">${gunSaat(r.t)}</span><span>${cm(r.sp)}</span><span class="kySag"><span class="psRozet d${r.d}">${DURUM[r.d]}</span></span></button>`;
    }).join('') || `<p class="mut">${db.recs.length ? 'Filtreye uyan kayıt yok.' : 'Kayıt yok. Analiz sonucunu kaydedince burada görünür.'}</p>`)
      + `<div class="kySayfa"><span class="mut">${L.length} kayıttan ${gorunen.length} tanesi</span>${sayfaSayisi > 1 ? `<span><button type="button" data-s="-1"${sayfa ? '' : ' disabled'}>← Önceki</button><em>${sayfa + 1} / ${sayfaSayisi}</em><button type="button" data-s="1"${sayfa < sayfaSayisi - 1 ? '' : ' disabled'}>Sonraki →</button></span>` : ''}</div>`;
    detayCiz(db.recs.find((r) => r.id === secili));
  }

  // "Rapor al": seçili filtreler Raporlar ekranına taşınır.
  function raporAl() {
    const r = db.recs.find((x) => x.id === secili), ayar = { ...F };
    go('r');
    window.mgRaporSec({
      tip: ayar.kisi ? 'personel' : ayar.bas || ayar.son ? 'birlik' : 'gun',
      pid: ayar.kisi || (r && r.pid), gun: r && window.mgRapor.gunAnahtari(r.t), t0: ayar.bas, t1: ayar.son
    });
  }

  function fotoAc(src) {
    const o = document.createElement('div');
    o.className = 'kpBuyuk';
    const im = document.createElement('img');
    im.src = src;
    im.alt = 'Atış fotoğrafı';
    const kapat = () => { o.remove(); document.removeEventListener('keydown', tus); };
    const tus = (e) => { if (e.key === 'Escape') kapat(); };
    o.onclick = kapat;
    o.appendChild(im);
    document.addEventListener('keydown', tus);
    document.body.appendChild(o);
  }

  kabuk.addEventListener('change', (e) => {
    const k = { kyKisi: 'kisi', kyEgitmen: 'egitmen', kyBas: 'bas', kySon: 'son' }[e.target.id];
    if (!k) return;
    F[k] = e.target.value;
    sayfa = 0;
    ciz();
  });
  kabuk.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'kyTarih') { const a = q('.kyAralik', kabuk); a.hidden = !a.hidden; b.setAttribute('aria-expanded', String(!a.hidden)); }
    else if (b.id === 'kyTemizle') { F.bas = F.son = ''; q('#kyBas').value = q('#kySon').value = ''; sayfa = 0; ciz(); }
    else if (b.id === 'kyRapor') raporAl();
    else if (b.dataset.d) { F.durum = +b.dataset.d; sayfa = 0; ciz(); }
    else if (b.dataset.s) { sayfa += +b.dataset.s; secili = null; ciz(); }
    else if (b.dataset.r) { secili = b.dataset.r; ciz(); }
    else if (b.dataset.is) {
      const r = db.recs.find((x) => x.id === secili);
      if (!r) return;
      if (b.dataset.is === 'gozlem') window.mgGozlemDuzenle(r.id);
      else if (b.dataset.is === 'foto') fotoAc(fotoAl(r.id));
      else if (b.dataset.is === 'kisi') { go('p'); window.mgPersonel.sec(r.pid); }
      else if (b.dataset.is === 'sil' && window.mgKayitSil(r.id)) ciz();
    }
  });

  rk = function (sel) {
    if (sel) { F.kisi = sel; F.egitmen = F.bas = F.son = ''; F.durum = 0; sayfa = 0; q('#kyBas').value = q('#kySon').value = ''; }
    ciz();
  };
  if (!kok.hidden) ciz();
})();
