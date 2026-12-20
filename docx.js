/* Pembuat .docx akta (tanpa pustaka) — meniru format akta notaris:
   Courier New 12, spasi 1,5, rata kiri-kanan, margin kiri lebar, garis "-----" di akhir paragraf sampai tepi kanan,
   judul bagian di tengah dengan garis di kedua sisi, penomoran bertingkat dengan indentasi menggantung, nomor halaman.

   Markah dalam teks template:
     # TEKS          judul tengah tebal (tanpa garis), mis. kepala akta
     ## TEKS         judul bagian/pasal di tengah dengan garis di kedua sisi
     > / >> / >>>    tingkat indentasi (taruh di awal baris)
     1. / a. / -     penanda nomor → indentasi menggantung
     !               di awal baris: tanpa garis di akhir paragraf (mis. tanda tangan)
     **tebal**       huruf tebal
     Label :: isi    baris rata tab (mis. "Direktur Utama : Nyonya …"), lanjutan baris sejajar setelah titik dua
*/
(function (root) {
  'use strict';
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const te = new TextEncoder();
  function zip(files) {
    const parts = [], central = []; let off = 0;
    for (const f of files) {
      const name = te.encode(f.name), data = typeof f.data === 'string' ? te.encode(f.data) : f.data, crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true);
      c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    }
    const csize = central.reduce((s, p) => s + p.length, 0);
    const e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, csize, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...central, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  /* ---------- parser markah → blok ---------- */
  const MARK = /^((?:\d+\.\d+\.?|\d+\.|\d+\)|[a-z]\.|[a-z]\)|[IVX]+\.|-|•))\s+/;
  function parse(text) {
    const out = [];
    String(text || '').replace(/\r/g, '').split('\n').forEach((raw) => {
      let s = raw.replace(/\s+$/, '');
      if (!s.trim()) { if (!out.length || out[out.length - 1].type !== 'blank') out.push({ type: 'blank' }); return; }
      if (/^##\s/.test(s)) return out.push({ type: 'heading', text: s.slice(3).trim() });
      if (/^#\s/.test(s)) return out.push({ type: 'title', text: s.slice(2).trim() });
      let nodash = false;
      if (s.startsWith('!')) { nodash = true; s = s.slice(1); }
      let level = 0; const lv = /^(>+)\s?/.exec(s); if (lv) { level = lv[1].length; s = s.slice(lv[0].length); }
      s = s.trim();
      if (s.includes('::')) { const i = s.indexOf('::'); return out.push({ type: 'para', level, marker: '', kv: [s.slice(0, i).trim(), s.slice(i + 2).trim()], text: '', dash: !nodash }); }
      const m = MARK.exec(s);
      out.push({ type: 'para', level, marker: m ? m[1] : '', text: m ? s.slice(m[0].length) : s, dash: !nodash });
    });
    while (out.length && out[out.length - 1].type === 'blank') out.pop();
    return out;
  }
  /* segmen tebal: [{t, b, miss}] */
  function segments(text) {
    const segs = [];
    String(text).split(/(\*\*[^*]+\*\*)/).filter(Boolean).forEach((p) => {
      const b = /^\*\*[^*]+\*\*$/.test(p); const t = b ? p.slice(2, -2) : p;
      t.split(/(\[[\w.]+\])/).filter(Boolean).forEach((q) => segs.push({ t: q, b, miss: /^\[[\w.]+\]$/.test(q) }));
    });
    return segs;
  }

  /* ---------- ukuran ---------- */
  const IND = 426; // langkah indentasi (twip) ≈ 0,75 cm, seperti akta asli
  const cmTw = (v, d) => Math.round((parseFloat(String(v == null ? '' : v).replace(',', '.')) || d) * 567);
  function geometry(opts) {
    // A3B = A3 booklet (lipat buku): lembar A3 mendatar, tiap halaman akta seukuran A4 tegak; margin kiri = sisi dalam (jilid)
    const pg = opts.page === 'F4' ? { w: 12190, h: 18710 } : opts.page === 'A3' ? { w: 16838, h: 23811 } : opts.page === 'A3B' ? { w: 23811, h: 16838, book: true } : { w: 11906, h: 16838 };
    const left = cmTw(opts.left, 7), right = cmTw(opts.right, 0.75);
    return { pg, left, right, top: cmTw(opts.top, 2.3), bottom: cmTw(opts.bottom, 1.5), width: (pg.book ? Math.floor(pg.w / 2) : pg.w) - left - right };
  }
  const KVW = 16 * 144; // lebar label 16 huruf
  function indentOf(b) {
    if (b.kv) return { left: IND * b.level + KVW + 288, hanging: KVW + 288 };
    if (b.marker) return { left: IND * (b.level + 1), hanging: IND };
    return { left: IND * b.level, hanging: 0 };
  }

  /* ---------- WordprocessingML ---------- */
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rpr = (o, sz) => `<w:rPr><w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}"/>${o.b ? '<w:b/><w:bCs/>' : ''}${o.miss ? '<w:highlight w:val="yellow"/>' : ''}<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/><w:lang w:val="id-ID"/></w:rPr>`;
  const run = (t, o, sz) => `<w:r>${rpr(o, sz)}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
  const tabRun = (o, sz) => `<w:r>${rpr(o, sz)}<w:tab/></w:r>`;
  function runsOf(text, font, sz, forceBold) { return segments(text).map((s) => run(s.t, { font, b: s.b || forceBold, miss: s.miss }, sz)).join(''); }
  const spacing = (line) => `<w:spacing w:before="0" w:after="0" w:line="${line}" w:lineRule="auto"/>`;

  function paraXml(b, g, o) {
    const sz = o.size * 2, font = o.font;
    if (b.type === 'blank') return `<w:p><w:pPr>${spacing(o.line)}</w:pPr></w:p>`;
    if (b.type === 'title') return `<w:p><w:pPr><w:keepNext/>${spacing(o.line)}<w:jc w:val="center"/></w:pPr>${runsOf(b.text, font, sz, true)}</w:p>`;
    if (b.type === 'heading') {
      const tabs = `<w:tabs><w:tab w:val="center" w:leader="hyphen" w:pos="${Math.round(g.width / 2)}"/><w:tab w:val="right" w:leader="hyphen" w:pos="${g.width}"/></w:tabs>`;
      return `<w:p><w:pPr><w:keepNext/>${tabs}${spacing(o.line)}<w:ind w:left="0" w:right="0"/></w:pPr>${tabRun({ font }, sz)}${run(' ', { font }, sz)}${runsOf(b.text, font, sz, true)}${run(' ', { font }, sz)}${tabRun({ font }, sz)}</w:p>`;
    }
    const ind = indentOf(b);
    const tabs = [];
    if (b.kv) tabs.push(`<w:tab w:val="left" w:pos="${IND * b.level + KVW}"/>`, `<w:tab w:val="left" w:pos="${ind.left}"/>`);
    if (b.marker) tabs.push(`<w:tab w:val="left" w:pos="${ind.left}"/>`);
    if (b.dash && o.dash) tabs.push(`<w:tab w:val="right" w:leader="hyphen" w:pos="${g.width}"/>`);
    const pPr = `<w:pPr><w:widowControl w:val="0"/>${tabs.length ? `<w:tabs>${tabs.join('')}</w:tabs>` : ''}${spacing(o.line)}<w:ind w:left="${ind.left}" ${ind.hanging ? `w:hanging="${ind.hanging}"` : 'w:firstLine="0"'} w:right="0"/><w:jc w:val="${b.kv ? 'left' : 'both'}"/></w:pPr>`;
    const head = b.kv ? runsOf(b.kv[0], font, sz) + tabRun({ font }, sz) + run(':', { font }, sz) + tabRun({ font }, sz) + runsOf(b.kv[1], font, sz) : '';
    const body = (b.marker ? run(b.marker, { font }, sz) + tabRun({ font }, sz) : '') + head + runsOf(b.text, font, sz) + (b.dash && o.dash ? tabRun({ font }, sz) : '');
    return `<w:p>${pPr}${body}</w:p>`;
  }

  function build(text, opts = {}) {
    const o = { font: opts.font || 'Courier New', size: Number(opts.size) || 12, line: Math.round((Number(String(opts.spacing || '1.5').replace(',', '.')) || 1.5) * 240), dash: opts.dash !== false };
    const g = geometry(opts);
    const blocks = parse(text);
    const body = blocks.map((b) => paraXml(b, g, o)).join('');
    const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const sect = `<w:sectPr>${opts.pageNumbers === false ? '' : '<w:footerReference w:type="default" r:id="rId2"/>'}<w:pgSz w:w="${g.pg.w}" w:h="${g.pg.h}"${g.pg.book ? ' w:orient="landscape"' : ''}/><w:pgMar w:top="${g.top}" w:right="${g.right}" w:bottom="${g.bottom}" w:left="${g.left}" w:header="708" w:footer="400" w:gutter="0"/></w:sectPr>`;
    const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${body}${sect}</w:body></w:document>`;
    const footer = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${W}><w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r>${rpr({ font: 'Times New Roman' }, 20)}<w:fldChar w:fldCharType="begin"/></w:r><w:r>${rpr({ font: 'Times New Roman' }, 20)}<w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r>${rpr({ font: 'Times New Roman' }, 20)}<w:fldChar w:fldCharType="separate"/></w:r><w:r>${rpr({ font: 'Times New Roman' }, 20)}<w:t>1</w:t></w:r><w:r>${rpr({ font: 'Times New Roman' }, 20)}<w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${o.font}" w:hAnsi="${o.font}" w:cs="${o.font}"/><w:sz w:val="${o.size * 2}"/><w:szCs w:val="${o.size * 2}"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr>${spacing(o.line)}</w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`;
    return zip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/><Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>' },
      { name: 'word/document.xml', data: doc },
      { name: 'word/styles.xml', data: styles },
      { name: 'word/footer1.xml', data: footer },
      { name: 'word/settings.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:defaultTabStop w:val="720"/>${g.pg.book ? '<w:bookFoldPrinting/>' : ''}<w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>` },
    ]);
  }

  /* ---------- pratinjau HTML (huruf mono: baris dipotong seperti di kertas, garis "-" diisi sampai tepi) ---------- */
  function preview(text, opts = {}) {
    const g = geometry(opts);
    const size = Number(opts.size) || 12;
    const charTw = size * 20 * 0.6; // lebar 1 huruf Courier = 0,6 em
    const cols = Math.floor(g.width / charTw);
    const indCh = (tw) => Math.round(tw / charTw);
    const h = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const fmt = (toks) => toks.map((t) => (t.miss ? `<mark>${h(t.t)}</mark>` : t.b ? `<b>${h(t.t)}</b>` : h(t.t))).join('');
    const lines = [];
    parse(text).forEach((b) => {
      if (b.type === 'blank') return lines.push('');
      if (b.type === 'title') { const t = b.text.replace(/\*\*/g, ''); const pad = Math.max(0, Math.floor((cols - t.length) / 2)); return lines.push(' '.repeat(pad) + `<b>${h(t)}</b>`); }
      if (b.type === 'heading') { const t = ' ' + b.text.replace(/\*\*/g, '') + ' '; const l = Math.max(2, Math.floor((cols - t.length) / 2)); const r = Math.max(2, cols - t.length - l); return lines.push('-'.repeat(l) + `<b>${h(t)}</b>` + '-'.repeat(r)); }
      const ind = indentOf(b); const first = indCh(ind.left - ind.hanging), rest = indCh(ind.left);
      if (b.kv) { const lab = b.kv[0].replace(/\*\*/g, ''); b = Object.assign({}, b, { marker: (lab + ' '.repeat(Math.max(1, 16 - lab.length)) + ': ').slice(0, rest - first), text: b.kv[1], kvLabel: lab }); }
      // token: kata dengan status tebal
      const toks = []; segments(b.text).forEach((s) => s.t.split(/(\s+)/).filter((x) => x !== '').forEach((w) => toks.push({ t: w, b: s.b, miss: s.miss })));
      let cur = [], len = 0, isFirst = true;
      let lead = b.marker ? (b.marker + ' '.repeat(Math.max(b.kvLabel ? 0 : 1, rest - first - b.marker.length))) : '';
      const width = () => cols - (isFirst ? first : rest) - (isFirst ? lead.length : 0);
      const flush = (last) => {
        while (cur.length && /^\s+$/.test(cur[cur.length - 1].t)) { len -= cur[cur.length - 1].t.length; cur.pop(); }
        let line = ' '.repeat(isFirst ? first : rest) + (isFirst ? h(lead) : '') + fmt(cur);
        if (last && b.dash && opts.dash !== false) { const used = (isFirst ? first + lead.length : rest) + len; line += ' ' .repeat(0) + (cols - used > 0 ? '-'.repeat(cols - used) : ''); }
        lines.push(line); cur = []; len = 0; isFirst = false;
      };
      toks.forEach((t) => {
        if (/^\s+$/.test(t.t)) { if (len) { cur.push({ t: ' ' }); len += 1; } return; }
        if (len + t.t.length > width() && len) flush(false);
        cur.push(t); len += t.t.length;
      });
      flush(true);
    });
    return { html: lines.join('\n'), cols };
  }

  root.Docx = { build, zip, parse, preview };
})(typeof self !== 'undefined' ? self : this);
