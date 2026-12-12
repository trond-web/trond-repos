// Enkle geometrifunksjoner i geografiske koordinater for små områder (lokalt plant).
import { mPerGradLon } from './kilder.js';

export function punktIRing(p, r) {
  let inne = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]; const [xj, yj] = r[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inne = !inne;
  }
  return inne;
}

// Avstand i meter fra punkt [lon, lat] til geometri (0 hvis inni en flate).
export function avstand(p, g) {
  const kx = mPerGradLon(p[1]); const ky = 111320;
  const dPunkt = (q) => Math.hypot((q[0] - p[0]) * kx, (q[1] - p[1]) * ky);
  const dSeg = (a, b) => {
    const ax = (a[0] - p[0]) * kx; const ay = (a[1] - p[1]) * ky; const bx = (b[0] - p[0]) * kx; const by = (b[1] - p[1]) * ky;
    const vx = bx - ax; const vy = by - ay; const l = vx * vx + vy * vy;
    const t = l ? Math.max(0, Math.min(1, -(ax * vx + ay * vy) / l)) : 0;
    return Math.hypot(ax + t * vx, ay + t * vy);
  };
  const linje = (l) => { let d = Infinity; for (let i = 1; i < l.length; i++) d = Math.min(d, dSeg(l[i - 1], l[i])); return l.length === 1 ? dPunkt(l[0]) : d; };
  switch (g.type) {
    case 'Point': return dPunkt(g.coordinates);
    case 'MultiPoint': return Math.min(...g.coordinates.map(dPunkt));
    case 'LineString': return linje(g.coordinates);
    case 'MultiLineString': return Math.min(...g.coordinates.map(linje));
    case 'Polygon': return avstand(p, { type: 'MultiPolygon', coordinates: [g.coordinates] });
    case 'MultiPolygon': {
      let d = Infinity;
      for (const poly of g.coordinates) {
        if (punktIRing(p, poly[0]) && !poly.slice(1).some((h) => punktIRing(p, h))) return 0;
        for (const r of poly) d = Math.min(d, linje(r));
      }
      return d;
    }
    default: return Infinity;
  }
}

// Tyngdepunkt (enkelt snitt av hjørnene) – brukes til tester og etiketter.
export function midtpunkt(g) {
  const alle = [];
  const samle = (c) => (typeof c[0] === 'number' ? alle.push(c) : c.forEach(samle));
  samle(g.coordinates);
  return [alle.reduce((s, c) => s + c[0], 0) / alle.length, alle.reduce((s, c) => s + c[1], 0) / alle.length];
}
