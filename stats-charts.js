// Estadísticas de la portada. Datos: stats.json (tops de Spotify) e historial.json (letras del día).
async function renderStats(data) {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const RANGES = [['long_term', '12 meses'], ['medium_term', '6 meses'], ['short_term', '4 semanas']];

  // Nombre -> lista de canciones, de más a menos
  const group = (songs) => {
    const by = new Map();
    songs.forEach((s) => by.set(s.artist, [...(by.get(s.artist) || []), s.track]));
    return [...by].sort((a, b) => b[1].length - a[1].length);
  };
  const bars = (rows, tip) => {
    const max = rows[0]?.[1].length || 1;
    return `<ul class="st-bars">${rows.map(([name, songs]) => `<li tabindex="0" data-tip="${esc(tip(name, songs))}">
      <span class="st-name">${esc(name)}</span>
      <span class="st-track"><span class="st-bar" style="width:${songs.length / max * 100}%"></span>${songs.length}</span></li>`).join('')}</ul>`;
  };

  // ── Canciones por artista ──
  const songs = (range) => {
    $('st-songs').innerHTML = bars(group(data.tracks[range] || []), (name, list) => `${name}: ${list.join(' · ')}`);
  };
  const pills = document.querySelectorAll('.st-pills .pill');
  pills.forEach((p) => p.addEventListener('click', () => {
    pills.forEach((x) => { x.classList.toggle('active', x === p); x.setAttribute('aria-pressed', x === p); });
    songs(p.dataset.range);
  }));
  songs('short_term');

  // ── Puestos ──
  const position = (name, range) => (data.artists[range] || []).findIndex((a) => a.name === name) + 1; // 0 = fuera
  const artists = (data.artists.short_term || []).map(({ name }) => {
    const ranks = RANGES.map(([r]) => position(name, r));
    const before = ranks.slice(0, 2).find(Boolean);
    return { name, ranks, up: !before || ranks[2] < before };
  });
  const place = (n) => n ? `${n}.º` : 'fuera del top 10';
  function drawRanks() {
    const box = $('st-ranks'), W = Math.max(box.clientWidth, 280), narrow = W < 520;
    const left = 30, right = narrow ? 132 : 190, top = 30, step = 30, H = top + step * 9 + 16;
    const x = (i) => left + 8 + (W - left - right - 8) * i / 2, y = (n) => top + step * (n - 1);
    const label = (s) => narrow && s.length > 16 ? `${s.slice(0, 15)}…` : s;
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="group" aria-label="Puesto de cada artista en 12 meses, 6 meses y 4 semanas">
      ${RANGES.map(([, t], i) => `<text class="axis" x="${x(i)}" y="10" text-anchor="middle">${narrow ? t.replace(' meses', ' m').replace(' semanas', ' sem') : t}</text>
        <line class="grid" x1="${x(i)}" x2="${x(i)}" y1="${top - 8}" y2="${H - 8}"/>`).join('')}
      ${[...Array(10)].map((_, i) => `<text class="axis" x="${left - 10}" y="${y(i + 1) + 4}" text-anchor="end">${i + 1}</text>`).join('')}
      ${artists.map((a) => {
        const pts = a.ranks.map((n, i) => n && [x(i), y(n)]);
        // Solo se unen periodos seguidos: un hueco significa que estaba fuera del top 10
        const d = [0, 1].filter((i) => pts[i] && pts[i + 1]).map((i) => `M${pts[i]}L${pts[i + 1]}`).join('');
        const tip = `${a.name}: ${RANGES.map(([, t], i) => `${t}, ${place(a.ranks[i])}`).join(' · ')}`;
        return `<g class="serie${a.up ? ' up' : ''}" tabindex="0" aria-label="${esc(tip)}" data-tip="${esc(tip)}">
          ${d ? `<path class="hit" d="${d}" style="stroke:transparent;stroke-width:18"/><path d="${d}"/>` : ''}
          ${pts.filter(Boolean).map(([cx, cy]) => `<circle cx="${cx}" cy="${cy}" r="5"/>`).join('')}
          <text x="${x(2) + 14}" y="${y(a.ranks[2]) + 4}">${esc(label(a.name))}</text></g>`;
      }).join('')}</svg>`;
  }
  $('st-ranks-table').innerHTML = `<table><tr><th>Artista</th>${RANGES.map(([, t]) => `<th>${t}</th>`).join('')}</tr>
    ${artists.map((a) => `<tr><td>${esc(a.name)}</td>${a.ranks.map((n) => `<td>${n || 'fuera'}</td>`).join('')}</tr>`).join('')}</table>`;

  // ── Letras del día ──
  let history = [];
  try {
    const res = await fetch(`historial.json?t=${Date.now()}`);
    if (res.ok) history = await res.json();
  } catch { /* sin historial, el resto se ve igual */ }
  const lyrics = group(history);
  if (history.length) {
    const since = new Date(`${history[0].date}T12:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    $('st-lyrics-sub').textContent = `${history.length} días con letra desde el ${since}. Los 8 artistas que más salen`;
    $('st-lyrics').innerHTML = bars(lyrics.slice(0, 8), (name, list) => {
      const n = new Set(list).size;
      return `${name}: ${list.length} días, ${n} ${n === 1 ? 'canción distinta' : 'canciones distintas'}`;
    });
  } else $('st-lyrics').closest('.st-card').hidden = true;

  // ── Resumen ──
  const track = data.tracks.short_term?.[0], repeated = group(history.map((h) => ({ artist: `${h.track}\n${h.artist}`, track: h.date })))[0];
  const always = artists.filter((a) => a.ranks.every(Boolean)).length;
  $('st-tiles').innerHTML = [
    artists[0] && ['Artista n.º 1', artists[0].name, 'últimas 4 semanas'],
    track && ['Canción n.º 1', track.track, `${track.artist} · últimas 4 semanas`],
    artists.length && ['Fijos en mi top', `${always} de ${artists.length}`, 'artistas de ahora que ya estaban a 6 y a 12 meses'],
    repeated && ['Letra más repetida', repeated[0].split('\n')[0], `${repeated[0].split('\n')[1]} · ${repeated[1].length} días`],
  ].filter(Boolean).map(([a, b, c]) => `<div class="st-tile"><small>${a}</small><strong>${esc(b)}</strong><small>${esc(c)}</small></div>`).join('');

  $('stats').hidden = false;
  drawRanks();
  let width = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; drawRanks(); } });

  // ── Detalle al pasar el ratón, tocar o llegar con el teclado ──
  const tip = $('st-tip');
  const show = (el, px, py) => {
    tip.textContent = el.dataset.tip;
    tip.classList.add('on');
    tip.style.left = '0'; // sin esto, el borde de la pantalla lo estrecha al medirlo
    tip.style.left = `${Math.max(8, Math.min(px + 14, innerWidth - tip.offsetWidth - 8))}px`;
    tip.style.top = `${py + 18 + tip.offsetHeight > innerHeight ? py - tip.offsetHeight - 12 : py + 18}px`;
  };
  $('stats').addEventListener('pointermove', (e) => {
    const el = e.target.closest('[data-tip]');
    el ? show(el, e.clientX, e.clientY) : tip.classList.remove('on');
  });
  $('stats').addEventListener('pointerleave', () => tip.classList.remove('on'));
  addEventListener('scroll', () => tip.classList.remove('on'), { passive: true });
  $('stats').addEventListener('focusin', (e) => {
    const el = e.target.closest('[data-tip]');
    if (el?.matches(':focus-visible')) { const r = el.getBoundingClientRect(); show(el, r.left + 20, r.bottom - 10); }
  });
  $('stats').addEventListener('focusout', () => tip.classList.remove('on'));
}
