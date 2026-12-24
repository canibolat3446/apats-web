/*
 * MERGEN – Eğitmen gözlemi, eğitim planı, birlik özeti, değişiklik geçmişi ve çöp kutusu kuralları.
 * Arayüzden bağımsızdır; test/plan.test.js ile denetlenir. Uygulama kendiliğinden teşhis koymaz:
 * yalnızca eğitmenin işaretlediği faktörleri (kayıttaki "eg" alanı) sayar.
 * Kayıtta "eg" yoksa eğitmen o atışı gözlememiştir; boş dizi "gözlendi, aksayan yok" demektir.
 */
(function (g) {
  'use strict';
  const COP_GUN = 30;
  const GUN = 86400000;
  const sirali = (R) => R.slice().sort((a, b) => a.t - b.t);
  const ort = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  const sapma = (r) => Math.hypot(+r.cx || 0, +r.cy || 0);
  const gozlendi = (r) => Array.isArray(r.eg);

  function faktorOzeti(R) {
    const G = sirali(R).filter(gozlendi), m = {};
    G.forEach((r) => r.eg.forEach((k) => {
      m[k] = m[k] || { k, n: 0, son: 0 };
      m[k].n++; m[k].son = r.t;
    }));
    return { gozlenen: G.length, liste: Object.values(m).sort((a, b) => b.n - a.n || b.son - a.son) };
  }

  const varsayilanOlcut = () => ({ tur: 'tekrar', n: 3 });
  function planOlustur(R, t) {
    return { t, adimlar: faktorOzeti(R).liste.map((x) => ({ k: x.k, olcut: varsayilanOlcut() })) };
  }

  // Her adım, bir önceki adımın bittiği andan sonraki kayıtlarla değerlendirilir.
  function planDurum(plan, R) {
    const S = sirali(R);
    let bas = plan.t, acik = true;
    return plan.adimlar.map((a) => {
      const o = a.olcut || varsayilanOlcut(), n = Math.max(1, o.n || 1);
      const out = { k: a.k, olcut: o, basT: null, tamamT: null, ilerleme: 0, hedef: n, elleMi: !!a.elle, onay: a.onay || null, durum: 'bekliyor' };
      if (a.elle || a.tamam) {
        out.tamamT = a.elle || a.tamam; out.durum = 'tamam'; out.ilerleme = n; out.basT = bas;
        if (acik) bas = Math.max(bas, out.tamamT);
        return out;
      }
      if (!acik) return out;
      if (a.yeniden) bas = Math.max(bas, a.yeniden); // yeniden açılan adım yalnızca sonraki atışlarla değerlendirilir
      out.basT = bas; out.durum = 'suruyor';
      let seri = 0;
      for (const r of S) {
        if (r.t <= bas) continue;
        if (o.tur === 'yayilim') seri = +r.sp <= +o.cm ? seri + 1 : 0;
        else { if (!gozlendi(r)) continue; seri = r.eg.includes(a.k) ? 0 : seri + 1; }
        if (seri >= n) { out.durum = 'tamam'; out.tamamT = r.t; bas = r.t; break; }
      }
      out.ilerleme = Math.min(seri, n);
      if (out.durum !== 'tamam') acik = false;
      return out;
    });
  }

  // Elle işlem yapılmadan önce kendiliğinden tamamlanmış adımlar sabitlenir; sonraki işlem onları geri açmaz.
  function dondur(plan, R) {
    planDurum(plan, R).forEach((d, i) => {
      const a = plan.adimlar[i];
      if (d.durum === 'tamam' && !a.elle && !a.tamam) a.tamam = d.tamamT;
    });
  }
  // onay: { t, kim, degerlendirme, not }
  function adimTamamla(plan, R, i, onay) {
    dondur(plan, R);
    const a = plan.adimlar[i];
    delete a.tamam; delete a.yeniden;
    a.elle = onay.t;
    a.onay = { kim: onay.kim, degerlendirme: onay.degerlendirme, not: onay.not };
  }
  function adimAc(plan, R, i, t) {
    dondur(plan, R);
    const a = plan.adimlar[i];
    delete a.tamam; delete a.elle; delete a.onay;
    a.yeniden = t;
  }
  function planOzeti(D) {
    const tamam = D.filter((d) => d.durum === 'tamam').length;
    return { toplam: D.length, tamam, yuzde: D.length ? Math.round(100 * tamam / D.length) : 0, aktif: D.findIndex((d) => d.durum !== 'tamam') };
  }

  // Kayıtların ilk ve son yarısının ortalama yayılımını karşılaştırır.
  function egilim(R) {
    const S = sirali(R);
    if (S.length < 2) return null;
    const k = Math.floor(S.length / 2);
    const once = ort(S.slice(0, S.length - k).map((r) => +r.sp)), son = ort(S.slice(-k).map((r) => +r.sp));
    if (!(once > 0)) return 'duragan';
    const d = (son - once) / once;
    return d <= -0.15 ? 'gelisen' : d >= 0.15 ? 'gerileyen' : 'duragan';
  }

  function birlikOzeti(people, recs, t0, t1, sinir) {
    const R = sirali(recs.filter((r) => r.t >= t0 && r.t <= t1));
    const kisiler = [], sifirlama = [];
    people.forEach((p) => {
      const L = R.filter((r) => r.pid === p.id);
      if (!L.length) return;
      kisiler.push({
        kisi: p, atis: L.length, basarili: L.filter((r) => r.d === 1).length,
        yayilim: ort(L.map((r) => +r.sp)), sapma: ort(L.map(sapma)), egilim: egilim(L)
      });
      // Her silahın (silah türü + seri no) bu kişideki son kaydı sıfırlama istiyorsa listeye girer.
      const son = new Map();
      L.forEach((r) => son.set((r.tf || '') + '|' + (r.sn || ''), r));
      son.forEach((r) => { if (r.d === 2) sifirlama.push({ kisi: p, r }); });
    });
    return {
      toplam: R.length,
      basarili: R.filter((r) => r.d === 1).length,
      sifirlamaSayisi: R.filter((r) => r.d === 2).length,
      daginik: R.filter((r) => r.d === 3).length,
      yayilim: ort(R.map((r) => +r.sp)),
      sapma: ort(R.map(sapma)),
      kisiler, sifirlama,
      gelisen: kisiler.filter((x) => x.egilim === 'gelisen'),
      geride: kisiler.filter((x) => x.egilim === 'gerileyen' || x.yayilim > sinir),
      faktorler: faktorOzeti(R)
    };
  }

  // İki veri hali arasındaki ekleme / düzenleme / silme işlemleri.
  function fark(eski, yeni) {
    const L = [];
    const kisiAdi = (d, pid) => { const p = (d.people || []).find((x) => x.id === pid); return p ? p.ad + ' (' + p.sicil + ')' : '?'; };
    const liste = (tur, a, b, ozet) => {
      const A = new Map((a || []).map((x) => [x.id, x])), B = new Map((b || []).map((x) => [x.id, x]));
      B.forEach((x, id) => {
        if (!A.has(id)) L.push({ tur, islem: 'ekleme', hedef: id, ozet: ozet(yeni, x) });
        else if (JSON.stringify(A.get(id)) !== JSON.stringify(x)) L.push({ tur, islem: 'duzenleme', hedef: id, ozet: ozet(yeni, x) });
      });
      A.forEach((x, id) => { if (!B.has(id)) L.push({ tur, islem: 'silme', hedef: id, ozet: ozet(eski, x) }); });
    };
    liste('personel', eski.people, yeni.people, (d, p) => p.ad + ' (' + p.sicil + ')');
    liste('kayit', eski.recs, yeni.recs, (d, r) => kisiAdi(d, r.pid) + ', ' + new Date(r.t).toLocaleString('tr-TR') + ' atışı');
    const E = eski.plans || {}, Y = yeni.plans || {};
    new Set([...Object.keys(E), ...Object.keys(Y)]).forEach((pid) => {
      if (JSON.stringify(E[pid]) === JSON.stringify(Y[pid])) return;
      L.push({ tur: 'plan', islem: !E[pid] ? 'ekleme' : !Y[pid] ? 'silme' : 'duzenleme', hedef: pid, ozet: kisiAdi(Y[pid] ? yeni : eski, pid) + ' eğitim planı' });
    });
    if (eski.cfg && yeni.cfg && JSON.stringify(eski.cfg) !== JSON.stringify(yeni.cfg)) {
      L.push({ tur: 'ayar', islem: 'duzenleme', hedef: 'cfg', ozet: 'Silah ve eşik ayarları' });
    }
    return L;
  }

  // Çöp öğesi: { id, t, kim, kisi, kayitlar, plan?, tek? }
  function coptenAl(db, id) {
    const i = (db.trash || []).findIndex((x) => x.id === id);
    if (i < 0) return false;
    const c = db.trash[i];
    let p = db.people.find((x) => x.id === (c.kisi && c.kisi.id)) ||
      db.people.find((x) => c.kisi && String(x.sicil) === String(c.kisi.sicil));
    if (!p && c.kisi) { p = Object.assign({}, c.kisi); db.people.push(p); }
    if (!p) return false;
    c.kayitlar.forEach((r) => { if (!db.recs.some((x) => x.id === r.id)) db.recs.push(Object.assign({}, r, { pid: p.id })); });
    db.recs.sort((a, b) => a.t - b.t);
    if (c.plan) { db.plans = db.plans || {}; if (!db.plans[p.id]) db.plans[p.id] = c.plan; }
    if (c.planGecmis) { db.planGecmis = db.planGecmis || {}; db.planGecmis[p.id] = (db.planGecmis[p.id] || []).concat(c.planGecmis); }
    db.trash.splice(i, 1);
    return true;
  }

  // Süresi dolanları çöpten çıkarır ve döndürür (fotoğraflarını çağıran siler).
  function suresiDolanlar(db, simdi) {
    const dolan = (db.trash || []).filter((x) => simdi - x.t > COP_GUN * GUN);
    if (dolan.length) db.trash = db.trash.filter((x) => !dolan.includes(x));
    return dolan;
  }

  const api = { COP_GUN, faktorOzeti, planOlustur, planDurum, adimTamamla, adimAc, planOzeti, varsayilanOlcut, egilim, birlikOzeti, fark, coptenAl, suresiDolanlar, sapma };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.mgPlan = api;
})(typeof window !== 'undefined' ? window : globalThis);
