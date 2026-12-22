// Posición del Sol y la Luna (fórmulas de baja precisión, error < 1°)
const Luna = (() => {
  const rad = Math.PI / 180, mod = (x) => ((x % 360) + 360) % 360;
  const SIGNOS = ['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis'];
  function longitudes(date) {
    const d = date.getTime() / 86400000 + 2440587.5 - 2451545.0;
    const g = mod(357.529 + 0.98560028 * d) * rad;
    const sol = mod(280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g));
    const L = 218.316 + 13.176396 * d, M = mod(134.963 + 13.064993 * d) * rad;
    const D = mod(297.850 + 12.190749 * d) * rad, F = mod(93.272 + 13.229350 * d) * rad;
    const luna = mod(L + 6.289 * Math.sin(M) + 1.274 * Math.sin(2 * D - M) + 0.658 * Math.sin(2 * D)
      + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(g) - 0.114 * Math.sin(2 * F));
    const km = 385001 - 20905 * Math.cos(M) - 3699 * Math.cos(2 * D - M) - 2956 * Math.cos(2 * D);
    return { sol, luna, km };
  }
  function phase(date) {
    const { sol, luna, km } = longitudes(date), angle = mod(luna - sol);
    const i = Math.floor(mod(angle + 22.5) / 45);
    return {
      phaseName: ['Luna Nueva','Creciente','Cuarto Creciente','Gibosa Creciente','Luna Llena','Gibosa Menguante','Cuarto Menguante','Menguante'][i],
      icon: ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][i],
      illumination: Math.round((1 - Math.cos(angle * rad)) / 2 * 100),
      age: Math.round(angle / 360 * 29.53), angle, km: Math.round(km / 100) * 100,
      signo: SIGNOS[Math.floor(luna / 30)],
    };
  }
  // Primer instante posterior a `from` en que la elongación cruza `target` (0 = nueva, 180 = llena)
  function next(from, target) {
    const off = (t) => mod(phase(new Date(t)).angle - target + 180) - 180;
    let t = from.getTime();
    for (let h = 0; h < 24 * 31; h++, t += 3600000) {
      const a = off(t), b = off(t + 3600000);
      if (a < 0 && b >= 0 && b - a < 90) return new Date(t + 3600000 * (-a / (b - a)));
    }
    return null;
  }
  return { phase, next };
})();
