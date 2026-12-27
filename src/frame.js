// Local metres <-> longitude, latitude (WGS84). Transverse Mercator, scale 1, as in pipeline/geo.py. Good to a millimetre here.
const a = 6378137, f = 1 / 298.257223563, n = f / (2 - f), A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64), al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240], e = 2 * Math.sqrt(n) / (1 + n), R = Math.PI / 180;
export function makeFrame([lon0, lat0]) {
  const go = (lon, lat) => { const p = lat * R, l = (lon - lon0) * R, t = Math.sinh(Math.atanh(Math.sin(p)) - e * Math.atanh(e * Math.sin(p))), xi = Math.atan2(t, Math.cos(l)), et = Math.atanh(Math.sin(l) / Math.hypot(1, t)); let E = et, N = xi; al.forEach((c, j) => { const k = 2 * (j + 1); E += c * Math.cos(k * xi) * Math.sinh(k * et); N += c * Math.sin(k * xi) * Math.cosh(k * et); }); return [A * E, A * N]; };
  const y0 = go(lon0, lat0)[1], fwd = (lon, lat) => { const q = go(lon, lat); return [q[0], q[1] - y0]; };
  const inv = (x, y) => { let lat = lat0 + y / 110700, lon = lon0 + x / (111320 * Math.cos(lat * R)); for (let k = 0; k < 6; k++) { const q = fwd(lon, lat), c = Math.cos(lat * R); lat += (y - q[1]) / 110700; lon += (x - q[0]) / (111320 * c); } return [lon, lat]; };
  return { fwd, inv };
}
