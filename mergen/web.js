/* MERGEN iPhone web: masaüstündeki window.MERGEN köprüsünün (şifreli yedek, PDF, yazdırma, Excel) tarayıcı karşılığı.
   Yedek dosyası masaüstüyle aynı biçimdedir (MERGENY2): telefondaki yedek bilgisayarda, bilgisayardaki telefonda açılır. */
(function () {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const HESAP = 'apats_auth_prototype_v1', ATIS = 'atis_v1', AYAR = '__ayar', AYAR_YEREL = 'mergen_web_ayar';
  const KDF = { N: 1 << 16, r: 8, p: 1 };
  const BIZIM = /^(apats_(?!ai_v1$)|atis_|mergen_)/;
  class Hata extends Error {}

  const pbkdf2 = async (parola, tuz, uzunluk) => {
    const k = await crypto.subtle.importKey('raw', parola, 'PBKDF2', false, ['deriveBits']);
    return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: tuz, iterations: 1, hash: 'SHA-256' }, k, uzunluk * 8));
  };
  function salsa(B, x) {
    for (let i = 0; i < 16; i++) x[i] = B[i];
    const R = (a, b) => (a << b) | (a >>> (32 - b));
    for (let i = 0; i < 8; i += 2) {
      x[4] ^= R(x[0] + x[12] | 0, 7); x[8] ^= R(x[4] + x[0] | 0, 9); x[12] ^= R(x[8] + x[4] | 0, 13); x[0] ^= R(x[12] + x[8] | 0, 18);
      x[9] ^= R(x[5] + x[1] | 0, 7); x[13] ^= R(x[9] + x[5] | 0, 9); x[1] ^= R(x[13] + x[9] | 0, 13); x[5] ^= R(x[1] + x[13] | 0, 18);
      x[14] ^= R(x[10] + x[6] | 0, 7); x[2] ^= R(x[14] + x[10] | 0, 9); x[6] ^= R(x[2] + x[14] | 0, 13); x[10] ^= R(x[6] + x[2] | 0, 18);
      x[3] ^= R(x[15] + x[11] | 0, 7); x[7] ^= R(x[3] + x[15] | 0, 9); x[11] ^= R(x[7] + x[3] | 0, 13); x[15] ^= R(x[11] + x[7] | 0, 18);
      x[1] ^= R(x[0] + x[3] | 0, 7); x[2] ^= R(x[1] + x[0] | 0, 9); x[3] ^= R(x[2] + x[1] | 0, 13); x[0] ^= R(x[3] + x[2] | 0, 18);
      x[6] ^= R(x[5] + x[4] | 0, 7); x[7] ^= R(x[6] + x[5] | 0, 9); x[4] ^= R(x[7] + x[6] | 0, 13); x[5] ^= R(x[4] + x[7] | 0, 18);
      x[11] ^= R(x[10] + x[9] | 0, 7); x[8] ^= R(x[11] + x[10] | 0, 9); x[9] ^= R(x[8] + x[11] | 0, 13); x[10] ^= R(x[9] + x[8] | 0, 18);
      x[12] ^= R(x[15] + x[14] | 0, 7); x[13] ^= R(x[12] + x[15] | 0, 9); x[14] ^= R(x[13] + x[12] | 0, 13); x[15] ^= R(x[14] + x[13] | 0, 18);
    }
    for (let i = 0; i < 16; i++) B[i] = B[i] + x[i];
  }
  // scrypt (RFC 7914). WebCrypto'da yok; küçük-uçlu (tüm iPhone'lar) dizilimde çalışır.
  async function scrypt(parola, tuz, uzunluk, { N, r, p }) {
    const B = await pbkdf2(parola, tuz, p * 128 * r);
    const W = new Uint32Array(B.buffer), n = 32 * r;
    const V = new Uint32Array(n * N), X = new Uint32Array(n), Y = new Uint32Array(n), T = new Uint32Array(16), x = new Uint32Array(16);
    const karistir = () => {
      for (let j = 0; j < 16; j++) T[j] = X[n - 16 + j];
      for (let i = 0; i < 2 * r; i++) {
        for (let j = 0; j < 16; j++) T[j] ^= X[i * 16 + j];
        salsa(T, x);
        Y.set(T, ((i >> 1) + (i & 1) * r) * 16);
      }
      X.set(Y);
    };
    for (let k = 0; k < p; k++) {
      X.set(W.subarray(k * n, (k + 1) * n));
      for (let i = 0; i < N; i++) { V.set(X, i * n); karistir(); }
      for (let i = 0; i < N; i++) {
        const j = X[n - 16] & (N - 1), o = j * n;
        for (let q = 0; q < n; q++) X[q] ^= V[o + q];
        karistir();
      }
      W.set(X, k * n);
    }
    return pbkdf2(parola, B, uzunluk);
  }

  const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
  const b64coz = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const u32 = (n) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, n); return b; };
  const birlestir = (l) => { const o = new Uint8Array(l.reduce((t, a) => t + a.length, 0)); let i = 0; for (const a of l) { o.set(a, i); i += a.length; } return o; };
  const anahtar = async (parola, tuz, k, kullanim) => crypto.subtle.importKey('raw', await scrypt(enc.encode(parola.normalize('NFC')), tuz, 32, k), 'AES-GCM', false, [kullanim]);
  const parolaUygun = (p) => typeof p === 'string' && p.length >= 8 && /\p{L}/u.test(p) && /\d/.test(p);

  async function olustur(parola, veri) {
    const tuz = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const baslik = enc.encode(JSON.stringify({ v: 2, created: new Date().toISOString(), kdf: KDF, salt: b64(tuz), iv: b64(iv) }));
    const on = birlestir([enc.encode('MERGENY2'), u32(baslik.length), baslik]);
    const parcalar = [];
    for (const [k, v] of Object.entries(veri)) { const kb = enc.encode(k), vb = enc.encode(v); parcalar.push(u32(kb.length), kb, u32(vb.length), vb); }
    const s = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: on }, await anahtar(parola, tuz, KDF, 'encrypt'), birlestir(parcalar));
    return birlestir([on, new Uint8Array(s)]);
  }

  function ozetle(veri) {
    const bozuk = () => { throw new Hata('Yedeğin içeriği bozuk veya eksik.'); };
    let hesap, atis = { people: [], recs: [] };
    try { hesap = JSON.parse(veri[HESAP]); if (ATIS in veri) atis = JSON.parse(veri[ATIS]); } catch (_) { bozuk(); }
    if (!hesap || !hesap.admin || !hesap.admin.hash || !hesap.admin.salt) bozuk();
    if (!atis || !Array.isArray(atis.people) || !Array.isArray(atis.recs)) bozuk();
    return {
      personel: atis.people.length, kayit: atis.recs.length, hesap: 1 + (Array.isArray(hesap.users) ? hesap.users.length : 0),
      foto: Object.keys(veri).filter((k) => k.startsWith('apats_foto_')).length, talimname: 'apats_talimname_v1' in veri
    };
  }

  // Açık parola kopyası "pv" (eski sürümler) hiçbir zaman saklanmaz; özet yoksa önce üretilir.
  async function hesapTemizle(metin) {
    let s; try { s = JSON.parse(metin); } catch (_) { return metin; }
    if (!s || typeof s !== 'object') return metin;
    let degisti = false;
    for (const h of [s.admin, ...(Array.isArray(s.users) ? s.users : [])]) {
      if (!h || !('pv' in h)) continue;
      if (!h.hash && h.pv) {
        h.salt = h.salt || b64(crypto.getRandomValues(new Uint8Array(16)));
        const k = await crypto.subtle.importKey('raw', enc.encode(String(h.pv)), 'PBKDF2', false, ['deriveBits']);
        h.hash = b64(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(h.salt), iterations: 210000, hash: 'SHA-256' }, k, 256)));
      }
      delete h.pv; degisti = true;
    }
    return degisti ? JSON.stringify(s) : metin;
  }

  async function oku(dosya, parola) {
    const b = new Uint8Array(await dosya.arrayBuffer());
    if (b.length < 12 || dec.decode(b.subarray(0, 8)) !== 'MERGENY2') {
      let d; try { d = JSON.parse(dec.decode(b)); } catch (_) { d = null; }
      if (!d || d.format !== 'APATS_BACKUP_V1' || typeof d.auth !== 'string') throw new Hata('Dosya bir MERGEN yedeği değil veya bozuk. Mevcut verilere dokunulmadı.');
      const veri = { [HESAP]: d.auth };
      if (typeof d.shooting === 'string') veri[ATIS] = d.shooting;
      return { tur: 'eski', veri, ozet: ozetle(veri), tarih: d.created };
    }
    const n = new DataView(b.buffer).getUint32(8), basla = 12 + n;
    let h; try { h = JSON.parse(dec.decode(b.subarray(12, basla))); } catch (_) { throw new Hata('Yedek dosyası bozuk.'); }
    const k = h && h.kdf;
    if (b.length < basla + 16 || !k || h.v !== 2 || k.N > 1 << 18 || k.r !== 8 || k.p !== 1) throw new Hata('Yedek dosyası bozuk veya desteklenmiyor.');
    if (!parola) throw new Hata('Bu yedek şifreli: yedek parolasını yazın.');
    let duz;
    try {
      duz = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64coz(h.iv), additionalData: b.subarray(0, basla) }, await anahtar(parola, b64coz(h.salt), k, 'decrypt'), b.subarray(basla)));
    } catch (_) { throw new Hata('Parola yanlış veya yedek dosyası bozuk. Mevcut verilere dokunulmadı.'); }
    const veri = Object.create(null), dv = new DataView(duz.buffer);
    let i = 0;
    const parca = () => {
      if (i + 4 > duz.length) throw new Hata('Yedeğin içeriği bozuk veya eksik.');
      const len = dv.getUint32(i); i += 4;
      if (i + len > duz.length) throw new Hata('Yedeğin içeriği bozuk veya eksik.');
      const s = dec.decode(duz.subarray(i, i + len)); i += len;
      return s;
    };
    while (i < duz.length) { const a = parca(); veri[a] = parca(); }
    return { tur: 'sifreli', veri, ozet: ozetle(veri), tarih: h.created };
  }

  const hataMetni = (e) => (e instanceof Hata ? e.message : (e && e.name === 'QuotaExceededError') ? 'Telefonda bu veriler için yeterli yer yok.' : String((e && e.message) || e));
  const temizAd = (ad) => String(ad).replace(/[^\p{L}\p{N}_.-]+/gu, '_').slice(0, 80) || 'MERGEN';
  const anahtarlar = () => {
    const l = [];
    for (let i = 0; i < localStorage.length; i++) l.push(localStorage.key(i));
    return [...new Set([...l, ...window.mergenFoto.anahtarlar()])].filter((k) => BIZIM.test(k) && k !== AYAR_YEREL).sort();
  };

  function katman(ic) {
    const o = document.createElement('div');
    o.className = 'ekArka mgPencere';
    o.innerHTML = '<div class="ekKutu" role="dialog">' + ic + '</div>';
    document.body.appendChild(o);
    return o;
  }
  // iOS paylaşım penceresi yalnızca bir dokunuşun hemen ardından açılır; bu yüzden hazır dosya için ayrı bir düğme gösterilir.
  function dosyaVer(veri, ad, tip) {
    return new Promise((bitti) => {
      const o = katman('<h2>Dosya hazır</h2><p class="mgAd"></p><p class="mut">"Dosyayı kaydet"e basın, açılan pencerede "Dosyalar\'a Kaydet"i seçin.</p><div class="ekDug"><button class="v">Vazgeç</button><button class="p k">Dosyayı kaydet</button></div>');
      o.querySelector('.mgAd').textContent = ad;
      const kapat = (s) => { o.remove(); bitti(s); };
      o.querySelector('.v').onclick = () => kapat({ iptal: true });
      o.querySelector('.k').onclick = async () => {
        let f = null;
        try { f = new File([veri], ad, { type: tip }); } catch (_) {}
        if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
          try { await navigator.share({ files: [f] }); return kapat({ yol: ad }); }
          catch (e) { if (e && e.name === 'AbortError') return; }
        }
        const url = URL.createObjectURL(new Blob([veri], { type: tip })), a = document.createElement('a');
        a.href = url; a.download = ad; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        kapat({ yol: ad });
      };
    });
  }

  // Rapor, uygulama sayfasını etkilemesin diye ayrı bir gölge ağaçta gösterilir; yazdırırken yalnızca o görünür.
  function raporGoster(html) {
    return new Promise((bitti) => {
      const d = new DOMParser().parseFromString(html, 'text/html');
      const css = [...d.querySelectorAll('style')].map((s) => s.textContent).join('\n');
      const sayfa = css.match(/@page[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g) || [];
      const stil = document.createElement('style');
      stil.textContent = sayfa.join('') + '@media print{html,body{background:#fff!important;padding:0!important;margin:0!important;height:auto!important;overflow:visible!important}body>*:not(#mgRapor){display:none!important}#mgRapor{position:static!important;overflow:visible!important;padding:0!important}#mgRapor .mgRaporDug{display:none!important}}';
      const o = document.createElement('div');
      o.id = 'mgRapor';
      o.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#fff;overflow:auto;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)';
      o.innerHTML = '<div class="mgRaporDug" style="position:sticky;top:0;display:flex;gap:8px;justify-content:flex-end;padding:10px;background:#292f19"><button type="button" class="k">Kapat</button><button type="button" class="p y">Yazdır / PDF kaydet</button></div><div class="ic"></div>';
      const golge = o.querySelector('.ic').attachShadow({ mode: 'open' });
      golge.innerHTML = '<style>:host{display:block;background:#fff;color:#000;padding:12px;overflow-x:auto}</style><style>' + css.replace(/(^|[}\s,])(html|body)(?=[\s,{.:])/g, '$1:host') + '</style>' + d.body.innerHTML;
      document.head.appendChild(stil);
      document.body.appendChild(o);
      o.querySelector('.k').onclick = () => { o.remove(); stil.remove(); bitti({ iptal: true }); };
      o.querySelector('.y').onclick = () => window.print();
    });
  }

  window.MERGEN_WEB = true;
  window.MERGEN = {
    dosyaYolu: (f) => f,
    async yedekOlustur(parola) {
      try {
        if (!parolaUygun(parola)) return { hata: 'Parola en az 8 karakter olmalı, harf ve rakam içermeli.' };
        await window.mergenFoto.hazir;
        const veri = {};
        for (const k of anahtarlar()) { const v = localStorage.getItem(k); if (typeof v === 'string') veri[k] = v; }
        const ayar = localStorage.getItem(AYAR_YEREL);
        if (ayar) veri[AYAR] = ayar;
        const dosya = await olustur(parola, veri);
        await oku(new Blob([dosya]), parola); // üretilen dosya gerçekten açılıyor mu
        const gun = new Date().toISOString().slice(0, 10);
        return await dosyaVer(dosya, 'MERGEN_yedek_' + gun + '.mergenyedek', 'application/octet-stream');
      } catch (e) { console.error(e); return { hata: hataMetni(e) }; }
    },
    async yedekDogrula(dosya, parola) {
      try { const { tur, ozet, tarih } = await oku(dosya, parola); return { tur, ozet, tarih }; }
      catch (e) { return { hata: hataMetni(e) }; }
    },
    async yedekYukle(dosya, parola, kim) {
      try {
        const { tur, veri } = await oku(dosya, parola); // doğrulanmadan hiçbir şey yazılmaz
        await window.mergenFoto.hazir;
        const ayar = veri[AYAR];
        delete veri[AYAR];
        delete veri.apats_ai_v1;
        if (veri[HESAP]) veri[HESAP] = await hesapTemizle(veri[HESAP]);
        if (veri[ATIS]) {
          const d = JSON.parse(veri[ATIS]);
          d.log = (d.log || []).concat({ t: Date.now(), kim, tur: 'yedek', islem: 'geri yükleme', hedef: '', ozet: dosya.name });
          veri[ATIS] = JSON.stringify(d);
        }
        const eski = {};
        for (const k of anahtarlar()) eski[k] = localStorage.getItem(k);
        const yaz = async (yeni, sil) => {
          if (sil) for (const k of anahtarlar()) if (!(k in yeni)) localStorage.removeItem(k);
          for (const [k, v] of Object.entries(yeni)) if (BIZIM.test(k)) localStorage.setItem(k, v);
          await window.mergenFoto.bekle();
        };
        try { await yaz(veri, tur === 'sifreli'); }
        catch (e) { await yaz(eski, true).catch(() => {}); throw e; }
        if (ayar) localStorage.setItem(AYAR_YEREL, ayar);
        if (window.APATSWebMirror) window.APATSWebMirror();
        return { tamam: true };
      } catch (e) { console.error(e); return { hata: hataMetni(e) }; }
    },
    pdf: async (html) => { const s = await raporGoster(html); return s; },
    yazdir: (html) => raporGoster(html),
    xlsx: async (sayfalar, ad) => {
      try { return await dosyaVer(window.mergenXlsx(sayfalar), temizAd(ad) + '.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'); }
      catch (e) { console.error(e); return { hata: hataMetni(e) }; }
    }
  };
  window.MERGEN_HESAP_TEMIZLE = hesapTemizle;
})();
