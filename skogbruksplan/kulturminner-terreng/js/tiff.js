// Minimal GeoTIFF-leser for høydemodellen fra Kartverkets WCS: ukomprimert float32 (eller int16/uint16),
// lagret i fliser eller striper. Gir høydene som Float32Array og georeferansen (øvre venstre hjørne og pikselstørrelse).
// Ingen avhengigheter – kan testes i Node.

const TYPER = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 16: 8 };

export function lesGeoTiff(buf) {
  const ab = buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const dv = new DataView(ab);
  const bo = dv.getUint16(0);
  if (bo !== 0x4949 && bo !== 0x4d4d) throw new Error('Svaret er ikke en TIFF-fil');
  const le = bo === 0x4949;
  if (dv.getUint16(2, le) !== 42) throw new Error('BigTIFF støttes ikke');
  const ifd = dv.getUint32(4, le);
  const n = dv.getUint16(ifd, le);
  const tag = {};
  for (let i = 0; i < n; i++) {
    const p = ifd + 2 + i * 12;
    const id = dv.getUint16(p, le); const type = dv.getUint16(p + 2, le); const antall = dv.getUint32(p + 4, le);
    const str = (TYPER[type] || 1) * antall;
    const off = str <= 4 ? p + 8 : dv.getUint32(p + 8, le);
    const vals = [];
    for (let k = 0; k < antall; k++) {
      const q = off + k * (TYPER[type] || 1);
      switch (type) {
        case 3: vals.push(dv.getUint16(q, le)); break;
        case 4: vals.push(dv.getUint32(q, le)); break;
        case 8: vals.push(dv.getInt16(q, le)); break;
        case 9: vals.push(dv.getInt32(q, le)); break;
        case 11: vals.push(dv.getFloat32(q, le)); break;
        case 12: vals.push(dv.getFloat64(q, le)); break;
        case 2: vals.push(dv.getUint8(q)); break;
        default: vals.push(dv.getUint8(q));
      }
    }
    tag[id] = type === 2 ? String.fromCharCode(...vals).replace(/\0+$/, '') : vals;
  }
  const w = tag[256][0]; const h = tag[257][0];
  const bits = tag[258]?.[0] || 8; const format = tag[339]?.[0] || 1; const komp = tag[259]?.[0] || 1;
  if (komp !== 1) throw new Error(`Komprimert TIFF (kode ${komp}) støttes ikke`);
  if ((tag[277]?.[0] || 1) !== 1) throw new Error('Bare ett bånd støttes');
  const les = (q) => {
    if (format === 3 && bits === 32) return dv.getFloat32(q, le);
    if (format === 3 && bits === 64) return dv.getFloat64(q, le);
    if (format === 2 && bits === 16) return dv.getInt16(q, le);
    if (format === 1 && bits === 16) return dv.getUint16(q, le);
    if (format === 2 && bits === 32) return dv.getInt32(q, le);
    throw new Error(`Ukjent pikselformat (${bits} bit, format ${format})`);
  };
  const bpp = bits / 8;
  const z = new Float32Array(w * h);
  if (tag[322]) { // fliser
    const tw = tag[322][0]; const th = tag[323][0]; const offs = tag[324];
    const per = Math.ceil(w / tw);
    offs.forEach((o, t) => {
      const x0 = (t % per) * tw; const y0 = Math.floor(t / per) * th;
      for (let y = 0; y < th && y0 + y < h; y++) for (let x = 0; x < tw && x0 + x < w; x++) z[(y0 + y) * w + x0 + x] = les(o + (y * tw + x) * bpp);
    });
  } else { // striper
    const rps = tag[278]?.[0] || h; const offs = tag[273];
    offs.forEach((o, s) => {
      for (let y = 0; y < rps && s * rps + y < h; y++) for (let x = 0; x < w; x++) z[(s * rps + y) * w + x] = les(o + (y * w + x) * bpp);
    });
  }
  const skala = tag[33550] || [1, 1]; const tie = tag[33922] || [0, 0, 0, 0, 0, 0];
  const nodata = tag[42113] != null ? Number(tag[42113]) : null;
  return { bredde: w, hoyde: h, z, x0: tie[3] - tie[0] * skala[0], y0: tie[4] + tie[1] * skala[1], dx: skala[0], dy: skala[1], nodata };
}
