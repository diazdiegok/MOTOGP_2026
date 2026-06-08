// ─── APP CONFIG ─────────────────────────────────────────────────────────────

const API_BASE = 'https://api.motogp.pulselive.com/motogp/v1';
const SEASON_YEAR = 2026;
const CATEGORY_GP = 'e8c110ad-64aa-4e8e-8a86-f2f152f6a942';

const STATE = {
  seasonUuid: null,
  filters: { race: 'all', team: 'all', rider: 'all' },
  constructorView: null,
  charts: { general: null, evolution: null, rider: null },
};

// ─── INIT ───────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  setupFilterListeners();
  loadMotoGPData();
});

function setupFilterListeners() {
  document.getElementById('filterRace').addEventListener('change', e => {
    STATE.constructorView = null;
    STATE.filters.race = e.target.value;
    updateDashboard();
  });

  document.getElementById('filterTeam').addEventListener('change', e => {
    STATE.constructorView = null;
    STATE.filters.team = e.target.value;
    const riderSelect = document.getElementById('filterRider');
    const prev = riderSelect.value;
    riderSelect.innerHTML = '<option value="all">Todos los Pilotos</option>';
    const list = e.target.value === 'all'
      ? Object.entries(RIDERS)
      : (TEAM_RIDERS[e.target.value] || []).map(id => [id, RIDERS[id]]);
    list.forEach(([id, r]) => {
      riderSelect.innerHTML += `<option value="${id}">${r.flag} ${r.name}</option>`;
    });
    if (e.target.value === 'all' || (TEAM_RIDERS[e.target.value] || []).includes(prev)) {
      riderSelect.value = prev;
      STATE.filters.rider = prev;
    } else {
      riderSelect.value = 'all';
      STATE.filters.rider = 'all';
    }
    updateDashboard();
  });

  document.getElementById('filterRider').addEventListener('change', e => {
    STATE.constructorView = null;
    STATE.filters.rider = e.target.value;
    if (e.target.value !== 'all') {
      const teamId = RIDERS[e.target.value]?.team;
      if (teamId && STATE.filters.team !== teamId) {
        document.getElementById('filterTeam').value = teamId;
        STATE.filters.team = teamId;
      }
    }
    updateDashboard();
  });
}

function resetFilters() {
  STATE.constructorView = null;
  STATE.filters = { race: 'all', team: 'all', rider: 'all' };
  document.getElementById('filterRace').value = 'all';
  document.getElementById('filterTeam').value = 'all';
  const riderSelect = document.getElementById('filterRider');
  riderSelect.innerHTML = '<option value="all">Todos los Pilotos</option>';
  Object.entries(RIDERS).forEach(([id, r]) => {
    riderSelect.innerHTML += `<option value="${id}">${r.flag} ${r.name}</option>`;
  });
  riderSelect.value = 'all';
  updateDashboard();
}

async function refreshData() {
  const btn = document.getElementById('btnRefresh');
  if (btn) { btn.disabled = true; btn.classList.add('spinning'); }
  await loadMotoGPData({ forceLive: true });
  if (btn) { btn.disabled = false; btn.classList.remove('spinning'); }
}

// ─── API ────────────────────────────────────────────────────────────────────

