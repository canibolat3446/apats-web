/*
 * MERGEN – Raporlar. Her rapor tek bir modelden üretilir; aynı model hem PDF/yazdırma (HTML)
 * hem Excel sayfasına çevrilir. Model:
 * { ad, baslik, bilgi:[[etiket,değer]], bolumler:[{baslik, not, grafik(svg), bas:[], satirlar:[[..]]}] }
 * Hücre metin, sayı veya { foto:'data:image/...' } olabilir.
 */
(function (g) {
  'use strict';
  const P = typeof module !== 'undefined' && module.exports ? require('./plan') : g.mgPlan;
  const T = typeof module !== 'undefined' && module.exports ? require('./talim') : g.mgTalim;
  const SONUC = { 1: 'Başarılı', 2: 'Sıfırlama gerekli', 3: 'Dağınık' };
  const EGILIM = { gelisen: 'Gelişiyor', gerileyen: 'Geriliyor', duragan: 'Durağan' };
  const E = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const s1 = (v) => (Number.isFinite(+v) ? (+v).toFixed(1).replace('.', ',') : '-');
  const tarih = (t) => new Date(t).toLocaleDateString('tr-TR');
  const saat = (t) => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  const merkez = (r) => `${s1(Math.abs(r.cx))} cm ${r.cx < 0 ? 'sol' : 'sağ'}, ${s1(Math.abs(r.cy))} cm ${r.cy < 0 ? 'aşağı' : 'yukarı'}`;
  const gozlem = (r) => (Array.isArray(r.eg) ? (r.eg.length ? r.eg.map((k) => (T.HARITA[k] || {}).ad || k).join('; ') : 'Aksayan yok') : '-');
  const olcutYaz = (o) => (o.tur === 'yayilim'
    ? `Art arda ${o.n} kayıtta yayılım en çok ${String(o.cm).replace('.', ',')} cm`
    : `Art arda ${o.n} gözlemde işaretlenmemesi`);
  const DURUM = { tamam: 'Tamamlandı', suruyor: 'Aktif', bekliyor: 'Sırada' };
  const CALISMA = { yeterli: 'Yeterli', gelisiyor: 'Gelişiyor', yetersiz: 'Yetersiz' };
  const DEGERLENDIRME = { cok_iyi: 'Çok iyi', iyi: 'İyi', yeterli: 'Yeterli' };
  const adimDurumu = (d) => (d.durum === 'tamam' ? `Tamamlandı (${tarih(d.tamamT)}${d.elleMi ? ', eğitmen onayı' : ''})`
    : DURUM[d.durum]);
  const onayYaz = (d) => (d.onay ? [DEGERLENDIRME[d.onay.degerlendirme], d.onay.not, d.onay.kim].filter(Boolean).join(' · ') : d.durum === 'tamam' ? 'Atış ölçütüyle' : '-');

  // Yayılım ve grup merkezi sapmasının kayıttan kayda değişimi.
  function grafik(R, sinir) {
    const S = R.slice().sort((a, b) => a.t - b.t).slice(-20);
    if (S.length < 2) return '';
    const sp = S.map((r) => +r.sp), sa = S.map(P.sapma);
    const mx = Math.ceil(Math.max(sinir * 1.3, ...sp, ...sa)), W = 600, H = 170, L = 34, B = 20;
    const X = (i) => L + i * (W - L - 8) / (S.length - 1), Y = (v) => 8 + (1 - v / mx) * (H - 8 - B);
    const cizgi = (a, renk, ek) => `<polyline fill="none" stroke="${renk}" stroke-width="2" ${ek} points="${a.map((v, i) => X(i).toFixed(1) + ',' + Y(v).toFixed(1)).join(' ')}"/>` +
      a.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" fill="${renk}"/>`).join('');
    const izgara = [0, mx / 2, mx].map((v) => `<line x1="${L}" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" stroke="#8886" stroke-width="1"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#888">${s1(v)}</text>`).join('');
    return `<svg class="mgGrafik" viewBox="0 0 ${W} ${H}" role="img" aria-label="Yayılım ve sapma gelişimi">${izgara}` +
      `<line x1="${L}" x2="${W - 8}" y1="${Y(sinir)}" y2="${Y(sinir)}" stroke="#c0392b" stroke-dasharray="5 4"/>` +
      cizgi(sp, '#2e7dd1', '') + cizgi(sa, '#d98a1c', 'stroke-dasharray="7 3"') +
      `<text x="${L}" y="${H - 4}" font-size="11" fill="#888">${tarih(S[0].t)}</text><text x="${W - 8}" y="${H - 4}" font-size="11" text-anchor="end" fill="#888">${tarih(S[S.length - 1].t)}</text></svg>` +
      `<p class="mgLejant"><span style="color:#2e7dd1">● Yayılım (grup çapı, cm)</span> <span style="color:#d98a1c">● Sapma (grup merkezinin uzaklığı, cm)</span> <span style="color:#c0392b">┄ Grup çapı sınırı ${s1(sinir)} cm</span></p>`;
  }

  function planBolumu(db, pid, metinli) {
    const plan = db.plans && db.plans[pid];
    if (!plan || !plan.adimlar.length) return [{ baslik: 'Eğitim planı', not: 'Bu personel için eğitim planı oluşturulmadı.' }];
    const R = db.recs.filter((r) => r.pid === pid), D = P.planDurum(plan, R);
    const out = [{
      baslik: 'Eğitim planı (' + tarih(plan.t) + (plan.kim ? ', ' + plan.kim : '') + ')',
      bas: ['Adım', 'Faktör', 'Atış ölçütü', 'Durum', 'Çalışma', 'Değerlendirme'],
      satirlar: D.map((d, i) => [i + 1, T.HARITA[d.k].ad, olcutYaz(d.olcut), adimDurumu(d), (plan.adimlar[i].calismalar || []).length, onayYaz(d)])
    }];
    const C = [];
    plan.adimlar.forEach((a, i) => (a.calismalar || []).forEach((c) => C.push({ c, i, k: a.k })));
    if (C.length) out.push({
      baslik: 'Yaptırılan çalışmalar', bas: ['Tarih', 'Adım', 'Sonuç', 'Eğitmen notu', 'Eğitmen'],
      satirlar: C.sort((x, y) => x.c.t - y.c.t).map((x) => [tarih(x.c.t), `${x.i + 1}. ${T.HARITA[x.k].ad}`, CALISMA[x.c.sonuc] || '-', x.c.not || '-', x.c.kim || '-'])
    });
    if (metinli) D.forEach((d, i) => out.push({
      baslik: `${i + 1}. adım: ${T.HARITA[d.k].ad} (doğru uygulanışı)`,
      bas: [], satirlar: T.HARITA[d.k].metin.map((m) => [m])
    }));
    return out;
  }

  const kisiBilgi = (p) => [['Adı soyadı', p.ad], ['Rütbesi', p.rutbe || '-'], ['Sicil', p.sicil || '-']];

  function planRaporu(db, pid) {
    const p = db.people.find((x) => x.id === pid);
    return { ad: 'Egitim_plani_' + p.sicil, baslik: 'Kişiye Özel Eğitim Planı', bilgi: kisiBilgi(p).concat([['Kaynak', T.KAYNAK]]), bolumler: planBolumu(db, pid, true) };
  }

  const kagit = () => (typeof module !== 'undefined' && module.exports ? require('./kagit.js') : g.mgKagit);
  const hedef = (r) => kagit().ciz(r.P, { tf: r.tf, merkez: [r.cx, r.cy] });
  // Tablo hücresi: vuruş konumu kayıtlıysa kâğıt çizilir (Excel'de fotoğraf kalır).
  function hedefHucre(r, fotoAl) {
    const f = fotoAl(r.id), c = {};
    if (f) c.foto = f;
    if (Array.isArray(r.P) && r.P.length) c.svg = hedef(r);
    return c.foto || c.svg ? c : '-';
  }
  function sonHedefler(R) {
    const L = R.filter((r) => Array.isArray(r.P) && r.P.length).slice(-4);
    return L.length ? `<div class="hedefler">${L.map((r) => `<figure>${hedef(r)}<figcaption>${tarih(r.t)} · ${s1(+r.sp)} cm</figcaption></figure>`).join('')}</div>` : '';
  }

  function personelRaporu(db, pid, fotoAl, silahAdi) {
    const p = db.people.find((x) => x.id === pid);
    const R = db.recs.filter((r) => r.pid === pid).sort((a, b) => a.t - b.t);
    const say = (d) => R.filter((r) => r.d === d).length;
    const F = P.faktorOzeti(R);
    const ortalama = (f) => (R.length ? s1(R.reduce((a, r) => a + f(r), 0) / R.length) + ' cm' : '-');
    return {
      ad: 'Personel_atis_raporu_' + p.sicil, baslik: 'Personel Atış Raporu',
      bilgi: kisiBilgi(p).concat([
        ['Toplam atış analizi', `${R.length} (${say(1)} başarılı, ${say(2)} sıfırlama gerekli, ${say(3)} dağınık)`],
        ['Ortalama yayılım', ortalama((r) => +r.sp)], ['Ortalama sapma', ortalama(P.sapma)],
        ['Genel eğilim', EGILIM[P.egilim(R)] || 'Yeterli kayıt yok']
      ]),
      bilgiBaslik: 'Personel bilgileri',
      bolumler: [
        ...(sonHedefler(R) ? [{ baslik: 'Son atış hedefleri', grafik: sonHedefler(R) }] : []),
        {
          baslik: 'Atış kayıtları', bas: ['Tarih', 'Silah', 'Sonuç', 'Grup çapı (cm)', 'Grup merkezi', 'Eğitmen gözlemi', 'Gözleyen'],
          satirlar: R.map((r) => [tarih(r.t) + ' ' + saat(r.t), silahAdi(r), SONUC[r.d] || '-', +(+r.sp).toFixed(1), merkez(r), gozlem(r), r.egKim || '-'])
        },
        { baslik: 'Eğitmen değerlendirmesi', kutu: 18 },
        { baslik: 'Gelişim', sayfaBasi: true, grafik: grafik(R, db.cfg.spread), not: R.length < 2 ? 'Grafik için en az iki kayıt gerekir.' : '' },
        { baslik: `Eğitmenin işaretlediği faktörler (${F.gozlenen} gözlem)`, bas: F.liste.length ? ['Faktör', 'İşaretlenme'] : [], satirlar: F.liste.map((x) => [T.HARITA[x.k].ad, x.n]), not: F.liste.length ? '' : 'İşaretlenmiş faktör yok.' },
        ...planBolumu(db, pid, false)
      ]
    };
  }

  // gun: 'YYYY-AA-GG' (yerel tarih)
  const gunAnahtari = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  function gunRaporu(db, gun, fotoAl, silahAdi) {
    const R = db.recs.filter((r) => gunAnahtari(r.t) === gun).sort((a, b) => a.t - b.t);
    const kisiler = db.people.filter((p) => R.some((r) => r.pid === p.id));
    const say = (d) => R.filter((r) => r.d === d).length;
    const g1 = gun.split('-').reverse().join('.');
    return {
      ad: 'Atis_gunu_raporu_' + gun, baslik: 'Atış Günü Raporu',
      bilgi: [['Atış günü', g1], ['Katılan personel', kisiler.length], ['Analiz sayısı', `${R.length} (${say(1)} başarılı, ${say(2)} sıfırlama gerekli, ${say(3)} dağınık)`]],
      bilgiBaslik: 'Genel bilgiler',
      bolumler: [
        {
          baslik: 'Personel atış sonuçları',
          bas: ['S. No', 'Personel', 'Hedef', 'Saat', 'Silah', 'Sonuç', 'Grup çapı (cm)', 'Grup merkezi', 'Eğitmen gözlemi'],
          satirlar: R.map((r, i) => {
            const p = kisiler.find((x) => x.id === r.pid) || { ad: '?', rutbe: '', sicil: '?' };
            return [i + 1, `${p.rutbe || ''} ${p.ad} (${p.sicil})`.trim(), hedefHucre(r, fotoAl), saat(r.t), silahAdi(r), SONUC[r.d] || '-', +(+r.sp).toFixed(1), merkez(r), gozlem(r)];
          })
        },
        { baslik: 'Açıklamalar', kutu: 24 }
      ]
    };
  }

  function birlikRaporu(db, t0, t1, silahAdi, sifirOneri) {
    const o = P.birlikOzeti(db.people, db.recs, t0, t1, db.cfg.spread);
    const yuzde = (a, b) => (b ? '%' + Math.round(100 * a / b) : '-');
    const kisiSatiri = (x) => [x.kisi.rutbe || '-', x.kisi.ad, x.kisi.sicil, x.atis, yuzde(x.basarili, x.atis), +x.yayilim.toFixed(1), +x.sapma.toFixed(1), EGILIM[x.egilim] || '-'];
    const bas = ['Rütbe', 'Adı soyadı', 'Sicil', 'Atış', 'Başarı', 'Ort. yayılım (cm)', 'Ort. sapma (cm)', 'Eğilim'];
    const liste = (baslik, L, bosNot) => ({ baslik, bas: L.length ? bas : [], satirlar: L.map(kisiSatiri), not: L.length ? '' : bosNot });
    return {
      ad: 'Birlik_ozeti_' + gunAnahtari(t0) + '_' + gunAnahtari(t1), baslik: 'Birlik Atış Özeti',
      bilgi: [
        ['Dönem', tarih(t0) + ' - ' + tarih(t1)], ['Atış yapan personel', o.kisiler.length],
        ['Analiz sayısı', `${o.toplam} (${o.basarili} başarılı, ${o.sifirlamaSayisi} sıfırlama gerekli, ${o.daginik} dağınık)`],
        ['Başarı oranı', yuzde(o.basarili, o.toplam)],
        ['Ortalama yayılım', o.toplam ? s1(o.yayilim) + ' cm' : '-'], ['Ortalama sapma', o.toplam ? s1(o.sapma) + ' cm' : '-']
      ],
      bilgiBaslik: 'Dönem bilgileri',
      bolumler: [
        liste('Personel durum çizelgesi', o.kisiler, 'Bu dönemde kayıt yok.'),
        {
          baslik: 'Sıfırlama gereken silahlar', not: o.sifirlama.length ? 'Silahın dönemdeki son atışı esas alınır.' : 'Dönem sonunda sıfırlama bekleyen silah yok.',
          bas: o.sifirlama.length ? ['Silah', 'Seri no', 'Kullanan', 'Sicil', 'Tarih', 'Yapılacak düzeltme'] : [],
          satirlar: o.sifirlama.map((x) => [silahAdi(x.r), x.r.sn || '-', x.kisi.ad, x.kisi.sicil, tarih(x.r.t), x.r.fx || sifirOneri(x.r) || '-'])
        },
        liste('Gelişen personel', o.gelisen, 'Dönemde belirgin gelişme gösteren yok.'),
        liste(`Geride kalan personel (gerileyen veya ortalaması ${s1(db.cfg.spread)} cm sınırının üstünde)`, o.geride, 'Geride kalan yok.'),
        { baslik: `En sık işaretlenen faktörler (${o.faktorler.gozlenen} gözlem)`, bas: o.faktorler.liste.length ? ['Faktör', 'İşaretlenme'] : [], satirlar: o.faktorler.liste.map((x) => [T.HARITA[x.k].ad, x.n]), not: o.faktorler.liste.length ? '' : 'İşaretlenmiş faktör yok.' },
        {
          baslik: 'Sonuç ve kanaat',
          metin: [`${tarih(t0)} - ${tarih(t1)} tarihleri arasında ${o.kisiler.length} personel tarafından toplam ${o.toplam} atış analizi yapılmış, başarı oranı ${yuzde(o.basarili, o.toplam)} olarak tespit edilmiştir. ${o.sifirlama.length ? 'Sıfırlama gereken ' + o.sifirlama.length + ' silah bulunmaktadır.' : 'Sıfırlama bekleyen silah bulunmamaktadır.'}`, 'Arz ederim.']
        }
      ]
    };
  }

  const IMZALAR = [['HAZIRLAYAN', 'Atış Eğitmeni'], ['KONTROL EDEN', 'Bölük Komutanı'], ['ONAYLAYAN', 'Tabur Komutanı']];
  const SISTEM = 'MERGEN Atış Analiz ve Kayıt Sistemi';
  const gizliMetin = (m) => (m.gizli === undefined ? 'HİZMETE ÖZEL' : String(m.gizli || ''));
  const guvenliFoto = (v) => /^data:image\/(jpeg|png);base64,/.test(v || '');

  function hucre(c) {
    if (c && typeof c === 'object') {
      if (c.svg) return `<td class="h">${c.svg}</td>`;
      return guvenliFoto(c.foto) ? `<td class="f"><img src="${E(c.foto)}" alt=""></td>` : '<td>-</td>';
    }
    return `<td>${E(c)}</td>`;
  }

  // Bilgi çiftleri iki sütunlu resmî çizelgeye yerleştirilir.
  function bilgiTablosu(L) {
    let h = '';
    for (let i = 0; i < L.length; i += 2) {
      const a = L[i], b = L[i + 1];
      h += `<tr><th>${E(a[0])}</th><td${b ? '' : ' colspan="3"'}>${E(a[1])}</td>${b ? `<th>${E(b[0])}</th><td>${E(b[1])}</td>` : ''}</tr>`;
    }
    return `<table class="bil">${h}</table>`;
  }

  /* m.sayi: belge sayısı, m.gizli: gizlilik damgası ('' verilirse basılmaz). */
  function html(m, hazirlayan) {
    const giz = gizliMetin(m);
    const bolum = (b, i) => `<section${b.sayfaBasi ? ' class="yeniSayfa"' : ''}><h2>${i + 2}. ${E(b.baslik).toLocaleUpperCase('tr')}</h2>`
      + (b.not ? `<p class="not">${E(b.not)}</p>` : '') + (b.grafik || '')
      + (b.satirlar && b.satirlar.length ? `<table class="veri">${b.bas.length ? `<thead><tr>${b.bas.map((x) => `<th>${E(x)}</th>`).join('')}</tr></thead>` : ''}<tbody>${b.satirlar.map((r) => `<tr>${r.map(hucre).join('')}</tr>`).join('')}</tbody></table>` : '')
      + (b.metin ? b.metin.map((x) => `<p class="metin">${E(x)}</p>`).join('') : '')
      + (b.kutu ? `<div class="kutu" style="height:${+b.kutu}mm"></div>` : '') + '</section>';
    const kenar = 'font:700 9pt "Liberation Serif","Times New Roman",serif';
    return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${E(m.baslik)}</title><style>
@page{size:A4;margin:16mm 14mm 17mm;${giz ? `@top-center{content:"${E(giz)}";${kenar}}@bottom-center{content:"${E(giz)}";${kenar}}` : ''}@bottom-left{content:"${SISTEM}";font:8pt "Liberation Serif","Times New Roman",serif}@bottom-right{content:"Sayfa " counter(page) " / " counter(pages);font:8pt "Liberation Serif","Times New Roman",serif}}
*{box-sizing:border-box}body{font:11px/1.4 "Liberation Serif","Times New Roman",serif;color:#000;margin:0;background:#fff}
.ust{text-align:center;font-weight:700;font-size:14px;line-height:1.35}
.sayi{display:flex;justify-content:space-between;align-items:flex-end;margin-top:12px}.sayi div>b{display:inline-block;width:44px;font-weight:400}
h1{text-align:center;font-size:15px;margin:12px 0 4px;border-top:2px solid #000;border-bottom:1px solid #000;padding:6px 0;letter-spacing:.06em}
h2{font-size:12px;margin:12px 0 5px;break-after:avoid}
table{width:100%;border-collapse:collapse}th,td{border:1px solid #000;padding:3px 5px;text-align:left;vertical-align:middle}th{background:#e6e6e6}tr{break-inside:avoid}thead{display:table-header-group}
.veri{font-size:10.5px}.veri th,.veri td{text-align:center}
.bil th{background:#f1f1f1;width:19%}.bil td{width:31%}
td.h{width:19mm;padding:2px}td.h svg{width:18mm;display:block;margin:auto}td.f{width:30mm}td.f img{width:28mm;max-height:28mm;object-fit:contain;display:block}
.hedefler{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;break-inside:avoid}.hedefler figure{margin:0;border:1px solid #000;padding:2px;text-align:center}.hedefler svg{width:100%;display:block}
.mgGrafik{width:100%;max-height:62mm}.mgLejant span{margin-right:14px}
.kutu{border:1px solid #000;break-inside:avoid}.son{break-inside:avoid}.metin{text-align:justify;text-indent:28px;margin:5px 0;font-size:12px}
.imza{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm;margin-top:9mm;text-align:center;break-inside:avoid}.imza b{display:block;margin-bottom:10mm}.imza p{margin:0 0 3px}
.olusturan{font-size:9px;color:#444;text-align:right;margin-top:6mm}.yeniSayfa{break-before:page}
.ekran{display:none}
@media screen{body{max-width:794px;padding:48px 52px;overflow-x:hidden}.ekran{display:block;text-align:center;font-weight:700;margin-bottom:10px}.yeniSayfa{border-top:1px dashed #999;margin-top:28px;padding-top:12px}}
</style></head><body>${giz ? `<div class="ekran">${E(giz)}</div>` : ''}
<div class="ust">T.C.<br>.................................... KOMUTANLIĞI</div>
<div class="sayi"><div><div><b>Sayı</b>: ${E(m.sayi || '')}</div><div><b>Konu</b>: ${E(m.baslik)}</div></div><div>${E(new Date().toLocaleDateString('tr-TR'))}</div></div>
<h1>${E(m.baslik).toLocaleUpperCase('tr')}</h1>
<section><h2>1. ${E(m.bilgiBaslik || 'Genel bilgiler').toLocaleUpperCase('tr')}</h2>${bilgiTablosu(m.bilgi)}</section>
${m.bolumler.slice(0, -1).map(bolum).join('')}
<div class="son">${m.bolumler.length ? bolum(m.bolumler[m.bolumler.length - 1], m.bolumler.length - 1) : ''}
<div class="imza">${IMZALAR.map(([a, u]) => `<div><b>${a}</b><p>Adı Soyadı : ........................</p><p>Rütbesi : ..............................</p><p>${u}</p><p>İmza : ...................................</p></div>`).join('')}</div>
<div class="olusturan">Raporu oluşturan hesap: ${E(hazirlayan)} · ${E(new Date().toLocaleString('tr-TR'))}</div></div>
</body></html>`;
  }

  function sayfalar(m, hazirlayan) {
    const satirlar = [[{ v: 'MERGEN – ' + m.baslik, b: true }]], resimler = [];
    if (gizliMetin(m)) satirlar.unshift([{ v: gizliMetin(m), b: true }]);
    if (m.sayi) satirlar.push([{ v: 'Sayı', b: true }, m.sayi]);
    m.bilgi.forEach((x) => satirlar.push([{ v: x[0], b: true }, x[1]]));
    satirlar.push([{ v: 'Rapor tarihi', b: true }, new Date().toLocaleString('tr-TR')], [{ v: 'Hazırlayan', b: true }, hazirlayan]);
    let fotolu = false, sutun = 2;
    m.bolumler.forEach((b) => {
      if (b.grafik && !b.not && !(b.satirlar && b.satirlar.length)) return; // yalnız çizim olan bölüm
      satirlar.push([], [{ v: b.baslik, b: true }]);
      if (b.not) satirlar.push([b.not]);
      (b.metin || []).forEach((x) => satirlar.push([x]));
      if (!b.satirlar || !b.satirlar.length) return;
      if (b.bas.length) satirlar.push(b.bas.map((v) => ({ v, b: true })));
      b.satirlar.forEach((r) => {
        sutun = Math.max(sutun, r.length);
        satirlar.push(r.map((c, x) => {
          if (c && c.foto) { fotolu = true; resimler.push({ satir: satirlar.length, sutun: x, veri: c.foto }); return ''; }
          return c && typeof c === 'object' && c.svg ? '' : c;
        }));
      });
    });
    satirlar.push([], [], IMZALAR.map((v) => ({ v: v[0], b: true })));
    ['Adı Soyadı:', 'Rütbesi:', 'İmza:', 'Tarih:'].forEach((x) => satirlar.push([x, x, x], []));
    const genislik = Array.from({ length: Math.max(sutun, 3) }, (_, i) => (i === 0 ? (fotolu ? 26 : 30) : 24));
    return [{ ad: 'Rapor', genislik, satirlar, resimler }];
  }

  const api = { SONUC, EGILIM, CALISMA, DEGERLENDIRME, grafik, olcutYaz, adimDurumu, gozlem, gunAnahtari, planRaporu, personelRaporu, gunRaporu, birlikRaporu, html, sayfalar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.mgRapor = api;
})(typeof window !== 'undefined' ? window : globalThis);
