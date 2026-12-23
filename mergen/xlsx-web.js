(function(){
'use strict';
/*
 * MERGEN – Bağımlılıksız Excel (.xlsx) yazıcı: metin, sayı, kalın başlık ve hücreye yerleşen fotoğraf.
 * sayfalar: [{ ad, genislik:[..], satirlar:[[hücre,...]], resimler:[{satir, sutun, veri:'data:image/jpeg;base64,..'}] }]
 * hücre: metin | sayı | null | { v, b:true }
 */
const Buffer = {
  isBuffer: (x) => x instanceof Uint8Array,
  from: (x, k) => (k === 'base64' ? Uint8Array.from(atob(x), (c) => c.charCodeAt(0)) : new TextEncoder().encode(x))
};

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = (b) => { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };

// Sıkıştırmasız (stored) zip.
function zip(dosyalar) {
  const parcalar = [], dizin = [];
  let konum = 0, dizinBoy = 0;
  const kayit = (boy, alanlar) => { const u = new Uint8Array(boy), d = new DataView(u.buffer); for (const [o, n, v] of alanlar) n === 4 ? d.setUint32(o, v, true) : d.setUint16(o, v, true); return u; };
  for (const [ad, icerik] of dosyalar) {
    const ham = Buffer.isBuffer(icerik) ? icerik : Buffer.from(icerik), isim = Buffer.from(ad), crc = crc32(ham);
    const l = kayit(30, [[0, 4, 0x04034b50], [4, 2, 20], [6, 2, 0x0800], [12, 2, 0x21], [14, 4, crc], [18, 4, ham.length], [22, 4, ham.length], [26, 2, isim.length]]);
    const c = kayit(46, [[0, 4, 0x02014b50], [4, 2, 20], [42, 4, konum]]);
    c.set(l.subarray(4, 30), 6);
    parcalar.push(l, isim, ham);
    dizin.push(c, isim);
    konum += 30 + isim.length + ham.length;
    dizinBoy += 46 + isim.length;
  }
  const son = kayit(22, [[0, 4, 0x06054b50], [8, 2, dosyalar.length], [10, 2, dosyalar.length], [12, 4, dizinBoy], [16, 4, konum]]);
  const tum = [...parcalar, ...dizin, son], o = new Uint8Array(konum + dizinBoy + 22);
  let i = 0;
  for (const p of tum) { o.set(p, i); i += p.length; }
  return o;
}

const X = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sutunAdi = (i) => (i >= 26 ? sutunAdi(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS = 'http://schemas.openxmlformats.org';
const RELS = (l) => XML + `<Relationships xmlns="${NS}/package/2006/relationships">` + l.map((r, i) => `<Relationship Id="rId${i + 1}" Type="${NS}/officeDocument/2006/relationships/${r[0]}" Target="${r[1]}"/>`).join('') + '</Relationships>';

// Formül enjeksiyonu olmaz: metinler her zaman "inlineStr" hücresine yazılır, formül olarak değil.
function hucre(v, ref) {
  let b = 0;
  if (v && typeof v === 'object') { b = v.b ? 1 : 0; v = v.v; }
  if (v == null || v === '') return '';
  if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}" s="${b}"><v>${v}</v></c>`;
  return `<c r="${ref}" s="${b}" t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`;
}

function xlsx(sayfalar) {
  const dosyalar = [];
  const tipler = [];
  let resimNo = 0, cizimNo = 0;
  const adlar = [];
  sayfalar.forEach((s, i) => {
    const n = i + 1;
    let ad = String(s.ad || 'Sayfa ' + n).replace(/[\[\]:*?/\\]/g, ' ').slice(0, 31);
    while (adlar.includes(ad)) ad = ad.slice(0, 28) + ' ' + n;
    adlar.push(ad);
    const resimler = (s.resimler || []).map((r) => {
      const m = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(r.veri || '');
      return m ? { satir: r.satir, sutun: r.sutun, uzanti: m[1], veri: Buffer.from(m[2], 'base64') } : null;
    }).filter(Boolean);
    const resimSatir = new Set(resimler.map((r) => r.satir));
    const satirlar = s.satirlar.map((row, y) => `<row r="${y + 1}"${resimSatir.has(y) ? ' ht="110" customHeight="1"' : ''}>${row.map((v, x) => hucre(v, sutunAdi(x) + (y + 1))).join('')}</row>`).join('');
    const sutunlar = (s.genislik || []).map((w, x) => `<col min="${x + 1}" max="${x + 1}" width="${w}" customWidth="1"/>`).join('');
    let cizim = '';
    if (resimler.length) {
      const c = ++cizimNo;
      const rels = [];
      const baglar = resimler.map((r, j) => {
        const no = ++resimNo;
        dosyalar.push([`xl/media/image${no}.${r.uzanti}`, r.veri]);
        rels.push(['image', `../media/image${no}.${r.uzanti}`]);
        return `<xdr:twoCellAnchor editAs="oneCell"><xdr:from><xdr:col>${r.sutun}</xdr:col><xdr:colOff>40000</xdr:colOff><xdr:row>${r.satir}</xdr:row><xdr:rowOff>30000</xdr:rowOff></xdr:from><xdr:to><xdr:col>${r.sutun + 1}</xdr:col><xdr:colOff>-40000</xdr:colOff><xdr:row>${r.satir + 1}</xdr:row><xdr:rowOff>-30000</xdr:rowOff></xdr:to><xdr:pic><xdr:nvPicPr><xdr:cNvPr id="${j + 2}" name="Foto ${j + 1}"/><xdr:cNvPicPr><a:picLocks noChangeAspect="1"/></xdr:cNvPicPr></xdr:nvPicPr><xdr:blipFill><a:blip r:embed="rId${j + 1}"/><a:stretch><a:fillRect/></a:stretch></xdr:blipFill><xdr:spPr><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></xdr:spPr></xdr:pic><xdr:clientData/></xdr:twoCellAnchor>`;
      }).join('');
      dosyalar.push([`xl/drawings/drawing${c}.xml`, XML + `<xdr:wsDr xmlns:xdr="${NS}/drawingml/2006/spreadsheetDrawing" xmlns:a="${NS}/drawingml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships">${baglar}</xdr:wsDr>`]);
      dosyalar.push([`xl/drawings/_rels/drawing${c}.xml.rels`, RELS(rels)]);
      dosyalar.push([`xl/worksheets/_rels/sheet${n}.xml.rels`, RELS([['drawing', `../drawings/drawing${c}.xml`]])]);
      tipler.push(`<Override PartName="/xl/drawings/drawing${c}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`);
      cizim = '<drawing r:id="rId1"/>';
    }
    dosyalar.push([`xl/worksheets/sheet${n}.xml`, XML + `<worksheet xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>${sutunlar ? '<cols>' + sutunlar + '</cols>' : ''}<sheetData>${satirlar}</sheetData><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/>${cizim}</worksheet>`]);
    tipler.push(`<Override PartName="/xl/worksheets/sheet${n}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`);
  });
  dosyalar.push(['xl/workbook.xml', XML + `<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets>${adlar.map((a, i) => `<sheet name="${X(a)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`]);
  dosyalar.push(['xl/_rels/workbook.xml.rels', RELS([...adlar.map((_, i) => ['worksheet', `worksheets/sheet${i + 1}.xml`]), ['styles', 'styles.xml']])]);
  dosyalar.push(['xl/styles.xml', XML + `<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf xfId="0" fontId="1" applyFont="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]);
  dosyalar.push(['_rels/.rels', RELS([['officeDocument', 'xl/workbook.xml']])]);
  dosyalar.unshift(['[Content_Types].xml', XML + `<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${tipler.join('')}</Types>`]);
  return zip(dosyalar);
}

window.mergenXlsx = xlsx;
})();