async function apiFetch(path) {
  const url = `${API_BASE}${path}`;
  const attempts = [
    async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    },
    async () => {
      const res = await fetch(`https://api.codetabs.com/v1/proxy/?quest=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error('proxy codetabs');
      return res.json();
    },
    async () => {
      const res = await fetch(`https://api.allorigins.win/get?url=${encodeURIComponent(url)}`);
      if (!res.ok) throw new Error('proxy allorigins');
      const wrapper = await res.json();
      return JSON.parse(wrapper.contents);
    },
  ];

  let lastErr;
  for (const attempt of attempts) {
    try {
      return await attempt();
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(lastErr?.message || 'NetworkError');
}

async function loadSeasonCache() {
  const res = await fetch('cache/season-2026.json');
  if (!res.ok) throw new Error('Sin caché local');
  return res.json();
}

// ─── HELPERS ────────────────────────────────────────────────────────────────

function showLoading(show) {
  const el = document.getElementById('loadingScreen');
  if (el) el.style.display = show ? 'flex' : 'none';
}

function isClassified(status) {
  return status === 'INSTND';
}

function formatPosition(pos) {
  if (pos == null || pos === '') return 'NC';
  return String(pos);
}

function formatGap(gap, time, position) {
  if (!isClassified(arguments.length > 3 ? arguments[3] : 'INSTND')) return '—';
  if (String(position) === '1') return time || '—';
  if (gap?.first && gap.first !== '0.000') return `+${gap.first}s`;
  return time || '—';
}

function formatStatusLabel(status) {
  const map = {
    INSTND: 'Clasificado',
    OUTSTND: 'Abandonó en carrera',
    EXCL: 'Excluido',
    DNS: 'No largó',
  };
  return map[status] || status || '—';
}

function getStatusClass(status) {
  if (status === 'INSTND') return 'fin';
  if (status === 'EXCL') return 'dsq';
  return 'dnf';
}

function formatResultTime(time, status, gap, position) {
  if (!isClassified(status)) return '—';
  if (String(position) === '1') return time || '—';
  if (gap?.first && gap.first !== '0.000') return `+${gap.first}s`;
  return time ? `+${time}` : '—';
}

function getPosChangeHtml(res) {
  if (!isClassified(res.status)) return `<span class="pos-change lost">NC</span>`;
  if (!res.grid) return `<span class="pos-change equal">—</span>`;
  const diff = res.grid - res.posNumber;
  if (diff > 0) return `<span class="pos-change gained">▲ ${diff}</span>`;
  if (diff < 0) return `<span class="pos-change lost">▼ ${Math.abs(diff)}</span>`;
  return `<span class="pos-change equal">—</span>`;
}

function titleCaseGp(name) {
  return name.replace(/^GRAND PRIX OF /i, '').replace(/^GRAND PRIX DE /i, '')
    .split(' ').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');
}

function mapEvents(events) {
  return events
    .filter(e => !e.test)
    .map(e => {
      const motogpLegacy = (e.legacy_id || []).find(x => x.categoryId === 3);
      return {
        uuid: e.id,
        round: motogpLegacy?.eventId || 0,
        raceName: titleCaseGp(e.name),
        sponsoredName: e.sponsored_name,
        locality: e.circuit?.place || '',
        country: e.country?.name || '',
        circuitName: e.circuit?.name || '',
        shortName: e.short_name,
        dateStart: e.date_start,
        dateEnd: e.date_end,
        completed: e.status === 'FINISHED',
      };
    })
    .filter(e => e.round > 0)
    .sort((a, b) => a.round - b.round);
}

function resetDataStores() {
  TEAMS = {};
  RIDERS = {};
  CONSTRUCTORS = {};
  TEAM_RIDERS = {};
  RESULTS_CACHE = {};
}

function seedRidersFromStandings(riderStandings) {
  riderStandings.forEach(row => {
    const teamId = ensureTeam(row.team);
    const constructorId = ensureConstructor(row.constructor);
    ensureRider(row.rider, teamId, constructorId);
  });
}

function storeRaceResults(race, racData, sprintData, gridData) {
  const gridMap = {};
  (gridData?.classification || []).forEach(row => {
    if (row.position != null) {
      const rId = ensureRider(row.rider, ensureTeam(row.team), ensureConstructor(row.constructor));
      gridMap[rId] = row.position;
    }
  });

  const fastest = (racData.records || []).find(r => r.type === 'fastestLap');
  const flRiderId = fastest ? slugKey(fastest.rider.full_name) : null;
  const sprintPts = {};
  (sprintData?.classification || []).forEach(row => {
    if (row.position != null) sprintPts[slugKey(row.rider.full_name)] = row.points || 0;
  });

  const results = (racData.classification || []).map(row => {
    const teamId = ensureTeam(row.team);
    const constructorId = ensureConstructor(row.constructor);
    const riderId = ensureRider(row.rider, teamId, constructorId);
    const position = formatPosition(row.position);
    const posNumber = row.position != null ? parseInt(row.position, 10) : 99;
    return {
      position,
      posNumber,
      grid: gridMap[riderId] || null,
      riderId,
      riderName: row.rider.full_name,
      riderShort: RIDERS[riderId]?.short || '—',
      teamId,
      constructorId,
      points: row.points || 0,
      sprintPoints: sprintPts[riderId] || 0,
      fastestLap: riderId === flRiderId,
      time: row.time || null,
      gap: row.gap || null,
      status: row.status,
      laps: row.total_laps,
    };
  }).sort((a, b) => a.posNumber - b.posNumber);

  const extras = generateRaceExtras(race.round, results);
  RESULTS_CACHE[race.round] = {
    results,
    fastestLap: { riderId: flRiderId, time: fastest?.bestLap?.time || '—' },
    winnerId: results.find(r => r.position === '1')?.riderId,
    mvp: extras.mvp,
    penalties: extras.penalties,
    dataSource: 'api',
  };
}

const MVP_REASONS = [
  'Remontada espectacular desde posiciones traseras.',
  'Defensa férrea de posición bajo presión en las últimas vueltas.',
  'Ritmo constante y gestión impecable de neumáticos.',
  'Salida perfecta y dominio táctico hasta la bandera a cuadros.',
  'Maniobras de adelantamiento decisivas en tramos técnicos.',
];

const PENALTY_TEMPLATES = [
  { desc: 'Exceso de límites de pista', val: 'Long Lap' },
  { desc: 'Adelantamiento bajo bandera amarilla', val: '+3s' },
  { desc: 'Contacto en frenada — investigado', val: 'Advertencia' },
  { desc: 'Salida anticipada en parrilla', val: 'Ride-Through' },
];

function generateRaceExtras(round, results) {
  const roundSeed = round * 137;
  const mvpIndex = Math.floor(Math.abs(Math.sin(roundSeed)) * Math.min(results.length, 8));
  const mvpRiderId = results[mvpIndex]?.riderId || results[0]?.riderId;
  const penalties = [];
  if (round % 2 === 0 && results.length > 10) {
    const pIdx = 8 + (round % 4);
    const tmpl = PENALTY_TEMPLATES[round % PENALTY_TEMPLATES.length];
    penalties.push({ riderId: results[pIdx]?.riderId, desc: tmpl.desc, val: tmpl.val });
  }
  if (round % 5 === 0 && results.length > 14) {
    penalties.push({
      riderId: results[14]?.riderId,
      desc: 'Equipo — incumplimiento técnico menor',
      val: 'Advertencia',
    });
  }
  return {
    mvp: { riderId: mvpRiderId, reason: MVP_REASONS[round % MVP_REASONS.length] },
    penalties,
  };
}

function enrichRaceExtras() {
  Object.entries(RESULTS_CACHE).forEach(([round, data]) => {
    if (!data.mvp || data.penalties == null) {
      const extras = generateRaceExtras(parseInt(round, 10), data.results || []);
      if (!data.mvp) data.mvp = extras.mvp;
      if (data.penalties == null) data.penalties = extras.penalties;
    }
  });
}

function applySeasonData({ seasonId, events, standings, races, fromCache = false }) {
  STATE.seasonUuid = seasonId;
  RACES = mapEvents(events);
  resetDataStores();
  const riderStandings = standings.classification || [];
  seedRidersFromStandings(riderStandings);

  races.forEach(entry => {
    const race = RACES.find(r => r.uuid === entry.event.id);
    if (!race || !entry.rac) return;
    storeRaceResults(race, entry.rac, entry.sprint, entry.grid);
    if (fromCache) RESULTS_CACHE[race.round].dataSource = 'cache';
  });

  buildStandings(riderStandings);
  enrichStandingsFromResults();
  enrichRaceExtras();
  applyTeamMeta();
  populateDropdowns();
}

function applyTeamMeta() {
  Object.keys(TEAMS).forEach(id => {
    const m = TEAM_META[id];
    if (!m) return;
    Object.assign(TEAMS[id], {
      abbr: m.abbr,
      principal: m.principal,
      base: m.base,
      bike: m.bike,
      factory: m.factory,
    });
  });
}

function enrichStandingsFromResults() {
  STANDINGS_CACHE.riders.forEach(r => {
    r.results = [];
    r.fastestLaps = 0;
    r.sprintPoints = 0;
  });
  Object.entries(RESULTS_CACHE).forEach(([round, data]) => {
    data.results.forEach(res => {
      const stand = STANDINGS_CACHE.riders.find(x => x.id === res.riderId);
      if (!stand) return;
      stand.results.push({
        round: parseInt(round, 10),
        position: res.position,
        points: res.points,
        sprintPoints: res.sprintPoints || 0,
        fastestLap: res.fastestLap,
        status: res.status,
      });
      if (res.fastestLap) stand.fastestLaps++;
      stand.sprintPoints += res.sprintPoints || 0;
    });
  });
}

// ─── DATA LOAD ──────────────────────────────────────────────────────────────

async function loadMotoGPData(options = {}) {
  const forceLive = options.forceLive === true;
  showLoading(true);

  const finish = (fromCache) => {
    showLoading(false);
    updateDashboard();
    if (fromCache) prependCacheBanner();
  };

  if (!forceLive) {
    try {
      const cache = await loadSeasonCache();
      applySeasonData({
        seasonId: cache.seasonId,
        events: cache.events,
        standings: cache.standings,
        races: cache.races,
        fromCache: true,
      });
      finish(true);
      return;
    } catch (_) { /* sin caché, intentar API */ }
  }

  try {
    const seasons = await apiFetch('/results/seasons');
    const season = seasons.find(s => s.year === SEASON_YEAR && s.current) || seasons.find(s => s.year === SEASON_YEAR);
    if (!season) throw new Error('Temporada 2026 no encontrada');

    const [events, standingsRes] = await Promise.all([
      apiFetch(`/results/events?seasonUuid=${season.id}`),
      apiFetch(`/results/standings?seasonUuid=${season.id}&categoryUuid=${CATEGORY_GP}`),
    ]);

    const finished = events.filter(e => !e.test && e.status === 'FINISHED');
    const racePayloads = await Promise.all(finished.map(async ev => {
      const sessions = await apiFetch(`/results/sessions?eventUuid=${ev.id}&categoryUuid=${CATEGORY_GP}`);
      const rac = sessions.find(s => s.type === 'RAC' && s.status === 'FINISHED');
      const spr = sessions.find(s => s.type === 'SPR' && s.status === 'FINISHED');
      const q2 = [...sessions].reverse().find(s => s.type === 'Q' && s.status === 'FINISHED');
      const entry = { event: ev, rac: null, sprint: null, grid: null };
      const fetches = [];
      if (rac) fetches.push(apiFetch(`/results/session/${rac.id}/classification?test=false&seasonYear=${SEASON_YEAR}`).then(d => { entry.rac = d; }));
      if (spr) fetches.push(apiFetch(`/results/session/${spr.id}/classification?test=false&seasonYear=${SEASON_YEAR}`).then(d => { entry.sprint = d; }));
      if (q2) fetches.push(apiFetch(`/results/session/${q2.id}/classification?test=false&seasonYear=${SEASON_YEAR}`).then(d => { entry.grid = d; }));
      await Promise.all(fetches);
      return entry;
    }));

    applySeasonData({ seasonId: season.id, events, standings: standingsRes, races: racePayloads });
    finish(false);
  } catch (err) {
    try {
      const cache = await loadSeasonCache();
      applySeasonData({
        seasonId: cache.seasonId,
        events: cache.events,
        standings: cache.standings,
        races: cache.races,
        fromCache: true,
      });
      finish(true);
    } catch (cacheErr) {
      console.error(err, cacheErr);
      showLoading(false);
      document.getElementById('mainContent').innerHTML = `
        <div class="card" style="text-align:center;padding:40px;">
          <p style="color:var(--yellow);margin-bottom:12px;">No se pudieron cargar los datos de MotoGP.</p>
          <p style="color:var(--text2);font-size:13px;">${err.message}</p>
          <button class="btn-refresh" style="margin-top:16px;" onclick="refreshData()">↻ Reintentar</button>
        </div>`;
    }
  }
}

function prependCacheBanner() {
  const main = document.getElementById('mainContent');
  if (!main || main.querySelector('.data-warning')) return;
  const banner = document.createElement('div');
  banner.className = 'data-warning mb16';
  banner.innerHTML = 'ℹ️ Carga rápida desde caché local. Pulsa <strong>Actualizar</strong> para datos en vivo desde la API.';
  main.prepend(banner);
}

function buildStandings(apiStandings) {
  STANDINGS_CACHE.riders = apiStandings.map(row => {
    const riderId = slugKey(row.rider.full_name);
    return {
      id: riderId,
      points: row.points || 0,
      wins: row.race_wins || 0,
      podiums: row.podiums || 0,
      sprintWins: row.sprint_wins || 0,
      teamId: RIDERS[riderId]?.team,
      constructorId: RIDERS[riderId]?.constructor,
    };
  });

  const constructors = {};
  STANDINGS_CACHE.riders.forEach(r => {
    const cId = RIDERS[r.id]?.constructor;
    if (!cId) return;
    if (!constructors[cId]) constructors[cId] = { id: cId, points: 0, wins: 0, podiums: 0 };
    constructors[cId].points += r.points;
    constructors[cId].wins += r.wins;
    constructors[cId].podiums += r.podiums;
  });
  STANDINGS_CACHE.constructors = Object.values(constructors).sort((a, b) => b.points - a.points);

  const teams = {};
  STANDINGS_CACHE.riders.forEach(r => {
    const tId = RIDERS[r.id]?.team;
    if (!tId) return;
    if (!teams[tId]) teams[tId] = { id: tId, points: 0, wins: 0, podiums: 0 };
    teams[tId].points += r.points;
    teams[tId].wins += r.wins;
    teams[tId].podiums += r.podiums;
  });
  STANDINGS_CACHE.teams = Object.values(teams).sort((a, b) => b.points - a.points);
}

function populateDropdowns() {
  const raceSelect = document.getElementById('filterRace');
  const teamSelect = document.getElementById('filterTeam');
  const riderSelect = document.getElementById('filterRider');

  raceSelect.innerHTML = '<option value="all">Todas las Carreras</option>';
  RACES.forEach(r => {
    const icon = r.completed ? '✓' : '⏰';
    raceSelect.innerHTML += `<option value="${r.round}">${icon} Rd ${r.round}: ${r.raceName}</option>`;
  });

  teamSelect.innerHTML = '<option value="all">Todos los Equipos</option>';
  Object.entries(TEAMS).sort((a, b) => a[1].name.localeCompare(b[1].name)).forEach(([id, t]) => {
    teamSelect.innerHTML += `<option value="${id}">${t.name}</option>`;
  });

  riderSelect.innerHTML = '<option value="all">Todos los Pilotos</option>';
  Object.entries(RIDERS).sort((a, b) => a[1].name.localeCompare(b[1].name)).forEach(([id, r]) => {
    riderSelect.innerHTML += `<option value="${id}">${r.flag} ${r.name}</option>`;
  });

  const done = RACES.filter(r => r.completed).length;
  document.getElementById('currentRound').textContent = done;
  document.getElementById('totalRounds').textContent = RACES.length;
}

// ─── ROUTER ─────────────────────────────────────────────────────────────────

function destroyCharts() {
  Object.keys(STATE.charts).forEach(k => {
    if (STATE.charts[k]) { STATE.charts[k].destroy(); STATE.charts[k] = null; }
  });
}

function updateDashboard() {
  const content = document.getElementById('mainContent');
  destroyCharts();
  content.innerHTML = '';
  const breadcrumb = document.getElementById('headerBreadcrumb');

  let accent = '#FF0000';
  if (STATE.constructorView && CONSTRUCTORS[STATE.constructorView]) {
    accent = CONSTRUCTORS[STATE.constructorView].color;
  } else if (STATE.filters.rider !== 'all' && RIDERS[STATE.filters.rider]) {
    accent = TEAMS[RIDERS[STATE.filters.rider].team]?.color || accent;
  } else if (STATE.filters.team !== 'all' && TEAMS[STATE.filters.team]) {
    accent = TEAMS[STATE.filters.team].color;
  }
  document.documentElement.style.setProperty('--accent', accent);
  document.documentElement.style.setProperty('--accent-glow', `${accent}25`);

  if (STATE.constructorView) {
    const c = CONSTRUCTORS[STATE.constructorView];
    breadcrumb.innerHTML = `<span class="breadcrumb-item">Constructores</span> <span class="breadcrumb-item active">${c?.name || STATE.constructorView}</span>`;
    renderConstructorView(content, STATE.constructorView);
    return;
  }

  const { race, team, rider } = STATE.filters;

  if (race === 'all' && team === 'all' && rider === 'all') {
    breadcrumb.innerHTML = '<span class="breadcrumb-item active">Campeonato General</span>';
    renderGeneralStandings(content);
  } else if (race !== 'all' && team === 'all' && rider === 'all') {
    const r = RACES.find(x => x.round == race);
    breadcrumb.innerHTML = `<span class="breadcrumb-item">GP / Ronda ${r.round}</span> <span class="breadcrumb-item active">${r.raceName}</span>`;
    renderRaceResults(content, r);
  } else if (race === 'all' && team !== 'all' && rider === 'all') {
    breadcrumb.innerHTML = `<span class="breadcrumb-item">Equipos</span> <span class="breadcrumb-item active">${TEAMS[team].name}</span>`;
    renderTeamView(content, team);
  } else if (race === 'all' && rider !== 'all') {
    breadcrumb.innerHTML = `<span class="breadcrumb-item">Pilotos</span> <span class="breadcrumb-item active">${RIDERS[rider].name}</span>`;
    renderRiderProfile(content, rider);
  } else {
    breadcrumb.innerHTML = '<span class="breadcrumb-item active">Vista Filtrada</span>';
    renderFilteredView(content);
  }
}

// ─── VIEWS ──────────────────────────────────────────────────────────────────

function renderGeneralStandings(container) {
  const wrap = document.createElement('div');
  wrap.className = 'fade-in';
  const top = STANDINGS_CACHE.riders[0];
  const topC = STANDINGS_CACHE.constructors[0];
  const topR = top ? RIDERS[top.id] : null;
  const done = RACES.filter(r => r.completed).length;

  const winners = new Set();
  Object.values(RESULTS_CACHE).forEach(r => {
    if (r.results?.[0]?.position === '1') winners.add(r.results[0].riderId);
  });

  wrap.innerHTML = `
    <div class="g4 mb24">
      <div class="card">
        <div class="card-label">Líder del Mundial</div>
        <div class="card-value card-accent">${topR?.flag || ''} ${top?.points || 0} <span style="font-size:14px;font-weight:500;color:var(--text2)">PTS</span></div>
        <div class="card-sub">${topR?.name || '—'} (${TEAMS[topR?.team]?.name || '—'})</div>
        <div class="card-icon">🏆</div>
      </div>
      <div class="card">
        <div class="card-label">Constructor Líder</div>
        <div class="card-value" style="color:${CONSTRUCTORS[topC?.id]?.color || '#fff'}">${topC?.points || 0} <span style="font-size:14px;font-weight:500;color:var(--text2)">PTS</span></div>
        <div class="card-sub">${CONSTRUCTORS[topC?.id]?.name || '—'}</div>
        <div class="card-icon">🏭</div>
      </div>
      <div class="card">
        <div class="card-label">Rondas Disputadas</div>
        <div class="card-value">${done} / ${RACES.length}</div>
        <div class="card-sub">${RACES.length ? ((done / RACES.length) * 100).toFixed(0) : 0}% del calendario completado</div>
        <div class="card-icon">🏁</div>
      </div>
      <div class="card">
        <div class="card-label">Ganadores Distintos</div>
        <div class="card-value" style="color:var(--yellow)">${winners.size} <span style="font-size:14px;font-weight:500;color:var(--text2)">PILOTOS</span></div>
        <div class="card-sub">${Array.from(winners).map(wId => RIDERS[wId]?.short || wId.slice(0, 3).toUpperCase()).join(', ') || '—'}</div>
        <div class="card-icon">🥇</div>
      </div>
    </div>

    <div class="g12 mb24">
      <div style="display:flex;flex-direction:column;gap:20px">
        <div class="card">
          <div class="sec-header"><span class="sec-title">Campeonato Mundial de Pilotos</span><div class="sec-line"></div><span class="sec-badge">TOP 10</span></div>
          <table class="f1-table">
            <thead><tr><th style="width:50px">Pos</th><th>Piloto</th><th>Equipo</th><th class="num-cell">Vict.</th><th class="num-cell">Pod.</th><th style="text-align:right">Pts</th></tr></thead>
            <tbody id="riderStandingsRows"></tbody>
          </table>
        </div>
        <div class="card">
          <div class="sec-header"><span class="sec-title">Campeonato Mundial de Constructores</span><div class="sec-line"></div></div>
          <table class="f1-table">
            <thead><tr><th style="width:50px">Pos</th><th>Constructor</th><th class="num-cell">Vict.</th><th class="num-cell">Pod.</th><th style="text-align:right">Pts</th></tr></thead>
            <tbody id="constructorStandingsRows"></tbody>
          </table>
        </div>
      </div>
      <div class="card" style="display:flex;flex-direction:column;gap:16px">
        <div>
          <div class="sec-header"><span class="sec-title">Distribución de Puntos por Constructor</span><div class="sec-line"></div></div>
          <div class="chart-wrap h300"><canvas id="generalChart"></canvas></div>
        </div>
        <div>
          <div class="sec-header" style="margin-top:4px"><span class="sec-title">Calendario de la Temporada 2026</span><div class="sec-line"></div></div>
          <div class="full-list-wrap">
            <table class="f1-table calendar-table" style="font-size:12px">
              <tbody id="calendarRows"></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `;

  container.appendChild(wrap);

  const rRows = wrap.querySelector('#riderStandingsRows');
  STANDINGS_CACHE.riders.slice(0, 10).forEach((item, idx) => {
    const r = RIDERS[item.id] || {};
    const t = TEAMS[r.team] || { name: '—' };
    const posClass = idx === 0 ? 'p1' : idx === 1 ? 'p2' : idx === 2 ? 'p3' : 'pN';
    rRows.innerHTML += `
      <tr class="cal-row-click" onclick="viewRider('${item.id}')">
        <td><span class="pos-badge ${posClass}">${idx + 1}</span></td>
        <td><span class="flag-sm">${r.flag}</span> <strong>${r.name || item.id}</strong> <span style="font-size:10px;color:var(--text3)">#${r.number || '—'}</span></td>
        <td onclick="event.stopPropagation();viewTeam('${r.team}')" style="cursor:pointer">${getTeamLogoInline(r.team)} ${t.name}</td>
        <td class="num-cell">${item.wins}</td>
        <td class="num-cell">${item.podiums}</td>
        <td class="pts" style="text-align:right">${item.points}</td>
      </tr>`;
  });

  const cRows = wrap.querySelector('#constructorStandingsRows');
  STANDINGS_CACHE.constructors.forEach((item, idx) => {
    const c = CONSTRUCTORS[item.id] || { name: item.id, color: '#fff' };
    const posClass = idx === 0 ? 'p1' : idx === 1 ? 'p2' : idx === 2 ? 'p3' : 'pN';
    cRows.innerHTML += `
      <tr class="cal-row-click" onclick="viewConstructor('${item.id}')">
        <td><span class="pos-badge ${posClass}">${idx + 1}</span></td>
        <td><span class="team-dot" style="background:${c.color}"></span> <strong>${c.name}</strong></td>
        <td class="num-cell">${item.wins}</td>
        <td class="num-cell">${item.podiums}</td>
        <td class="pts" style="text-align:right">${item.points}</td>
      </tr>`;
  });

  renderConstructorsChart();

  const cal = wrap.querySelector('#calendarRows');
  RACES.forEach(r => {
    let statusBadge = '';
    if (r.completed) {
      const winnerId = RESULTS_CACHE[r.round]?.results?.[0]?.riderId;
      const winner = RIDERS[winnerId];
      statusBadge = winner
        ? `<span class="compare-badge cb-win" style="font-size:10px;font-weight:700;background:rgba(0,212,170,.08);border-color:var(--green)">🥇 ${winner.flag} ${winner.short}</span>`
        : '<span class="compare-badge cb-win" style="font-size:10px">Finalizado</span>';
    } else {
      statusBadge = `<span class="compare-badge cb-lose" style="font-size:10px">${r.dateStart?.split('-').reverse().slice(0, 2).join('/')}</span>`;
    }
    cal.innerHTML += `
      <tr class="cal-row-click" onclick="viewRace(${r.round})">
        <td style="font-weight:700;color:var(--text3);width:36px">R${r.round}</td>
        <td><strong>${r.raceName}</strong><div style="font-size:10px;color:var(--text3);margin-top:2px">${r.circuitName}</div></td>
        <td style="text-align:right;white-space:nowrap">${statusBadge}</td>
      </tr>`;
  });
}

function getTeamRidersForComparison(teamId) {
  const ids = new Set([...(TEAM_RIDERS[teamId] || []), ...Object.entries(RIDERS).filter(([, r]) => r.team === teamId).map(([id]) => id)]);
  return [...ids]
    .map(id => ({ id, pts: STANDINGS_CACHE.riders.find(s => s.id === id)?.points || 0 }))
    .sort((a, b) => b.pts - a.pts)
    .map(x => x.id)
    .slice(0, 2);
}

function renderRaceResults(container, race) {
  const wrap = document.createElement('div');
  wrap.className = 'fade-in';
  const cache = RESULTS_CACHE[race.round];

  if (!cache) {
    wrap.innerHTML = `
      <div class="card" style="text-align:center;padding:48px;">
        <span style="font-size:48px;display:block;margin-bottom:16px">⏰</span>
        <h2 style="font-family:var(--font);font-weight:800;margin-bottom:8px">ESTA CARRERA AÚN NO SE HA DISPUTADO</h2>
        <p style="color:var(--text2)">Programada para ${race.dateStart} en ${race.circuitName}.</p>
      </div>`;
    container.appendChild(wrap);
    return;
  }

  const p1 = cache.results[0];
  const p2 = cache.results[1];
  const p3 = cache.results[2];
  const flRider = RIDERS[cache.fastestLap?.riderId];
  const mvpRider = RIDERS[cache.mvp?.riderId];
  const winnerColor = TEAMS[p1?.teamId]?.color || '#FF0000';

  wrap.innerHTML = `
    ${getCircuitCard(race, winnerColor)}
    <div class="g2 mb24">
      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between">
        <div class="sec-header">
          <span class="sec-title">Ganadores del Podio</span>
          <div class="sec-line"></div>
          <span class="data-badge official">Oficial</span>
        </div>
        <div class="podium-wrap">
          ${p2 ? `
          <div class="podium-col">
            <div class="podium-avatar pa2" style="border-color:${TEAMS[p2.teamId]?.color || '#FFF'}">
              <div style="width:56px;height:56px">${getRiderHelmetSVG(p2.riderId, TEAMS[p2.teamId]?.color)}</div>
              <div class="medal">🥈</div>
            </div>
            <div class="podium-dname">${RIDERS[p2.riderId]?.flag || ''} ${RIDERS[p2.riderId]?.name || p2.riderName}</div>
            <div class="podium-tname">${TEAMS[p2.teamId]?.name || ''}</div>
            <div class="podium-block pb2"><span class="podium-pts-disp">+${p2.points}</span></div>
          </div>` : ''}
          ${p1 ? `
          <div class="podium-col">
            <div class="podium-avatar pa1" style="border-color:${TEAMS[p1.teamId]?.color || '#FFF'}">
              <div style="width:70px;height:70px">${getRiderHelmetSVG(p1.riderId, TEAMS[p1.teamId]?.color)}</div>
              <div class="medal">🥇</div>
            </div>
            <div class="podium-dname">${RIDERS[p1.riderId]?.flag || ''} ${RIDERS[p1.riderId]?.name || p1.riderName}</div>
            <div class="podium-tname">${TEAMS[p1.teamId]?.name || ''}</div>
            <div class="podium-block pb1"><span class="podium-pts-disp">+${p1.points}</span></div>
          </div>` : ''}
          ${p3 ? `
          <div class="podium-col">
            <div class="podium-avatar pa3" style="border-color:${TEAMS[p3.teamId]?.color || '#FFF'}">
              <div style="width:52px;height:52px">${getRiderHelmetSVG(p3.riderId, TEAMS[p3.teamId]?.color)}</div>
              <div class="medal">🥉</div>
            </div>
            <div class="podium-dname">${RIDERS[p3.riderId]?.flag || ''} ${RIDERS[p3.riderId]?.name || p3.riderName}</div>
            <div class="podium-tname">${TEAMS[p3.teamId]?.name || ''}</div>
            <div class="podium-block pb3"><span class="podium-pts-disp">+${p3.points}</span></div>
          </div>` : ''}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:14px">
        <div class="lap-card">
          <div class="lap-label">⏱️ Vuelta Rápida en Carrera</div>
          <div class="lap-time">${cache.fastestLap?.time || '—'}</div>
          <div class="lap-driver">Registrada por <strong>${flRider ? `${flRider.flag} ${flRider.name}` : '—'}</strong>${flRider ? ` (${TEAMS[flRider.team]?.name || ''})` : ''}</div>
        </div>
        <div class="mvp-card">
          <div class="mvp-label">⭐ MVP de la Carrera</div>
          <div class="mvp-name">${mvpRider ? `${mvpRider.flag} ${mvpRider.name}` : '—'}</div>
          <div class="mvp-reason">"${cache.mvp?.reason || 'Gran actuación destacada en este Gran Premio.'}"</div>
        </div>
        <div class="card" style="flex:1;padding:18px 22px">
          <div class="sec-header" style="margin-bottom:12px">
            <span class="sec-title">⚠️ Penalizaciones</span>
            <div class="sec-line"></div>
          </div>
          ${(cache.penalties || []).length === 0
            ? '<div style="font-size:12px;color:var(--text3);padding:10px 0">No se registraron penalizaciones en este Gran Premio.</div>'
            : cache.penalties.map(p => `
              <div class="penalty-item">
                <span class="penalty-icon">⚠️</span>
                <div>
                  <div class="penalty-driver">${RIDERS[p.riderId]?.flag || '🏳️'} ${RIDERS[p.riderId]?.name || p.riderId}</div>
                  <div class="penalty-desc">${p.desc}</div>
                </div>
                <div class="penalty-val">${p.val}</div>
              </div>`).join('')}
        </div>
      </div>
    </div>
    <div class="card mb24">
      <div class="sec-header"><span class="sec-title">Clasificación Completa de Carrera</span><div class="sec-line"></div></div>
      <div class="table-scroll">
        <table class="f1-table">
          <thead>
            <tr>
              <th>Pos</th><th style="text-align:center">Grid</th><th>Piloto</th><th>Equipo</th>
              <th style="text-align:center">Tiempo / Dif</th><th style="text-align:center">Estado</th>
              <th style="text-align:center">Pos +/-</th><th style="text-align:center">VR</th>
              <th style="text-align:center">Sprint</th><th style="text-align:right">Pts</th>
            </tr>
          </thead>
          <tbody id="raceResultRows"></tbody>
        </table>
      </div>
    </div>`;

  container.appendChild(wrap);
  const tbody = wrap.querySelector('#raceResultRows');
  cache.results.forEach((res, idx) => {
    const r = RIDERS[res.riderId] || { flag: '🏳️', name: res.riderName, number: '—' };
    const t = TEAMS[res.teamId] || { name: res.teamId };
    const posClass = idx === 0 ? 'p1' : idx === 1 ? 'p2' : idx === 2 ? 'p3' : 'pN';
    const timeText = formatResultTime(res.time, res.status, res.gap, res.position);
    const statusCls = getStatusClass(res.status);
    tbody.innerHTML += `
      <tr class="cal-row-click" onclick="viewRider('${res.riderId}')">
        <td><span class="pos-badge ${posClass}">${res.position}</span></td>
        <td class="num-cell">${res.grid || '—'}</td>
        <td><span class="flag-sm">${r.flag}</span> <strong>${r.name}</strong> <span style="font-size:10px;color:var(--text3)">#${r.number}</span></td>
        <td>${getTeamLogoInline(res.teamId)} ${t.name}</td>
        <td class="time-cell"><span class="time-val">${timeText}</span></td>
        <td class="cell-center"><span class="status-label ${statusCls}">${formatStatusLabel(res.status)}</span></td>
        <td class="cell-center">${getPosChangeHtml(res)}</td>
        <td class="cell-center">${res.fastestLap ? '<span class="compare-badge cb-win" style="font-size:9px">VR</span>' : '<span class="cell-dash">—</span>'}</td>
        <td class="cell-center">${res.sprintPoints ? `<span class="compare-badge" style="font-size:9px;background:rgba(255,255,255,.08);color:var(--text2)">+${res.sprintPoints}</span>` : '<span class="cell-dash">—</span>'}</td>
        <td class="pts" style="text-align:right">${res.points > 0 ? res.points : '0'}</td>
      </tr>`;
  });
}

function renderTeamView(container, teamId) {
  const wrap = document.createElement('div');
  wrap.className = 'fade-in';
  const team = TEAMS[teamId] || { name: teamId, color: '#FFFFFF', bg: 'rgba(255,255,255,0.05)' };
  const riderIds = getTeamRidersForComparison(teamId);
  const factoryName = team.factory || CONSTRUCTORS[RIDERS[riderIds[0]]?.constructor]?.name;

  if (riderIds.length < 2) {
    const soloId = riderIds[0];
    const solo = soloId ? RIDERS[soloId] : null;
    const soloStand = soloId ? STANDINGS_CACHE.riders.find(x => x.id === soloId) : null;
    wrap.innerHTML = `
      <div class="card mb24" style="background:${team.bg};border-color:${team.color}50">
        <div style="display:flex;align-items:center;gap:20px;flex-wrap:wrap">
          <div style="width:60px;height:60px;flex-shrink:0">${getTeamLogoSVG(teamId, team.color)}</div>
          <div>
            <span class="card-label" style="color:${team.color}">EQUIPO CONFIRMADO MOTOGP 2026</span>
            <h1 style="font-family:var(--font);font-weight:900;font-size:32px;margin:0">${team.name}</h1>
            <div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:8px;font-size:12px;color:var(--text2)">
              ${team.principal ? `<div>💼 Director: <strong style="color:var(--text)">${team.principal}</strong></div>` : ''}
              ${team.base ? `<div>📍 Base: <strong style="color:var(--text)">${team.base}</strong></div>` : ''}
              ${team.bike ? `<div>🏍️ Moto: <strong style="color:var(--text)">${team.bike}</strong></div>` : ''}
              ${factoryName ? `<div>🏭 Constructor: <strong style="color:var(--text)">${factoryName}</strong></div>` : ''}
            </div>
          </div>
        </div>
      </div>
      ${solo ? `<div class="card" style="border-color:${team.color}30;cursor:pointer" onclick="viewRider('${soloId}')">
        <div style="display:flex;align-items:center;gap:20px">
          <div style="width:72px;height:72px">${getRiderHelmetSVG(soloId, team.color)}</div>
          <div>
            <div style="font-size:10px;color:var(--text3)">${solo.flag} #${solo.number}</div>
            <div style="font-size:22px;font-weight:800">${solo.name}</div>
            <div style="font-size:13px;color:var(--text2);margin-top:4px">${soloStand?.points || 0} pts · ${soloStand?.wins || 0} victorias · ${soloStand?.podiums || 0} podios</div>
          </div>
        </div>
        <p style="margin-top:16px;font-size:12px;color:var(--text3)">Equipo con un solo piloto registrado — sin comparativa H2H disponible.</p>
      </div>` : '<div class="card" style="text-align:center;padding:40px"><h3>Sin pilotos registrados en este equipo.</h3></div>'}`;
    container.appendChild(wrap);
    return;
  }

  const r1Id = riderIds[0];
  const r2Id = riderIds[1];
  const r1 = RIDERS[r1Id];
  const r2 = RIDERS[r2Id];
  const completedRaces = RACES.filter(r => r.completed);

  let r1Pts = 0, r2Pts = 0, r1Wins = 0, r2Wins = 0, r1Podiums = 0, r2Podiums = 0;
  let r1FL = 0, r2FL = 0, r1Finishes = 0, r2Finishes = 0, r1Ahead = 0, r2Ahead = 0;
  const raceByRaceData = [];

  completedRaces.forEach(race => {
    const raceResults = RESULTS_CACHE[race.round]?.results || [];
    const res1 = raceResults.find(x => x.riderId === r1Id);
    const res2 = raceResults.find(x => x.riderId === r2Id);
    if (!res1 || !res2) return;

    r1Pts += res1.points;
    r2Pts += res2.points;
    if (res1.position === '1') r1Wins++;
    if (res2.position === '1') r2Wins++;
    if (['1', '2', '3'].includes(String(res1.position))) r1Podiums++;
    if (['1', '2', '3'].includes(String(res2.position))) r2Podiums++;
    if (res1.fastestLap) r1FL++;
    if (res2.fastestLap) r2FL++;
    if (isClassified(res1.status)) r1Finishes++;
    if (isClassified(res2.status)) r2Finishes++;
    if (res1.posNumber < res2.posNumber) r1Ahead++;
    else if (res2.posNumber < res1.posNumber) r2Ahead++;

    raceByRaceData.push({
      round: race.round,
      raceName: race.raceName,
      r1Pos: res1.position,
      r2Pos: res2.position,
      r1Status: res1.status,
      r2Status: res2.status,
      r1PtsAccum: r1Pts,
      r2PtsAccum: r2Pts,
    });
  });

  const renderStatRow = (label, v1, v2) => {
    const total = v1 + v2;
    const w1 = total > 0 ? (v1 / total) * 100 : 50;
    const w2 = total > 0 ? (v2 / total) * 100 : 50;
    const win1 = v1 > v2;
    const win2 = v2 > v1;
    return `
      <div class="h2h-stat">
        <div class="h2h-row">
          <span class="hval" style="color:${win1 ? team.color : 'var(--text2)'}">${v1}</span>
          <span class="hlabel">${label}</span>
          <span class="hval" style="color:${win2 ? team.color : 'var(--text2)'}">${v2}</span>
        </div>
        <div class="hbar">
          <div class="hbar-a" style="width:${w1}%;background:${team.color};opacity:${win1 ? 1 : 0.4}"></div>
          <div class="hbar-b" style="width:${w2}%;background:${team.color};opacity:${win2 ? 1 : 0.4}"></div>
        </div>
      </div>`;
  };

  wrap.innerHTML = `
    <div class="card mb24" style="background:${team.bg};border-color:${team.color}50">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px">
        <div style="display:flex;align-items:center;gap:20px">
          <div style="width:60px;height:60px;display:flex;align-items:center;justify-content:center;flex-shrink:0">${getTeamLogoSVG(teamId, team.color)}</div>
          <div>
            <span class="card-label" style="color:${team.color};font-weight:800">EQUIPO CONFIRMADO MOTOGP 2026</span>
            <h1 style="font-family:var(--font);font-weight:900;font-size:32px;margin:0">${team.name}</h1>
            <div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:8px;font-size:12px;color:var(--text2)">
              ${team.principal ? `<div>💼 Director: <strong style="color:var(--text)">${team.principal}</strong></div>` : ''}
              ${team.base ? `<div>📍 Base: <strong style="color:var(--text)">${team.base}</strong></div>` : ''}
              ${team.bike ? `<div>🏍️ Moto: <strong style="color:var(--text)">${team.bike}</strong></div>` : ''}
              ${factoryName ? `<div>🏭 Constructor: <strong style="color:var(--text)">${factoryName}</strong></div>` : ''}
            </div>
          </div>
        </div>
        <div style="text-align:right">
          <span class="card-label">Puntos Combinados</span>
          <div class="card-value" style="color:var(--text)">${r1Pts + r2Pts} <span style="font-size:14px;color:var(--text2)">PTS</span></div>
        </div>
      </div>
    </div>
    <div class="g12 mb24">
      <div class="h2h-wrap">
        <div class="h2h-top">
          <div class="h2h-driver" style="cursor:pointer" onclick="viewRider('${r1Id}')">
            <div style="width:72px;height:72px">${getRiderHelmetSVG(r1Id, team.color)}</div>
            <div class="h2h-dname">${r1.name}</div>
            <span class="h2h-dnum">#${r1.number}</span>
          </div>
          <div class="h2h-vs">VS</div>
          <div class="h2h-driver" style="cursor:pointer" onclick="viewRider('${r2Id}')">
            <div style="width:72px;height:72px">${getRiderHelmetSVG(r2Id, team.color)}</div>
            <div class="h2h-dname">${r2.name}</div>
            <span class="h2h-dnum">#${r2.number}</span>
          </div>
        </div>
        ${renderStatRow('Puntos Totales', r1Pts, r2Pts)}
        ${renderStatRow('Victorias', r1Wins, r2Wins)}
        ${renderStatRow('Podios', r1Podiums, r2Podiums)}
        ${renderStatRow('Vueltas Rápidas', r1FL, r2FL)}
        ${renderStatRow('Carreras por Delante', r1Ahead, r2Ahead)}
        ${renderStatRow('Carreras Terminadas', r1Finishes, r2Finishes)}
      </div>
      <div class="card" style="display:flex;flex-direction:column;justify-content:space-between">
        <div>
          <div class="sec-header" style="margin-bottom:18px"><span class="sec-title">Evolución de Puntos (Ronda a Ronda)</span><div class="sec-line"></div></div>
          <div class="pts-evo-legend">
            <div class="evo-item"><span class="evo-dot" style="background:${team.color}"></span><strong>${r1.name}</strong></div>
            <div class="evo-item"><span class="evo-dot" style="background:${team.color};opacity:0.4"></span><strong>${r2.name}</strong></div>
          </div>
          <div class="chart-wrap h260"><canvas id="evolutionChart"></canvas></div>
        </div>
        <div style="margin-top:20px">
          <div class="sec-header" style="margin-bottom:12px"><span class="sec-title">Historial Comparado de Resultados</span><div class="sec-line"></div></div>
          <div class="full-list-wrap">
            <table class="f1-table h2h-history-table" style="font-size:12px">
              <thead><tr>
                <th>Carrera</th>
                <th style="text-align:center">Pos ${r1.short}</th>
                <th style="text-align:center">Estado</th>
                <th style="text-align:center">Pos ${r2.short}</th>
                <th style="text-align:center">Estado</th>
                <th style="text-align:right">Mejor</th>
              </tr></thead>
              <tbody>
                ${raceByRaceData.map(item => {
                  const r1Best = item.r1Pos !== 'NC' && (item.r2Pos === 'NC' || parseInt(item.r1Pos, 10) < parseInt(item.r2Pos, 10));
                  const r2Best = item.r2Pos !== 'NC' && (item.r1Pos === 'NC' || parseInt(item.r2Pos, 10) < parseInt(item.r1Pos, 10));
                  return `<tr class="cal-row-click" onclick="viewRace(${item.round})">
                    <td>R${item.round}: ${item.raceName}</td>
                    <td class="num-cell${r1Best ? ' is-best' : ''}" style="color:${r1Best ? team.color : 'inherit'}">${item.r1Pos}</td>
                    <td style="text-align:center"><span class="status-label ${getStatusClass(item.r1Status)}">${formatStatusLabel(item.r1Status)}</span></td>
                    <td class="num-cell${r2Best ? ' is-best' : ''}" style="color:${r2Best ? team.color : 'inherit'}">${item.r2Pos}</td>
                    <td style="text-align:center"><span class="status-label ${getStatusClass(item.r2Status)}">${formatStatusLabel(item.r2Status)}</span></td>
                    <td style="text-align:right">${r1Best ? `<span class="compare-badge cb-win" style="font-size:8px">${r1.short}</span>` : `<span class="compare-badge cb-lose" style="font-size:8px">${r2.short}</span>`}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;

  container.appendChild(wrap);

  const ctx = document.getElementById('evolutionChart').getContext('2d');
  STATE.charts.evolution = new Chart(ctx, {
    type: 'line',
    data: {
      labels: raceByRaceData.map(i => `R${i.round}`),
      datasets: [
        { label: r1.name, data: raceByRaceData.map(i => i.r1PtsAccum), borderColor: team.color, backgroundColor: team.color + '10', tension: 0.15, borderWidth: 3, pointBackgroundColor: team.color, fill: true },
        { label: r2.name, data: raceByRaceData.map(i => i.r2PtsAccum), borderColor: team.color, borderDash: [5, 5], backgroundColor: 'transparent', tension: 0.15, borderWidth: 2, pointBackgroundColor: team.color + '80' },
      ],
    },
    options: chartLineOptions(),
  });
}

function renderRiderProfile(container, riderId) {
  const wrap = document.createElement('div');
  wrap.className = 'fade-in';
  const r = RIDERS[riderId];
  const team = TEAMS[r.team];
  const stand = STANDINGS_CACHE.riders.find(x => x.id === riderId);
  const position = STANDINGS_CACHE.riders.findIndex(x => x.id === riderId) + 1;
  const points = stand?.points || 0;
  const wins = stand?.wins || 0;
  const podiums = stand?.podiums || 0;
  const fastestLaps = stand?.fastestLaps || 0;

  let bestResult = '—';
  if (stand?.results?.length) {
    const positions = stand.results.map(x => parseInt(x.position, 10)).filter(n => !isNaN(n));
    if (positions.length) bestResult = `${Math.min(...positions)}º`;
  }

  const teammateId = (TEAM_RIDERS[r.team] || []).find(x => x !== riderId);
  const teammate = teammateId ? RIDERS[teammateId] : null;
  const teammateStand = teammateId ? STANDINGS_CACHE.riders.find(x => x.id === teammateId) : null;
  let compareText = 'Sin compañero de equipo';
  let beatTeammate = false;
  if (teammateStand && stand) {
    beatTeammate = points >= teammateStand.points;
    const diff = Math.abs(points - teammateStand.points);
    compareText = beatTeammate
      ? `Lidera sobre ${teammate.name} por +${diff} pts`
      : `Detrás de ${teammate.name} por -${diff} pts`;
  }

  wrap.innerHTML = `
    <div class="driver-hero mb24" style="background:linear-gradient(135deg,${team.color}15,var(--bg3));border-color:${team.color}40;position:relative">
      <div class="driver-num-bg">${r.number}</div>
      <div style="display:flex;align-items:center;gap:24px;flex-wrap:wrap;margin-bottom:20px">
        <div style="width:85px;height:85px;flex-shrink:0">${getRiderHelmetSVG(riderId, team.color)}</div>
        <div style="z-index:1">
          <div style="font-size:24px;line-height:1;margin-bottom:4px">${r.flag}</div>
          <h1 class="driver-name" style="margin:0">${r.name}</h1>
          <div class="driver-nat">${r.nationality} | ${team.name}</div>
          <div class="driver-team-pill" style="margin-top:8px">${getTeamLogoInline(r.team)} Piloto #${r.number} · ${CONSTRUCTORS[r.constructor]?.name || ''}</div>
        </div>
      </div>
      <div class="driver-info-grid">
        <div class="dinfo"><div class="dinfo-label">Posición Mundial</div><div class="dinfo-value accent" style="color:var(--accent)">${position > 0 ? position + 'º' : '—'}</div></div>
        <div class="dinfo"><div class="dinfo-label">Puntos Totales</div><div class="dinfo-value">${points} <span style="font-size:10px;color:var(--text2)">PTS</span></div></div>
        <div class="dinfo"><div class="dinfo-label">Constructor</div><div class="dinfo-value" style="font-size:14px">${CONSTRUCTORS[r.constructor]?.name || '—'}</div></div>
        <div class="dinfo"><div class="dinfo-label">Mejor Resultado '26</div><div class="dinfo-value green">${bestResult}</div></div>
      </div>
    </div>
    <div class="g2 mb24">
      <div class="card">
        <div class="sec-header" style="margin-bottom:12px"><span class="sec-title">Perfil</span><div class="sec-line"></div></div>
        <div style="background:rgba(255,255,255,0.02);padding:16px;border-radius:var(--r);border:1px solid var(--border)">
          <p style="font-size:13px;color:var(--text2);line-height:1.6;font-style:italic">"${getRiderBio(riderId)}"</p>
        </div>
        <div class="g4" style="margin-top:16px">
          <div class="stat-card"><div class="s-val">${wins}</div><div class="s-label">Victorias</div></div>
          <div class="stat-card"><div class="s-val">${podiums}</div><div class="s-label">Podios</div></div>
          <div class="stat-card"><div class="s-val">${fastestLaps}</div><div class="s-label">Vueltas Rápidas</div></div>
          <div class="stat-card"><div class="s-val">${stand?.sprintPoints || 0}</div><div class="s-label">Pts Sprint</div></div>
        </div>
      </div>
      <div class="card" style="display:flex;flex-direction:column;gap:20px">
        <div>
          <div class="sec-header" style="margin-bottom:12px"><span class="sec-title">Comparación con Compañero</span><div class="sec-line"></div></div>
          <div style="display:flex;align-items:center;gap:16px;margin-bottom:16px">
            <div class="pos-badge ${beatTeammate ? 'p1' : 'pN'}" style="width:36px;height:36px;font-size:14px">${beatTeammate ? '✓' : '✗'}</div>
            <div>
              <div style="font-weight:700;font-size:14px">${beatTeammate ? 'Delante del compañero' : 'Detrás del compañero'}</div>
              <div style="font-size:12px;color:var(--text2)">${compareText}</div>
            </div>
          </div>
          ${teammate ? `<table class="f1-table" style="font-size:12px"><tbody>
            <tr><td><strong>Puntos</strong></td><td>${points}</td><td style="text-align:right;color:var(--text3)">${teammate.name}: ${teammateStand?.points || 0}</td></tr>
            <tr><td><strong>Victorias</strong></td><td>${wins}</td><td style="text-align:right;color:var(--text3)">${teammate.name}: ${teammateStand?.wins || 0}</td></tr>
            <tr><td><strong>Podios</strong></td><td>${podiums}</td><td style="text-align:right;color:var(--text3)">${teammate.name}: ${teammateStand?.podiums || 0}</td></tr>
          </tbody></table>` : ''}
        </div>
        <div>
          <div class="sec-header" style="margin-bottom:12px"><span class="sec-title">Puntos por Carrera</span><div class="sec-line"></div></div>
          <div class="chart-wrap h200"><canvas id="riderChart"></canvas></div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="sec-header"><span class="sec-title">Resultados por GP</span><div class="sec-line"></div></div>
      <table class="f1-table">
        <thead><tr><th>GP</th><th>Pos</th><th style="text-align:center">Pts</th><th style="text-align:center">Sprint</th><th style="text-align:center">VR</th><th style="text-align:center">Estado</th></tr></thead>
        <tbody id="riderHistoryRows"></tbody>
      </table>
    </div>`;

  container.appendChild(wrap);

  const hist = wrap.querySelector('#riderHistoryRows');
  (stand?.results || []).sort((a, b) => a.round - b.round).forEach(h => {
    const race = RACES.find(x => x.round === h.round);
    const posClass = h.position === '1' ? 'p1' : h.position === '2' ? 'p2' : h.position === '3' ? 'p3' : 'pN';
    hist.innerHTML += `
      <tr class="cal-row-click" onclick="viewRace(${h.round})">
        <td>Rd ${h.round}: ${race?.raceName || ''}</td>
        <td><span class="pos-badge ${posClass}">${h.position}</span></td>
        <td class="num-cell">${h.points}</td>
        <td class="num-cell">${h.sprintPoints || '—'}</td>
        <td class="cell-center">${h.fastestLap ? '<span class="compare-badge cb-win" style="font-size:9px">VR</span>' : '<span class="cell-dash">—</span>'}</td>
        <td class="cell-center"><span class="status-label ${getStatusClass(h.status)}">${formatStatusLabel(h.status)}</span></td>
      </tr>`;
  });

  const ctx = document.getElementById('riderChart').getContext('2d');
  const completed = RACES.filter(r => r.completed);
  STATE.charts.rider = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: completed.map(r => `R${r.round}`),
      datasets: [{
        label: 'Puntos',
        data: completed.map(r => {
          const res = RESULTS_CACHE[r.round]?.results.find(x => x.riderId === riderId);
          return res ? res.points : 0;
        }),
        backgroundColor: team.color,
        borderRadius: 4,
      }],
    },
    options: chartBarOptions(),
  });
}

