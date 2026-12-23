/*
 * MERGEN – Eğitmen gözlemi, eğitim planı, şifreli yedek, değişiklik geçmişi, çöp kutusu ve raporlar ekranları.
 * index.html içindeki db, save, uid, E, TF, aktifAd, rutbeSirala, fotoAl, sifirOneri kullanılır.
 */
(function () {
  'use strict';
  const P = window.mgPlan, T = window.mgTalim, R = window.mgRapor, M = window.MERGEN;
  const q = (s, k) => (k || document).querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const silahAdi = (r) => (TF[r.tf] ? TF[r.tf].ad.split(' ')[0] : '-');
  const zaman = (t) => new Date(t).toLocaleString('tr-TR');
  const oku = () => { try { return JSON.parse(localStorage.getItem('atis_v1') || 'null') || { people: [], recs: [] }; } catch (e) { return { people: [], recs: [] }; } };

  /* ---------- Değişiklik geçmişi: her kayıttan önce eski ve yeni veri karşılaştırılır ---------- */
  const gunlukEkle = (x) => { db.log = (db.log || []).concat(Object.assign({ t: Date.now(), kim: aktifAd() }, x)).slice(-5000); };
  let islemAdi = null;
  window.mgKaydetmeden = () => {
    try { P.fark(oku(), db).forEach((x) => gunlukEkle(islemAdi ? Object.assign(x, { islem: islemAdi }) : x)); }
    catch (e) { console.error('Değişiklik geçmişi yazılamadı', e); }
  };

  /* ---------- Çöp kutusu ---------- */
  window.mgCopeAt = (kisi, kayitlar, tek) => {
    db.trash = db.trash || [];
    const c = { id: uid(), t: Date.now(), kim: aktifAd(), tek: !!tek, kisi: Object.assign({}, kisi), kayitlar: kayitlar.map((r) => Object.assign({}, r)) };
    if (!tek && db.plans && db.plans[kisi.id]) { c.plan = db.plans[kisi.id]; delete db.plans[kisi.id]; }
    db.trash.push(c);
    const ids = new Set(kayitlar.map((r) => r.id));
    db.recs = db.recs.filter((r) => !ids.has(r.id));
    if (!tek) db.people = db.people.filter((x) => x.id !== kisi.id);
    islemAdi = 'çöpe taşıma';
    try { return save(); } finally { islemAdi = null; }
  };
  window.mgKayitSil = (rid) => {
    const r = db.recs.find((x) => x.id === rid);
    if (!r || !confirm('Bu kayıt silinsin mi?\n\nKayıt çöp kutusuna taşınır; ' + P.COP_GUN + ' gün içinde Ayarlar > Çöp kutusu\'ndan geri alınabilir.')) return false;
    return window.mgCopeAt(db.people.find((x) => x.id === r.pid) || { id: r.pid, ad: '?', sicil: '?' }, [r], true);
  };
  const fotoSil = (c) => c.kayitlar.forEach((r) => { try { localStorage.removeItem('apats_foto_' + r.id); } catch (e) {} });
  const copOzeti = (c) => (c.tek ? `${c.kisi.ad} (${c.kisi.sicil}) · ${zaman(c.kayitlar[0].t)} atışı` : `${c.kisi.ad} (${c.kisi.sicil}) · personel ve ${c.kayitlar.length} kayıt`);
  function suresiDolanlariSil() {
    const dolan = P.suresiDolanlar(db, Date.now());
    if (!dolan.length) return;
    dolan.forEach((c) => { fotoSil(c); gunlukEkle({ kim: 'Sistem', tur: 'cop', islem: 'kalıcı silme (süre doldu)', hedef: c.id, ozet: copOzeti(c) }); });
    save();
  }

  /* ---------- Eğitmen gözlemi ---------- */
  const gozlemHTML = (eg) => `<fieldset class="mgGozlem"><legend>Eğitmen gözlemi: aksayan tüfeğe hakimiyet faktörleri</legend>
    ${T.FAKTORLER.map((f) => `<label><input type="checkbox" value="${f.k}"${eg && eg.includes(f.k) ? ' checked' : ''}> ${E(f.ad)}</label>`).join('')}
    <label class="yok"><input type="checkbox" value=""${eg && !eg.length ? ' checked' : ''}> Atıcıyı gözledim, aksayan faktör yok</label>
    <p class="mut">Hiçbiri işaretlenmezse bu atış "gözlenmedi" sayılır. Uygulama kendisi teşhis koymaz.</p></fieldset>`;
  const gozlemOku = (kok) => {
    const s = [...kok.querySelectorAll('.mgGozlem input:checked')].map((i) => i.value);
    return s.length ? s.filter(Boolean) : undefined;
  };
  document.addEventListener('change', (e) => {
    const k = e.target.closest && e.target.closest('.mgGozlem');
    if (!k || !e.target.checked) return;
    k.querySelectorAll('input').forEach((i) => { if (i !== e.target && (!e.target.value || !i.value)) i.checked = false; });
  });
  window.mgKayitEk = () => {
    const sf = q('#sf'), ek = {};
    if (!sf) return ek;
    const eg = gozlemOku(sf), sn = (q('#mgSn', sf) || {}).value;
    if (eg) { ek.eg = eg; ek.egKim = aktifAd(); }
    if (sn && sn.trim()) ek.sn = sn.trim().toLocaleUpperCase('tr');
    return ek;
  };
  const kayitFormuEki = () => {
    const sf = q('#sf'), dugme = q('#fk');
    if (!sf || !dugme || q('.mgGozlem', sf)) return;
    const d = el('div', null, `<label for="mgSn">Silah seri no (isteğe bağlı)</label><input id="mgSn" maxlength="40">${gozlemHTML()}`);
    sf.insertBefore(d, dugme);
  };
  const run0 = run;
  run = function () { const v = run0.apply(this, arguments); try { kayitFormuEki(); } catch (e) { console.error('Gözlem alanı', e); } return v; };

  // Kaydedilen atış bir plan adımını tamamladıysa bildir.
  document.addEventListener('click', (e) => {
    if (!e.target || e.target.id !== 'fk') return;
    const once = db.recs.length;
    setTimeout(() => {
      if (db.recs.length <= once) return;
      const r = db.recs[db.recs.length - 1], plan = db.plans && db.plans[r.pid];
      if (!plan) return;
      const D = P.planDurum(plan, db.recs.filter((x) => x.pid === r.pid));
      const biten = D.find((d) => d.tamamT === r.t);
      if (biten) q('#msg').textContent += ' Eğitim planında "' + T.HARITA[biten.k].ad + '" adımı tamamlandı.';
    }, 0);
  }, true);

  function pencere(baslik, govde, genis) {
    const o = el('div', 'ekArka mgPencere', `<div class="ekKutu" role="dialog" aria-label="${E(baslik)}"${genis ? ' style="max-width:760px"' : ''}><h2>${E(baslik)}</h2>${govde}</div>`);
    o.onclick = (e) => { if (e.target === o) o.remove(); };
    document.body.appendChild(o);
    return o;
  }

  window.mgGozlemDuzenle = (rid) => {
    const r = db.recs.find((x) => x.id === rid);
    if (!r) return;
    const p = db.people.find((x) => x.id === r.pid);
    const o = pencere('Gözlemi düzenle', `<p class="mut">${E(p ? p.ad : '?')} · ${zaman(r.t)}</p><label>Silah seri no (isteğe bağlı)</label><input class="sn" maxlength="40" value="${E(r.sn || '')}">${gozlemHTML(r.eg)}<div class="ekDug"><button class="v">Vazgeç</button><button class="p k">Kaydet</button></div>`);
    q('.v', o).onclick = () => o.remove();
    q('.k', o).onclick = () => {
      const eg = gozlemOku(o), sn = q('.sn', o).value.trim().toLocaleUpperCase('tr');
      if (eg) { if (JSON.stringify(eg) !== JSON.stringify(r.eg)) r.egKim = aktifAd(); r.eg = eg; } else { delete r.eg; delete r.egKim; }
      if (sn) r.sn = sn; else delete r.sn;
      if (!save()) { alert('Kaydedilemedi.'); return; }
      o.remove(); rk();
    };
  };

  /* ---------- Yazdırma, PDF, Excel ---------- */
  async function cikti(tur, model, durum) {
    const yaz = (t) => { if (durum) durum.textContent = t; };
    yaz('Rapor hazırlanıyor, lütfen bekleyin…');
    try {
      let s;
      if (tur === 'xlsx') s = await M.xlsx(R.sayfalar(model, aktifAd()), model.ad);
      else if (tur === 'pdf') s = await M.pdf(R.html(model, aktifAd()), model.ad);
      else s = await M.yazdir(R.html(model, aktifAd()));
      if (s.hata) yaz('Rapor oluşturulamadı: ' + s.hata);
      else if (s.iptal) yaz('');
      else yaz(tur === 'yazdir' ? 'Yazdırma penceresi açıldı.' : 'Rapor kaydedildi: ' + s.yol);
    } catch (e) { yaz('Rapor oluşturulamadı.'); console.error(e); }
  }

  /* ---------- Personel profili: faktörler, gelişim ve eğitim planı ---------- */
  function profilHTML(pid) {
    const L = db.recs.filter((r) => r.pid === pid), F = P.faktorOzeti(L), plan = db.plans && db.plans[pid];
    const enCok = F.liste.length ? F.liste[0].n : 1;
    const faktor = F.liste.length ? `<ul class="mgFaktor">${F.liste.map((x) => `<li><span>${E(T.HARITA[x.k].ad)}</span><i><b style="width:${Math.round(100 * x.n / enCok)}%"></b></i><em>${x.n}/${F.gozlenen}${x.n >= 2 ? ' · tekrar ediyor' : ''}</em></li>`).join('')}</ul>`
      : `<p class="mut">${F.gozlenen ? F.gozlenen + ' gözlemde aksayan faktör işaretlenmedi.' : 'Henüz eğitmen gözlemi yok. Analizi kaydederken veya Kayıtlar > Gözlem düğmesiyle işaretleyin.'}</p>`;
    let planH;
    if (plan && plan.adimlar.length) {
      const D = P.planDurum(plan, L);
      planH = `<ol class="mgPlan">${D.map((d) => `<li class="${d.durum}"><b>${E(T.HARITA[d.k].ad)}</b><span class="mgDurum">${E(R.adimDurumu(d))}</span><small>Hedef: ${E(R.olcutYaz(d.olcut))}</small><details${d.durum === 'suruyor' ? ' open' : ''}><summary>Doğru uygulanışı (talimname)</summary>${T.HARITA[d.k].metin.map((m) => `<p>${E(m)}</p>`).join('')}</details></li>`).join('')}</ol>
        <div class="mgDugmeler"><button data-mg="duzenle">Planı düzenle</button><button data-mg="yazdir">Planı yazdır</button><button data-mg="pdf">Planı PDF kaydet</button><button data-mg="plansil">Planı kaldır</button></div>`;
    } else {
      planH = `<p class="mut">Plan yok.${F.liste.length ? ' En sık işaretlenen faktörden başlayan bir plan oluşturabilirsiniz.' : ''}</p><div class="mgDugmeler">${F.liste.length ? '<button class="p" data-mg="olustur">Eğitim planı oluştur</button>' : ''}<button data-mg="duzenle">Elle plan hazırla</button></div>`;
    }
    return `<h3>Gelişim</h3>${R.grafik(L, db.cfg.spread) || '<p class="mut">Grafik için en az iki kayıt gerekir.</p>'}
      <h3>Eğitmenin işaretlediği faktörler</h3>${faktor}<h3>Kişiye özel eğitim planı</h3>${planH}<p class="mut mgDurumYazi" role="status"></p>`;
  }

  function planDuzenle(pid, bitince) {
    const L = db.recs.filter((r) => r.pid === pid);
    const eski = db.plans && db.plans[pid];
    const durumlar = eski ? P.planDurum(eski, L) : [];
    let A = eski ? eski.adimlar.map((a, i) => Object.assign({}, a, { olcut: Object.assign({}, a.olcut), bitti: durumlar[i].durum === 'tamam', bittiT: durumlar[i].tamamT })) : [];
    const o = pencere('Eğitim planını düzenle', '<div class="mgAdimlar"></div><button class="ekle">+ Adım ekle</button><p class="mut" role="status"></p><div class="ekDug"><button class="v">Vazgeç</button><button class="p k">Planı kaydet</button></div>', true);
    const kutu = q('.mgAdimlar', o);
    const ciz = () => {
      kutu.innerHTML = A.map((a, i) => `<div class="mgAdim" data-i="${i}"><b>${i + 1}. adım</b>
        <label>Faktör<select class="f">${T.FAKTORLER.map((f) => `<option value="${f.k}"${f.k === a.k ? ' selected' : ''}>${E(f.ad)}</option>`).join('')}</select></label>
        <label>Ölçüt<select class="tur"><option value="tekrar"${a.olcut.tur !== 'yayilim' ? ' selected' : ''}>Faktör işaretlenmeyecek</option><option value="yayilim"${a.olcut.tur === 'yayilim' ? ' selected' : ''}>Yayılım eşiği</option></select></label>
        <label>Art arda kayıt<input class="n" type="number" min="1" max="20" value="${a.olcut.n}"></label>
        <label${a.olcut.tur === 'yayilim' ? '' : ' hidden'}>En çok yayılım (cm)<input class="cm" type="number" step="0.1" min="0.1" value="${a.olcut.cm || db.cfg.spread}"></label>
        <label class="satir"><input type="checkbox" class="b"${a.bitti ? ' checked' : ''}> Tamamlandı</label>
        <span><button class="yu" aria-label="Yukarı"${i ? '' : ' disabled'}>↑</button><button class="as" aria-label="Aşağı"${i < A.length - 1 ? '' : ' disabled'}>↓</button><button class="cik">Çıkar</button></span></div>`).join('') || '<p class="mut">Planda adım yok.</p>';
    };
    const topla = () => kutu.querySelectorAll('.mgAdim').forEach((d) => {
      const a = A[+d.dataset.i];
      a.k = q('.f', d).value;
      a.olcut = { tur: q('.tur', d).value, n: Math.max(1, Math.min(20, Math.round(+q('.n', d).value) || 3)) };
      if (a.olcut.tur === 'yayilim') a.olcut.cm = +q('.cm', d).value > 0 ? +q('.cm', d).value : db.cfg.spread;
      a.bitti = q('.b', d).checked;
    });
    ciz();
    kutu.onchange = () => { topla(); ciz(); };
    kutu.onclick = (e) => {
      const d = e.target.closest('.mgAdim');
      if (!d || e.target.tagName !== 'BUTTON') return;
      topla();
      const i = +d.dataset.i;
      if (e.target.classList.contains('cik')) A.splice(i, 1);
      else { const j = e.target.classList.contains('yu') ? i - 1 : i + 1; [A[i], A[j]] = [A[j], A[i]]; }
      ciz();
    };
    q('.ekle', o).onclick = () => { topla(); const bos = T.FAKTORLER.find((f) => !A.some((a) => a.k === f.k)) || T.FAKTORLER[0]; A.push({ k: bos.k, olcut: P.varsayilanOlcut() }); ciz(); };
    q('.v', o).onclick = () => o.remove();
    q('.k', o).onclick = () => {
      topla();
      db.plans = db.plans || {};
      const simdi = Date.now();
      if (!A.length) delete db.plans[pid];
      else db.plans[pid] = {
        t: eski ? eski.t : simdi, kim: aktifAd(),
        adimlar: A.map((a) => {
          const out = { k: a.k, olcut: a.olcut };
          // Tamamlanmış adım sonradan yapılan düzenlemeyle geri açılmaz; işaret kaldırılırsa yeniden değerlendirilir.
          if (a.bitti) { if (a.elle) out.elle = a.elle; else if (a.bittiT) out.tamam = a.bittiT; else out.elle = simdi; }
          return out;
        })
      };
      if (!save()) { alert('Kaydedilemedi.'); return; }
      o.remove(); bitince();
    };
  }

  function profilBagla(kutu, pid) {
    const ciz = () => { kutu.innerHTML = profilHTML(pid); };
    kutu.onclick = (e) => {
      const is = e.target.dataset && e.target.dataset.mg;
      if (!is) return;
      if (is === 'olustur') {
        db.plans = db.plans || {};
        db.plans[pid] = Object.assign(P.planOlustur(db.recs.filter((r) => r.pid === pid), Date.now()), { kim: aktifAd() });
        if (save()) ciz();
      } else if (is === 'duzenle') planDuzenle(pid, ciz);
      else if (is === 'plansil') { if (confirm('Eğitim planı kaldırılsın mı?')) { delete db.plans[pid]; if (save()) ciz(); } }
      else cikti(is, R.planRaporu(db, pid), q('.mgDurumYazi', kutu));
    };
    ciz();
  }

  const pencere0 = personelPencere;
  personelPencere = function (pid) {
    pencere0(pid);
    const hepsi = document.querySelectorAll('.kpKutu'), k = hepsi[hepsi.length - 1];
    if (!k || !db.people.some((p) => p.id === pid)) return;
    const d = el('div', 'mgProfil');
    k.insertBefore(d, q('h3', k));
    profilBagla(d, pid);
  };

  /* ---------- Ayarlar: çöp kutusu ve değişiklik geçmişi ---------- */
  const ISLEM = { ekleme: 'Ekleme', duzenleme: 'Düzenleme', silme: 'Silme' };
  const TUR = { kayit: 'Atış kaydı', personel: 'Personel', plan: 'Eğitim planı', ayar: 'Ayar', cop: 'Çöp kutusu', yedek: 'Yedek' };
  const anaYonetici = () => !!(window.__apatsAktif && window.__apatsAktif.main);
  const copKart = el('div', 'card'), gunlukKart = el('div', 'card');
  copKart.id = 'mgCop'; gunlukKart.id = 'mgGunluk';
  q('#v-s').append(copKart, gunlukKart);
  function ayarCiz() {
    const C = (db.trash || []).slice().reverse();
    copKart.innerHTML = `<b>Çöp kutusu</b><p class="mut">Silinen kayıtlar ${P.COP_GUN} gün bekler, sonra fotoğraflarıyla birlikte kalıcı olarak silinir.</p>` +
      (C.length ? `<ul>${C.map((c) => `<li><div><b>${E(copOzeti(c))}</b><span>${zaman(c.t)} · silen: ${E(c.kim)}</span></div><div class="r"><button data-al="${c.id}">Geri al</button>${anaYonetici() ? `<button data-x="${c.id}">Kalıcı sil</button>` : ''}</div></li>`).join('')}</ul>` : '<p class="mut">Çöp kutusu boş.</p>');
    const G = (db.log || []).slice(-200).reverse();
    gunlukKart.innerHTML = `<details><summary><b>Değişiklik geçmişi</b> (${(db.log || []).length} işlem)</summary>` +
      (G.length ? `<div class="mgTablo"><table><thead><tr><th>Tarih</th><th>Hesap</th><th>İşlem</th><th>Konu</th></tr></thead><tbody>${G.map((x) => `<tr><td>${zaman(x.t)}</td><td>${E(x.kim)}</td><td>${E((TUR[x.tur] || x.tur) + ': ' + (ISLEM[x.islem] || x.islem))}</td><td>${E(x.ozet)}</td></tr>`).join('')}</tbody></table></div>${(db.log || []).length > 200 ? '<p class="mut">Son 200 işlem gösteriliyor.</p>' : ''}` : '<p class="mut">Henüz işlem yok.</p>') + '</details>';
  }
  copKart.onclick = (e) => {
    const al = e.target.dataset.al, x = e.target.dataset.x;
    if (al) {
      islemAdi = 'geri alma';
      try { if (P.coptenAl(db, al)) save(); } finally { islemAdi = null; }
      ayarCiz();
    } else if (x && anaYonetici()) {
      const c = db.trash.find((i) => i.id === x);
      if (!c || !confirm(copOzeti(c) + '\n\nKalıcı olarak silinsin mi? Bu işlem geri alınamaz.')) return;
      fotoSil(c);
      db.trash = db.trash.filter((i) => i !== c);
      gunlukEkle({ tur: 'cop', islem: 'kalıcı silme', hedef: c.id, ozet: copOzeti(c) });
      save(); ayarCiz();
    }
  };
  window.mgAyarlar = ayarCiz;

  /* ---------- Raporlar ---------- */
  const sec = q('#v-r');
  const yerelGun = R.gunAnahtari;
  const dugmeler = (ad) => `<div class="mgDugmeler"><button class="p" data-r="${ad}" data-t="pdf">PDF kaydet</button><button data-r="${ad}" data-t="xlsx">Excel kaydet</button><button data-r="${ad}" data-t="yazdir">Yazdır</button></div>`;
  window.mgRaporlar = () => {
    const kisiler = rutbeSirala(db.people, (p) => p.rutbe, (p) => p.ad);
    const gunler = [...new Set(db.recs.map((r) => yerelGun(r.t)))].sort().reverse();
    sec.innerHTML = `<div class="card"><h2>Personel atış raporu</h2><p class="mut">Gelişim, işaretlenen faktörler, plan durumu ve tüm atışlar.</p><label for="mgRk">Personel</label><select id="mgRk">${kisiler.map((p) => `<option value="${p.id}">${E(p.ad)} (${E(p.sicil)})</option>`).join('') || '<option value="">Personel yok</option>'}</select>${dugmeler('personel')}</div>
      <div class="card"><h2>Atış günü raporu</h2><p class="mut">Seçilen gün atış yapan herkes, fotoğraflarıyla.</p><label for="mgRg">Atış günü</label><select id="mgRg">${gunler.map((g) => `<option value="${g}">${g.split('-').reverse().join('.')}</option>`).join('') || '<option value="">Kayıt yok</option>'}</select>${dugmeler('gun')}</div>
      <div class="card"><h2>Birlik özeti</h2><p class="mut">Dönem ortalamaları, sıfırlama gereken silahlar, gelişen ve geride kalan personel.</p><div class="mgAlanlar"><div><label for="mgR0">Başlangıç</label><input id="mgR0" type="date" value="${yerelGun(Date.now() - 90 * 86400000)}"></div><div><label for="mgR1">Bitiş</label><input id="mgR1" type="date" value="${yerelGun(Date.now())}"></div></div>${dugmeler('birlik')}</div>
      <p class="mut" id="mgRd" role="status"></p>`;
  };
  sec.onclick = (e) => {
    const ad = e.target.dataset.r, tur = e.target.dataset.t;
    if (!ad) return;
    const durum = q('#mgRd');
    let m;
    if (ad === 'personel') {
      const pid = q('#mgRk').value;
      if (!pid) { durum.textContent = 'Önce personel ekleyin.'; return; }
      m = R.personelRaporu(db, pid, fotoAl, silahAdi);
    } else if (ad === 'gun') {
      const g = q('#mgRg').value;
      if (!g) { durum.textContent = 'Önce en az bir atış kaydı girin.'; return; }
      m = R.gunRaporu(db, g, fotoAl, silahAdi);
    } else {
      const t0 = new Date(q('#mgR0').value + 'T00:00:00').getTime(), t1 = new Date(q('#mgR1').value + 'T23:59:59.999').getTime();
      if (!(t0 <= t1)) { durum.textContent = 'Geçerli bir tarih aralığı girin.'; return; }
      m = R.birlikRaporu(db, t0, t1, silahAdi, (r) => (r.tf === (db.cfg.tf || '55') ? sifirOneri(+r.cx, +r.cy) : ''));
    }
    cikti(tur, m, durum);
  };

  /* ---------- Şifreli yedek ---------- */
  window.mgYedekOlustur = async (p1, p2, durum) => {
    if (p1.length < 8 || !/\p{L}/u.test(p1) || !/\d/.test(p1)) { durum.textContent = 'Yedek parolası en az 8 karakter olmalı, harf ve rakam içermeli.'; return false; }
    if (p1 !== p2) { durum.textContent = 'Parola ile tekrarı uyuşmuyor.'; return false; }
    durum.textContent = 'Yedek hazırlanıyor, lütfen bekleyin…';
    gunlukEkle({ tur: 'yedek', islem: 'yedek alma', hedef: '', ozet: 'Şifreli tam yedek' });
    save();
    const s = await M.yedekOlustur(p1);
    durum.textContent = s.hata ? 'Yedek oluşturulamadı: ' + s.hata : s.iptal ? 'Yedek alma iptal edildi.' : 'Yedek dosyası oluşturuldu ve doğrulandı: ' + s.yol;
    return !s.hata && !s.iptal;
  };
  window.mgGeriYukle = async (dosya, parola, durum, yazmaIzni) => {
    if (!dosya) { durum.textContent = 'Önce yedek dosyasını seçin.'; return; }
    durum.textContent = 'Yedek doğrulanıyor…';
    const yol = M.dosyaYolu(dosya);
    const s = await M.yedekDogrula(yol, parola);
    if (s.hata) { durum.textContent = s.hata; return; }
    const o = s.ozet;
    const icerik = `${o.hesap} hesap, ${o.personel} personel, ${o.kayit} atış kaydı` + (s.tur === 'sifreli' ? `, ${o.foto} fotoğraf${o.talimname ? ', talimname' : ''}` : ' (eski biçim: fotoğraf ve talimname içermez)');
    if (!yazmaIzni() || !confirm('Yedek doğrulandı: ' + icerik + '.\n\nBu cihazdaki mevcut veriler yedekteki verilerle değiştirilecek. Devam edilsin mi?')) { durum.textContent = 'Geri yükleme iptal edildi.'; return; }
    const y = await M.yedekYukle(yol, parola, aktifAd());
    if (y.hata) { durum.textContent = y.hata; return; }
    try { sessionStorage.removeItem('apats_oturum_v1'); } catch (e) {}
    durum.textContent = 'Yedek geri yüklendi. Sayfa yeniden yüklenecek.';
    setTimeout(() => location.reload(), 900);
  };

  suresiDolanlariSil();
})();
