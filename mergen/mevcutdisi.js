/* MERGEN: Mevcut Dışı ekranı. Pasife alınan personel, nedeni ve tarihiyle listelenir; bilgiler düzeltilebilir. */
(function () {
  'use strict';
  const q = (s, k) => (k || document).querySelector(s);
  const kok = q('#v-d');
  if (!kok) return;
  const sade = (s) => String(s || '').toLocaleLowerCase('tr');
  const tarih = (t) => (t ? new Date(t).toLocaleDateString('tr-TR') + ' · ' + new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : 'Kayıt yok');
  const sure = (t) => (t ? Math.max(0, Math.floor((Date.now() - t) / 864e5)) + ' gün' : '-');
  // datetime-local alanı yerel saat ister.
  const alanTarihi = (t) => (t ? new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '');
  const GRUP = [['Görevlendirme', /görev/], ['Rapor', /rapor/], ['Tayin / Terhis', /tayin|terhis/]];
  let duzenlenen = null;

  kok.innerHTML = `<div class="mdSayilar"></div>
    <div class="mdUst"><input type="search" class="mdAra" placeholder="Ad, sicil veya neden ara" aria-label="Mevcut dışı personel ara"><button type="button" data-is="yazdir">Yazdır</button></div>
    <p class="mdDurum" role="status"></p><div class="mdKart"></div>`;
  const sayilar = q('.mdSayilar', kok), ara = q('.mdAra', kok), kart = q('.mdKart', kok), durum = q('.mdDurum', kok);

  const disindakiler = () => db.people.filter((p) => p.off).sort((a, b) => ((b.pasif || {}).t || 0) - ((a.pasif || {}).t || 0));
  const gorunenler = () => {
    const a = sade(ara.value).trim();
    return disindakiler().filter((p) => !a || sade([p.ad, p.rutbe, p.sicil, (p.pasif || {}).neden].join(' ')).includes(a));
  };

  function satir(p) {
    const b = p.pasif || {};
    const kim = `<td><b>${E(p.ad)}</b><small>${E(p.rutbe || '-')} · ${E(p.sicil)}</small></td>`;
    if (p.id === duzenlenen) {
      return `<tr data-pid="${E(p.id)}" class="mdDuzen">${kim}<td><input name="neden" list="mdNedenler" value="${E(b.neden || '')}" aria-label="Neden"></td>
        <td><input name="kim" value="${E(b.kim || '')}" aria-label="İşlemi yapan"></td>
        <td colspan="2"><input type="datetime-local" name="t" value="${alanTarihi(b.t)}" max="${alanTarihi(Date.now())}" aria-label="Ayrılış tarihi"></td>
        <td class="mdIs"><button type="button" class="p" data-is="kaydet">Kaydet</button><button type="button" data-is="vazgec">Vazgeç</button></td></tr>`;
    }
    return `<tr data-pid="${E(p.id)}">${kim}<td class="mdNeden">${E(String(b.neden || 'Kayıt yok').toLocaleUpperCase('tr'))}</td><td>${E(b.kim || 'Kayıt yok')}</td>
      <td>${tarih(b.t)}${b.duzelten ? `<small>Düzelten: ${E(b.duzelten)} · ${tarih(b.duzeltmeT)}</small>` : ''}</td><td>${sure(b.t)}</td>
      <td class="mdIs"><button type="button" data-is="duzenle">Düzenle</button><button type="button" data-is="aktif">Aktif et</button></td></tr>`;
  }

  function ciz() {
    const T = disindakiler(), L = gorunenler();
    if (!T.some((p) => p.id === duzenlenen)) duzenlenen = null;
    sayilar.innerHTML = [['Toplam', T.length]].concat(GRUP.map(([ad, re]) => [ad, T.filter((p) => re.test(sade((p.pasif || {}).neden))).length]))
      .map(([ad, n]) => `<div><small>${ad}</small><b>${n}</b></div>`).join('');
    kart.innerHTML = L.length
      ? `<table><thead><tr><th>Personel</th><th>Neden</th><th>İşlemi yapan</th><th>Ayrılış tarihi</th><th>Süre</th><th></th></tr></thead><tbody>${L.map(satir).join('')}</tbody></table>
         <datalist id="mdNedenler">${['GÖREVLENDİRME', 'RAPOR', 'İZİN', 'TAYİN', 'TERHİS'].map((n) => `<option value="${n}">`).join('')}</datalist>`
      : `<p class="mut">${T.length ? 'Aramaya uyan personel yok.' : 'Mevcut dışında personel yok.'}</p>`;
  }

  function kaydet(p, tr) {
    const neden = q('[name="neden"]', tr).value.trim().toLocaleUpperCase('tr'), kim = q('[name="kim"]', tr).value.trim();
    const alan = q('[name="t"]', tr).value, eski = p.pasif || {};
    // Tarih alanı dakikaya kadar gösterir: değiştirilmediyse eski zaman damgası korunur.
    const t = alan === alanTarihi(eski.t) ? eski.t : new Date(alan).getTime();
    if (!neden || !kim || !t) { durum.textContent = 'Neden, işlemi yapan ve tarih boş bırakılamaz.'; return; }
    if (t > Date.now()) { durum.textContent = 'Ayrılış tarihi ileri bir tarih olamaz.'; return; }
    const oncekiKisi = JSON.stringify(p);
    const g = p.pasifGecmis && p.pasifGecmis[p.pasifGecmis.length - 1];
    p.pasif = { neden, kim, t, duzelten: aktifAd(), duzeltmeT: Date.now() };
    if (g && !g.bitis) Object.assign(g, p.pasif);
    if (!save()) { Object.assign(p, JSON.parse(oncekiKisi)); durum.textContent = 'Kayıt yapılamadı.'; return; }
    duzenlenen = null;
    ciz();
    durum.textContent = p.ad + ' bilgileri düzeltildi.';
  }

  function yazdir() {
    const L = gorunenler();
    const html = `<!doctype html><meta charset="utf-8"><style>body{font:12px sans-serif;margin:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #555;padding:5px 7px;text-align:left}</style>
      <h2>Mevcut Dışı Personel Listesi</h2><p>${tarih(Date.now())} · ${L.length} kişi</p><table><tr><th>Personel</th><th>Rütbe</th><th>Sicil</th><th>Neden</th><th>İşlemi yapan</th><th>Ayrılış tarihi</th></tr>${L.map((p) => {
      const b = p.pasif || {};
      return `<tr><td>${E(p.ad)}</td><td>${E(p.rutbe || '-')}</td><td>${E(p.sicil)}</td><td>${E(b.neden || '-')}</td><td>${E(b.kim || '-')}</td><td>${tarih(b.t)}</td></tr>`;
    }).join('')}</table>`;
    // Diğer raporlarla aynı yazdırma yolu (masaüstü, iPhone ve Android köprüsü).
    window.MERGEN.yazdir(html).then((s) => { if (s && s.hata) durum.textContent = 'Yazdırılamadı: ' + s.hata; });
  }

  kok.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-is]');
    if (!b) return;
    if (b.dataset.is === 'yazdir') { yazdir(); return; }
    const tr = b.closest('tr'), p = db.people.find((x) => x.id === tr.dataset.pid);
    if (!p) return;
    durum.textContent = '';
    if (b.dataset.is === 'kaydet') { kaydet(p, tr); return; }
    if (b.dataset.is === 'aktif') q('#pl').onclick({ target: { dataset: { t: p.id } } });
    duzenlenen = b.dataset.is === 'duzenle' ? p.id : null;
    ciz();
  });
  ara.addEventListener('input', ciz);

  window.mgMevcutDisi = () => { duzenlenen = null; durum.textContent = ''; ara.value = ''; ciz(); };
})();