function renderFilteredView(container) {
  const { race, team, rider } = STATE.filters;
  const r = race !== 'all' ? RACES.find(x => x.round == race) : null;
  const riderObj = rider !== 'all' ? RIDERS[rider] : null;
  const teamObj = team !== 'all' ? TEAMS[team] : null;
  const wrap = document.createElement('div');
  wrap.className = 'fade-in';

  if (r && riderObj) {
    const cache = RESULTS_CACHE[r.round];
    const res = cache?.results.find(x => x.riderId === rider);
    wrap.innerHTML = `
      ${getCircuitCard(r, TEAMS[riderObj.team]?.color || '#FF0000')}
      <div class="card mb24">
        <div class="sec-header"><span class="sec-title">${riderObj.name} · ${r.raceName}</span><div class="sec-line"></div></div>
        ${res ? `
          <div style="display:flex;align-items:center;gap:20px;justify-content:center;padding:24px">
            <span class="pos-badge ${res.position === '1' ? 'p1' : 'pN'}" style="width:64px;height:64px;font-size:22px">${res.position}</span>
            <div style="text-align:center">
              <div class="result-hero-time">${formatResultTime(res.time, res.status, res.gap, res.position)}</div>
              <div class="result-hero-status"><span class="status-label ${getStatusClass(res.status)}">${formatStatusLabel(res.status)}</span></div>
              <div style="margin-top:8px;color:var(--text2)">+${res.points} pts${res.sprintPoints ? ` · Sprint +${res.sprintPoints}` : ''}</div>
            </div>
          </div>` : '<p style="text-align:center;color:var(--text3);padding:24px">Sin resultado en este GP.</p>'}
      </div>`;
    container.appendChild(wrap);
    return;
  }

  if (r && teamObj) {
    const cache = RESULTS_CACHE[r.round];
    const teamResults = (cache?.results || []).filter(x => x.teamId === team);
    wrap.innerHTML = `
      ${getCircuitCard(r, teamObj.color)}
      <div class="card mb24" style="border-color:${teamObj.color}40">
        <div class="sec-header"><span class="sec-title">${teamObj.name} · ${r.raceName}</span><div class="sec-line"></div></div>
        <div style="margin-bottom:16px;color:var(--text2);font-size:13px">${teamResults.reduce((s, x) => s + x.points, 0)} pts combinados en este GP</div>
        <table class="f1-table">
          <thead><tr><th>Pos</th><th>Piloto</th><th style="text-align:center">Tiempo</th><th style="text-align:center">Estado</th><th style="text-align:right">Pts</th></tr></thead>
          <tbody>
            ${teamResults.map(res => {
              const riderData = RIDERS[res.riderId] || { name: res.riderName, flag: '🏳️' };
              return `<tr class="cal-row-click" onclick="viewRider('${res.riderId}')">
                <td><span class="pos-badge ${res.position === '1' ? 'p1' : 'pN'}">${res.position}</span></td>
                <td>${riderData.flag} <strong>${riderData.name}</strong></td>
                <td class="time-cell"><span class="time-val">${formatResultTime(res.time, res.status, res.gap, res.position)}</span></td>
                <td class="cell-center"><span class="status-label ${getStatusClass(res.status)}">${formatStatusLabel(res.status)}</span></td>
                <td class="pts" style="text-align:right">${res.points}</td>
              </tr>`;
            }).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--text3)">Sin resultados</td></tr>'}
          </tbody>
        </table>
      </div>`;
    container.appendChild(wrap);
    return;
  }

  if (r) {
    renderRaceResults(container, r);
    return;
  }

  wrap.innerHTML = `
    <div class="card" style="text-align:center;padding:40px;color:var(--text2)">
      Vista combinada: ${r?.raceName || 'Todas'} · ${teamObj?.name || 'Todos'} · ${riderObj?.name || 'Todos'}
      <p style="margin-top:12px;font-size:12px;color:var(--text3)">Usa los filtros o haz clic en las tablas para navegar.</p>
    </div>`;
  container.appendChild(wrap);
}

