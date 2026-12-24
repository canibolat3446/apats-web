/* MERGEN: 25 m sıfırlama hedef kâğıdının çizimi (SVG).
   MPT-55: El Kitabı s. 45'teki kâğıt. 1 çıt = 0,75 cm, ızgara 2 çıtta bir.
   MPT-76: kullanıcı isteğiyle MPT-55 kâğıdının aynısı çizilir (kâğıttaki çıt sayıları MPT-55 ölçeğidir).
   Koordinatlar kayıttaki gibidir: nişan noktasına göre santimetre, y yukarı pozitif. */
(function (g) {
  'use strict';
  const U = 0.75, SINIR_X = 10.2, SINIR_Y = 10.8;
  const X = (c) => c * U, Y = (c) => -c * U;
  const n = (v) => Math.round(v * 1000) / 1000;
  const sinirla = (v, s) => Math.max(-s, Math.min(s, v));
  const gecerli = (P) => (Array.isArray(P) ? P.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) : []);

  // Yazı biçimleri öznitelik olarak verilir: aynı çizim uygulamada, PDF'te ve önizlemede aynı görünür.
  const yazi = (x, y, boy, t, ek) => `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${boy}" fill="#222"${ek || ''}>${t}</text>`;

  function izgara() {
    let s = '';
    const cizgi = (x1, y1, x2, y2, orta) => `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="#a9a79c" stroke-width="${orta ? 0.07 : 0.035}"/>`;
    for (let c = -12; c <= 12; c += 2) {
      s += cizgi(X(c), Y(14), X(c), Y(-14), !c);
      if (Math.abs(c) < 12) s += yazi(X(c), Y(14) - 0.3, 0.5, Math.abs(c));
    }
    for (let c = -14; c <= 14; c += 2) {
      s += cizgi(X(-12), Y(c), X(12), Y(c), !c);
      s += yazi(X(-12) - 0.45, Y(c) + 0.22, 0.5, Math.abs(c)) + yazi(X(12) + 0.45, Y(c) + 0.22, 0.5, Math.abs(c));
    }
    return s;
  }

  // Düğme simgeleri: gez halka + nokta, arpacık halka + çubuk.
  function simge(x, y, gez, saatYonu, ust, alt) {
    return `<g transform="translate(${n(x)} ${n(y)})" fill="none" stroke="#555" stroke-width=".11"><circle r=".48"/><path d="M-.72 0A.72 .72 0 0 1 .72 0"/>`
      + `<path fill="#555" stroke="none" d="${saatYonu ? 'M.52-.05h.4L.72 .3Z' : 'M-.92-.05h.4L-.72 .3Z'}"/>`
      + (gez ? '<circle r=".11" fill="#555" stroke="none"/>' : '<path d="M0 0V.48"/>') + '</g>'
      + yazi(x, y + 1.05, 0.4, ust) + yazi(x, y + 1.52, 0.4, alt);
  }

  function basliklar55() {
    return simge(X(-10), Y(12), true, true, 'GEZ', 'SAĞ') + simge(X(10), Y(12), true, false, 'GEZ', 'SOL')
      + simge(X(-10), Y(8), false, false, 'ARPACIK', 'SOL') + simge(X(10), Y(8), false, false, 'ARPACIK', 'SOL')
      + yazi(0, -11.55, 0.55, '( G E Z )') + yazi(X(-12), -11.05, 0.42, '(ÇIT)') + yazi(X(12), -11.05, 0.42, '(ÇIT)')
      + yazi(0, 0, 0.46, '( A R P A C I K )', ' transform="translate(-10.3 0) rotate(-90)"')
      + yazi(0, 0, 0.46, '( A R P A C I K )', ' transform="translate(10.35 0) rotate(-90)"');
  }

  const nisan55 = '<path d="M-3.5 0V-3.75H3.5V0H.75V-1.5H-.75V0Z" fill="#0d0c0a"/><circle r=".45" fill="#6b6964"/>';

  function ovn(P) {
    if (!P.length) return null;
    return [P.reduce((a, p) => a + p[0], 0) / P.length, P.reduce((a, p) => a + p[1], 0) / P.length];
  }

  /* opt: { buyuk: a1/a2/a3 ve OVN etiketleri, merkez: [x,y] kayıttaki OVN } */
  function ciz(P, opt) {
    const o = opt || {}, H = gecerli(P);
    const M = o.merkez && Number.isFinite(o.merkez[0]) && Number.isFinite(o.merkez[1]) ? o.merkez : ovn(H);
    const x = (v) => n(sinirla(v, SINIR_X)), y = (v) => n(-sinirla(v, SINIR_Y));
    const etiket = (px, py, boy, t, renk) => `<text x="${n(px)}" y="${n(py)}" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="${boy}" fill="${renk}" stroke="#f6f4ec" stroke-width=".17" paint-order="stroke">${t}</text>`;
    let vurus = H.map((p) => `<circle class="vurus" cx="${x(p[0])}" cy="${y(p[1])}" r="${o.buyuk ? 0.24 : 0.32}" fill="#d0141c" stroke="#fff" stroke-width=".07"/>`).join('');
    if (o.buyuk && H.length && M) {
      vurus += H.map((p, i) => {
        const dx = p[0] - M[0], dy = -(p[1] - M[1]), l = Math.hypot(dx, dy) || 1;
        return etiket(x(p[0]) + (dx / l) * 0.62, y(p[1]) + (dy / l) * 0.62 + 0.17, 0.48, 'a' + (i + 1), '#111');
      }).join('');
      const mx = x(M[0]), my = y(M[1]), sag = mx < 7;
      vurus += `<path d="M${n(mx - 0.35)} ${my}h.7M${mx} ${n(my - 0.35)}v.7M${n(mx - 0.25)} ${n(my - 0.25)}l.5 .5M${n(mx + 0.25)} ${n(my - 0.25)}l-.5 .5" stroke="#d0141c" stroke-width=".09"/>`
        + `<path d="M${n(mx + (sag ? 0.3 : -0.3))} ${my}L${n(mx + (sag ? 1.1 : -1.1))} ${n(my - 2.3)}" stroke="#d0141c" stroke-width=".05" fill="none"/>`
        + etiket(mx + (sag ? 1.35 : -1.35), my - 2.45, 0.5, 'OVN', '#d0141c');
    }
    return `<svg class="mgKagit" xmlns="http://www.w3.org/2000/svg" viewBox="-10.9 -12.3 21.8 23.3" role="img" aria-label="Hedef kâğıdı${H.length ? ' ve ' + H.length + ' isabet' : ''}">`
      + '<rect x="-10.9" y="-12.3" width="21.8" height="23.3" fill="#f6f4ec"/>' + izgara()
      + basliklar55() + nisan55 + vurus + '</svg>';
  }

  const api = { ciz, ovn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else g.mgKagit = api;
})(typeof window !== 'undefined' ? window : globalThis);