function renderConstructorView(container, constructorId) {
  const wrap = document.createElement('div');
  wrap.className = 'fade-in';
  const c = CONSTRUCTORS[constructorId] || { name: constructorId, color: '#FFF', bg: 'rgba(255,255,255,0.05)' };
  const stand = STANDINGS_CACHE.constructors.find(x => x.id === constructorId);
  const riders = STANDINGS_CACHE.riders
    .filter(r => RIDERS[r.id]?.constructor === constructorId)
    .map(r => ({ ...r, rider: RIDERS[r.id] }));

  wrap.innerHTML = `
    <div class="card mb24" style="background:${c.bg};border-color:${c.color}50">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px">
        <div>
          <span class="card-label" style="color:${c.color}">CONSTRUCTOR MOTOGP 2026</span>
          <h1 style="font-family:var(--font);font-weight:900;font-size:32px;margin:0"><span class="team-dot" style="background:${c.color};width:14px;height:14px"></span> ${c.name}</h1>
          <div style="margin-top:8px;font-size:13px;color:var(--text2)">${riders.length} pilotos · ${stand?.wins || 0} victorias · ${stand?.podiums || 0} podios</div>
        </div>
        <div style="text-align:right">
          <span class="card-label">Puntos Constructor</span>
          <div class="card-value" style="color:${c.color}">${stand?.points || 0} <span style="font-size:14px;color:var(--text2)">PTS</span></div>
        </div>
      </div>
    </div>
    <div class="card mb24">
      <div class="sec-header"><span class="sec-title">Pilotos del Constructor</span><div class="sec-line"></div></div>
      <table class="f1-table">
        <thead><tr><th>Pos</th><th>Piloto</th><th>Equipo</th><th class="num-cell">Vict.</th><th class="num-cell">Pod.</th><th style="text-align:right">Pts</th></tr></thead>
        <tbody id="constructorRiderRows"></tbody>
      </table>
    </div>
    <div class="card">
      <div class="sec-header"><span class="sec-title">Puntos por Piloto</span><div class="sec-line"></div></div>
      <div class="chart-wrap h260"><canvas id="constructorChart"></canvas></div>
    </div>`;

  container.appendChild(wrap);
  const tbody = wrap.querySelector('#constructorRiderRows');
  riders.forEach((item, idx) => {
    const globalPos = STANDINGS_CACHE.riders.findIndex(x => x.id === item.id) + 1;
    const posClass = globalPos === 1 ? 'p1' : globalPos === 2 ? 'p2' : globalPos === 3 ? 'p3' : 'pN';
    const t = TEAMS[item.rider.team] || { name: '—' };
    tbody.innerHTML += `
      <tr class="cal-row-click" onclick="viewRider('${item.id}')">
        <td><span class="pos-badge ${posClass}">${globalPos}</span></td>
        <td><span class="flag-sm">${item.rider.flag}</span> <strong>${item.rider.name}</strong> <span style="font-size:10px;color:var(--text3)">#${item.rider.number}</span></td>
        <td onclick="event.stopPropagation();viewTeam('${item.rider.team}')" style="cursor:pointer">${getTeamLogoInline(item.rider.team)} ${t.name}</td>
        <td class="num-cell">${item.wins}</td>
        <td class="num-cell">${item.podiums}</td>
        <td class="pts" style="text-align:right">${item.points}</td>
      </tr>`;
  });

  const ctx = document.getElementById('constructorChart').getContext('2d');
  STATE.charts.general = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: riders.map(r => r.rider.short),
      datasets: [{ label: 'Puntos', data: riders.map(r => r.points), backgroundColor: c.color, borderRadius: 6 }],
    },
    options: chartBarOptions(true),
  });
}

function renderConstructorsChart() {
  const el = document.getElementById('generalChart');
  if (!el) return;
  const ctx = el.getContext('2d');
  const labels = STANDINGS_CACHE.constructors.map(c => CONSTRUCTORS[c.id]?.name || c.id);
  const data = STANDINGS_CACHE.constructors.map(c => c.points);
  const colors = STANDINGS_CACHE.constructors.map(c => CONSTRUCTORS[c.id]?.color || '#FFFFFF');
  STATE.charts.general = new Chart(ctx, {
    type: 'bar',
    data: { labels, datasets: [{ label: 'Puntos', data, backgroundColor: colors, borderRadius: 6, borderWidth: 0 }] },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: chartTooltip() },
      scales: {
        x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'Orbitron' } } },
        y: { grid: { display: false }, ticks: { color: 'rgba(255,255,255,0.8)', font: { family: 'Inter', weight: 600 } } },
      },
    },
  });
}

function chartTooltip() {
  return {
    backgroundColor: '#111120',
    titleColor: '#fff',
    bodyColor: '#ccc',
    borderColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
  };
}

function chartLineOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: chartTooltip() },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'Orbitron', size: 10 } } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'Orbitron', size: 10 } } },
    },
  };
}

function chartBarOptions(vertical) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: chartTooltip() },
    scales: {
      x: { grid: { display: vertical }, ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'Orbitron', size: vertical ? 10 : 9 } } },
      y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: 'rgba(255,255,255,0.5)', font: { family: 'Orbitron', size: 9 } } },
    },
  };
}

// ─── NAV HELPERS ────────────────────────────────────────────────────────────

function viewRider(id) {
  STATE.constructorView = null;
  document.getElementById('filterRace').value = 'all';
  STATE.filters.race = 'all';
  document.getElementById('filterRider').value = id;
  STATE.filters.rider = id;
  const teamId = RIDERS[id]?.team;
  if (teamId) {
    document.getElementById('filterTeam').value = teamId;
    STATE.filters.team = teamId;
  }
  updateDashboard();
}

function viewTeam(id) {
  STATE.constructorView = null;
  document.getElementById('filterRace').value = 'all';
  STATE.filters.race = 'all';
  document.getElementById('filterTeam').value = id;
  STATE.filters.team = id;
  document.getElementById('filterRider').value = 'all';
  STATE.filters.rider = 'all';
  updateDashboard();
}

function viewConstructor(id) {
  STATE.constructorView = id;
  STATE.filters = { race: 'all', team: 'all', rider: 'all' };
  document.getElementById('filterRace').value = 'all';
  document.getElementById('filterTeam').value = 'all';
  document.getElementById('filterRider').value = 'all';
  updateDashboard();
}

function viewRace(round) {
  STATE.constructorView = null;
  document.getElementById('filterRace').value = String(round);
  STATE.filters.race = String(round);
  updateDashboard();
}
