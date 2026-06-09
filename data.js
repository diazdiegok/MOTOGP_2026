// ─── MOTOGP 2026 STATIC DATA ────────────────────────────────────────────────

// Colores oficiales de livery 2026 (constructores + equipos satélite)
const CONSTRUCTOR_COLORS = {
  ducati:  { name: 'Ducati',  color: '#CC0000', bg: 'rgba(204,0,0,.14)' },
  aprilia: { name: 'Aprilia', color: '#E2051A', bg: 'rgba(226,5,26,.14)' },
  honda:   { name: 'Honda',   color: '#CC0000', bg: 'rgba(204,0,0,.14)' },
  yamaha:  { name: 'Yamaha',  color: '#0033A0', bg: 'rgba(0,51,160,.14)' },
  ktm:     { name: 'KTM',     color: '#FF4400', bg: 'rgba(255,68,0,.14)' },
};

const TEAM_COLORS = {
  aprilia_racing:                    { color: '#E2051A', bg: 'rgba(12,12,14,.88)' },
  ducati_lenovo_team:                { color: '#CC0000', bg: 'rgba(204,0,0,.1)' },
  pertamina_enduro_vr46_racing_team: { color: '#E8FF00', bg: 'rgba(38,38,38,.82)' },
  red_bull_ktm_factory_racing:       { color: '#FF4400', bg: 'rgba(255,68,0,.1)' },
  red_bull_ktm_tech3:                { color: '#FF4400', bg: 'rgba(255,68,0,.08)' },
  superfile_trackhouse_motogp_team:  { color: '#38BDF8', bg: 'rgba(18,24,32,.85)' },
  trackhouse_motogp_team:            { color: '#38BDF8', bg: 'rgba(18,24,32,.85)' },
  bk8_gresini_racing_motogp:         { color: '#9BAEE4', bg: 'rgba(155,174,228,.1)' },
  honda_hrc_castrol:                 { color: '#E50000', bg: 'rgba(229,0,0,.1)' },
  castrol_honda_lcr:                 { color: '#00A651', bg: 'rgba(0,166,81,.1)' },
  pro_honda_lcr:                     { color: '#E50000', bg: 'rgba(229,0,0,.08)' },
  monster_energy_yamaha_motogp_team: { color: '#0A2D82', bg: 'rgba(10,45,130,.12)' },
  prima_pramac_yamaha_motogp:        { color: '#1D4ED8', bg: 'rgba(29,78,216,.1)' },
  yamaha_factory_racing:             { color: '#0A2D82', bg: 'rgba(10,45,130,.1)' },
  lcr_honda:                         { color: '#00A651', bg: 'rgba(0,166,81,.1)' },
};

const TEAM_META = {
  aprilia_racing:                    { abbr: 'APR', principal: 'Massimo Rivola', base: 'Noale, Italia', bike: 'RS-GP24', factory: 'Aprilia' },
  ducati_lenovo_team:                { abbr: 'DUC', principal: 'Davide Tardozzi', base: 'Borgo Panigale, Italia', bike: 'Desmosedici GP24', factory: 'Ducati' },
  pertamina_enduro_vr46_racing_team: { abbr: 'VR46', principal: 'Uccio Salucci', base: 'Tavullia, Italia', bike: 'Desmosedici GP24', factory: 'Ducati' },
  red_bull_ktm_factory_racing:       { abbr: 'KTM', principal: 'Aki Ajo', base: 'Mattighofen, Austria', bike: 'RC16', factory: 'KTM' },
  red_bull_ktm_tech3:                { abbr: 'TEC', principal: 'Hervé Poncharal', base: 'Les Arcs, Francia', bike: 'RC16', factory: 'KTM' },
  superfile_trackhouse_motogp_team:  { abbr: 'TRK', principal: 'Davide Brivio', base: 'Oxford, RU', bike: 'Desmosedici GP24', factory: 'Ducati' },
  trackhouse_motogp_team:            { abbr: 'TRK', principal: 'Davide Brivio', base: 'Oxford, RU', bike: 'Desmosedici GP24', factory: 'Ducati' },
  bk8_gresini_racing_motogp:         { abbr: 'GRE', principal: 'Nadia Padovani', base: 'Cattolica, Italia', bike: 'Desmosedici GP24', factory: 'Ducati' },
  honda_hrc_castrol:                 { abbr: 'HRC', principal: 'Shinji Aoyama', base: 'Saitama, Japón', bike: 'RC213V', factory: 'Honda' },
  castrol_honda_lcr:                 { abbr: 'LCR', principal: 'Lucio Cecchinello', base: 'Monte Carlo, Mónaco', bike: 'RC213V', factory: 'Honda' },
  pro_honda_lcr:                     { abbr: 'LCR', principal: 'Lucio Cecchinello', base: 'Monte Carlo, Mónaco', bike: 'RC213V', factory: 'Honda' },
  monster_energy_yamaha_motogp_team: { abbr: 'YAM', principal: 'Massimo Meregalli', base: 'Iwata, Japón', bike: 'M1', factory: 'Yamaha' },
  prima_pramac_yamaha_motogp:        { abbr: 'PRA', principal: 'Paolo Ciabatti', base: 'Borgo Panigale, Italia', bike: 'M1', factory: 'Yamaha' },
  yamaha_factory_racing:             { abbr: 'YFR', principal: 'Massimo Meregalli', base: 'Iwata, Japón', bike: 'M1', factory: 'Yamaha' },
};

const COUNTRY_FLAGS = {
  IT: '🇮🇹', ES: '🇪🇸', FR: '🇫🇷', JP: '🇯🇵', GB: '🇬🇧', AU: '🇦🇺',
  BR: '🇧🇷', DE: '🇩🇪', NL: '🇳🇱', US: '🇺🇸', ZA: '🇿🇦', TR: '🇹🇷',
  TH: '🇹🇭', PT: '🇵🇹', AT: '🇦🇹', SM: '🇸🇲', MC: '🇲🇨', FI: '🇫🇮',
};

let TEAMS = {};
let RIDERS = {};
let CONSTRUCTORS = {};
let TEAM_RIDERS = {};

let RACES = [];
let RESULTS_CACHE = {};
let STANDINGS_CACHE = { riders: [], constructors: [], teams: [] };

function slugKey(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function getFlag(iso) {
  return COUNTRY_FLAGS[iso] || '🏳️';
}

function getTeamPalette(teamId) {
  return TEAM_COLORS[teamId] || { color: '#FFFFFF', bg: 'rgba(255,255,255,.08)' };
}

function getConstructorPalette(constructorId) {
  return CONSTRUCTOR_COLORS[constructorId] || { name: constructorId, color: '#FFFFFF', bg: 'rgba(255,255,255,.08)' };
}

function syncTeamPalettes() {
  Object.keys(TEAMS).forEach(id => {
    const palette = getTeamPalette(id);
    TEAMS[id].color = palette.color;
    TEAMS[id].bg = palette.bg;
  });
  Object.keys(CONSTRUCTORS).forEach(id => {
    const palette = getConstructorPalette(id);
    CONSTRUCTORS[id].color = palette.color;
    CONSTRUCTORS[id].bg = palette.bg;
  });
}

function ensureTeam(team) {
  const id = slugKey(team.name);
  const palette = getTeamPalette(id);
  const meta = TEAM_META[id] || {};
  if (!TEAMS[id]) {
    TEAMS[id] = {
      id,
      name: team.name,
      legacyId: team.legacy_id,
      color: palette.color,
      bg: palette.bg,
      abbr: meta.abbr,
      principal: meta.principal,
      base: meta.base,
      bike: meta.bike,
      factory: meta.factory,
    };
  } else {
    TEAMS[id].name = team.name;
    TEAMS[id].legacyId = team.legacy_id;
    TEAMS[id].color = palette.color;
    TEAMS[id].bg = palette.bg;
  }
  return id;
}

function ensureConstructor(constructor) {
  const id = slugKey(constructor.name);
  const palette = getConstructorPalette(id);
  if (!CONSTRUCTORS[id]) {
    CONSTRUCTORS[id] = { id, name: palette.name || constructor.name, color: palette.color, bg: palette.bg };
  } else {
    CONSTRUCTORS[id].color = palette.color;
    CONSTRUCTORS[id].bg = palette.bg;
  }
  return id;
}

function ensureRider(rider, teamId, constructorId) {
  const id = slugKey(rider.full_name);
  const parts = rider.full_name.split(' ');
  const short = (parts[0]?.[0] || '') + (parts[parts.length - 1]?.slice(0, 2) || '');
  if (!RIDERS[id]) {
    RIDERS[id] = {
      id,
      name: rider.full_name,
      short: short.toUpperCase().slice(0, 3),
      number: rider.number,
      team: teamId,
      constructor: constructorId,
      flag: getFlag(rider.country?.iso),
      nationality: rider.country?.name || '',
      legacyId: rider.legacy_id,
      nickname: null,
      profileUrl: null,
      portraitUrl: null,
      bikeUrl: null,
      teamPictureUrl: null,
      teamColor: null,
    };
    if (!TEAM_RIDERS[teamId]) TEAM_RIDERS[teamId] = [];
    if (!TEAM_RIDERS[teamId].includes(id)) TEAM_RIDERS[teamId].push(id);
  }
  if (rider.number != null) RIDERS[id].number = rider.number;
  return id;
}

function getRiderBikeUrl(riderId) {
  const r = RIDERS[riderId];
  if (!r) return null;
  return r.bikeUrl || r.teamPictureUrl || null;
}

function getRiderProfileUrl(riderId) {
  const r = RIDERS[riderId];
  if (!r) return null;
  return r.profileUrl || r.portraitUrl || null;
}

function getRiderFaceHtml(riderId, teamColor) {
  const url = getRiderProfileUrl(riderId);
  const r = RIDERS[riderId];
  const name = r?.name || riderId;
  const fbId = `face-fb-${riderId}`;
  if (url) {
    return `
      <div class="dpc-face-studio">
        <img src="${url}" alt="${name}" class="dpc-face-img is-official" referrerpolicy="no-referrer" loading="eager"
          onerror="this.classList.add('is-hidden');document.getElementById('${fbId}').classList.add('is-visible');" />
      </div>
      <div id="${fbId}" class="dpc-face-fallback">
        <span class="dpc-face-initials">${r?.short || 'MGP'}</span>
        <span class="dpc-face-fb-label">${name.split(' ').pop()}</span>
      </div>`;
  }
  return `<div class="dpc-face-fallback is-visible">
    <span class="dpc-face-initials">${r?.short || 'MGP'}</span>
    <span class="dpc-face-fb-label">${name.split(' ').pop()}</span>
  </div>`;
}

function getRiderProCard(riderId, stats = {}) {
  const r = RIDERS[riderId];
  const team = TEAMS[r.team] || {};
  const tc = team.color || r.teamColor || '#fff';
  const bikeUrl = getRiderBikeUrl(riderId);
  const meta = TEAM_META[r.team] || {};
  const { position = '—', points = 0, best = '—', constructor = '—' } = stats;
  const nick = r.nickname ? `${r.nickname} · ` : '';

  return `
    <div class="driver-pro-card mb24" style="--dpc-color:${tc}">
      <div class="dpc-bg-glow"></div>
      <div class="dpc-visual-col">
        <div class="dpc-season-tag">MotoGP 2026</div>
        <div class="dpc-face-area">${getRiderFaceHtml(riderId, tc)}</div>
        <div class="dpc-visual-footer">
          <div class="dpc-number-badge" style="color:${tc};border-color:${tc}50;background:${tc}12">
            <span class="dpc-number-hash">#</span><span class="dpc-number-val">${r.number}</span>
          </div>
          <div class="dpc-helmet-side" style="border-color:${tc}60" title="Casco ${team.name || ''}">
            <div class="dpc-helmet-inner">${getRiderHelmetSVG(riderId, tc)}</div>
          </div>
        </div>
      </div>
      <div class="dpc-main">
        <div class="dpc-flag">${r.flag}</div>
        <h1 class="dpc-name">${r.name}</h1>
        <div class="dpc-sub">${nick}${r.nationality} · #${r.number} · ${team.name || '—'}</div>
        <div class="dpc-team-pill">${getTeamLogoInline(r.team)} ${meta.bike || 'MotoGP'} · ${CONSTRUCTORS[r.constructor]?.name || meta.factory || ''}</div>
        <div class="driver-info-grid dpc-stats">
          <div class="dinfo"><div class="dinfo-label">Posición Mundial</div><div class="dinfo-value accent" style="color:var(--accent)">${position}</div></div>
          <div class="dinfo"><div class="dinfo-label">Puntos</div><div class="dinfo-value">${points} <span style="font-size:10px;color:var(--text2)">PTS</span></div></div>
          <div class="dinfo"><div class="dinfo-label">Constructor</div><div class="dinfo-value" style="font-size:14px">${constructor}</div></div>
          <div class="dinfo"><div class="dinfo-label">Mejor '26</div><div class="dinfo-value green">${best}</div></div>
        </div>
      </div>
      <div class="dpc-car-col">
        <div class="dpc-car-block">
          <div class="dpc-car-label">Moto 2026</div>
          <div class="dpc-car-thumb dpc-bike-thumb">
            ${bikeUrl
              ? `<img src="${bikeUrl}" alt="${meta.bike || 'Moto'}" class="dpc-car-img dpc-bike-img" referrerpolicy="no-referrer" loading="eager" onerror="this.style.opacity='0.3'" />`
              : `<div class="dpc-bike-fallback" style="color:${tc}">🏍️</div>`}
          </div>
          <div class="dpc-car-meta">
            <div class="dpc-car-name">${meta.bike || 'MotoGP'}</div>
            <div class="dpc-car-team">${team.name || '—'}</div>
          </div>
        </div>
      </div>
    </div>`;
}

function getTeamLogoInline(teamId) {
  const team = TEAMS[teamId];
  const color = team?.color || '#888';
  return `<span class="team-dot" style="background:${color}" title="${team?.name || teamId}"></span>`;
}

function getRiderHelmetSVG(riderId, teamColor) {
  const r = RIDERS[riderId];
  if (!r) return '';
  const tc = teamColor || '#FFFFFF';
  return `
    <svg viewBox="0 0 100 100" class="driver-helmet-svg">
      <path d="M50,15 C22,15 15,32 15,55 C15,75 25,85 50,85 C75,85 85,75 85,55 C85,32 78,15 50,15 Z" fill="${tc}"/>
      <path d="M46,15 H54 V85 H46 Z" fill="#151525"/>
      <path d="M25,36 H75 Q83,48 75,58 H25 Q17,48 25,36 Z" fill="#151525" stroke="#FFF" stroke-width="2"/>
      <text x="50" y="76" font-family="Inter, sans-serif" font-weight="700" font-size="12" fill="#FFF" text-anchor="middle">${r.number}</text>
    </svg>
  `;
}

const CIRCUIT_MAP_BASE = 'https://raw.githubusercontent.com/julesr0y/f1-circuits-svg/main/circuits/minimal/white-outline';

const WIKI_MAP_BASE = 'https://commons.wikimedia.org/wiki/Special:FilePath';

const MOTOGP_CIRCUITS = {
  THA: { emoji: '🇹🇭', country: 'Tailandia', type: 'Permanente', label: 'Buriram — Chang International Circuit', mapFile: 'Buriram_circuit_map.svg', laps: 26, length: '4.554 km', turns: 12 },
  BRA: { emoji: '🇧🇷', country: 'Brasil', type: 'Permanente', label: 'Goiânia — Autódromo Ayrton Senna', mapFile: 'Autódromo Internacional Ayrton Senna (Goiânia) track map.svg', laps: 24, length: '3.835 km', turns: 15 },
  USA: { emoji: '🇺🇸', country: 'EE.UU.', type: 'Permanente', label: 'Austin — Circuit of the Americas', layout: 'austin-1', laps: 20, length: '5.513 km', turns: 20 },
  QAT: { emoji: '🇶🇦', country: 'Catar', type: 'Permanente', label: 'Lusail International Circuit', mapFile: 'Losail International Circuit track map.svg', laps: 22, length: '5.380 km', turns: 16 },
  SPA: { emoji: '🇪🇸', country: 'España', type: 'Clásico', label: 'Jerez — Ángel Nieto', mapFile: 'Circuito Permanente de Jerez track map.svg', laps: 23, length: '4.423 km', turns: 13 },
  FRA: { emoji: '🇫🇷', country: 'Francia', type: 'Permanente', label: 'Le Mans — Bugatti', mapFile: 'Bugatti Circuit track map.svg', laps: 23, length: '4.185 km', turns: 14 },
  CAT: { emoji: '🇪🇸', country: 'España', type: 'Permanente', label: 'Barcelona-Catalunya', layout: 'catalunya-6', laps: 24, length: '4.675 km', turns: 14 },
  ITA: { emoji: '🇮🇹', country: 'Italia', type: 'Montaña', label: 'Mugello — Autodromo Internazionale', mapFile: 'Mugello Circuit track map.svg', laps: 23, length: '5.245 km', turns: 15 },
  HUN: { emoji: '🇭🇺', country: 'Hungría', type: 'Nuevo', label: 'Balaton Park Circuit', mapFile: 'Balaton Park MotoGP Layout.png', laps: 23, length: '4.700 km', turns: 14 },
  CZE: { emoji: '🇨🇿', country: 'Chequia', type: 'Clásico', label: 'Brno — Automotodrom', mapFile: 'Masaryk Circuit track map.svg', laps: 21, length: '5.403 km', turns: 14 },
  NED: { emoji: '🇳🇱', country: 'Países Bajos', type: 'Clásico', label: 'Assen — TT Circuit', mapFile: 'TT Circuit Assen track map.svg', laps: 26, length: '4.542 km', turns: 18 },
  GER: { emoji: '🇩🇪', country: 'Alemania', type: 'Montaña', label: 'Sachsenring', mapFile: 'Sachsenring track map.svg', laps: 30, length: '3.671 km', turns: 14 },
  GBR: { emoji: '🇬🇧', country: 'Gran Bretaña', type: 'Permanente', label: 'Silverstone Circuit', layout: 'silverstone-8', laps: 22, length: '5.891 km', turns: 18 },
  ARA: { emoji: '🇪🇸', country: 'España', type: 'Permanente', label: 'MotorLand Aragón', mapFile: 'Motorland Aragón track map.svg', laps: 23, length: '5.077 km', turns: 17 },
  RSM: { emoji: '🇸🇲', country: 'San Marino', type: 'Permanente', label: 'Misano World Circuit', mapFile: 'Misano World Circuit Marco Simoncelli track map.svg', laps: 23, length: '4.226 km', turns: 16 },
  AUT: { emoji: '🇦🇹', country: 'Austria', type: 'Montaña', label: 'Red Bull Ring — Spielberg', layout: 'spielberg-3', laps: 23, length: '4.318 km', turns: 10 },
  JPN: { emoji: '🇯🇵', country: 'Japón', type: 'Permanente', label: 'Mobility Resort Motegi', mapFile: 'Twin Ring Motegi track map.svg', laps: 24, length: '4.801 km', turns: 14 },
  INA: { emoji: '🇮🇩', country: 'Indonesia', type: 'Permanente', label: 'Pertamina Mandalika', mapFile: 'Mandalika International Street Circuit track map.svg', laps: 24, length: '4.310 km', turns: 17 },
  AUS: { emoji: '🇦🇺', country: 'Australia', type: 'Clásico', label: 'Phillip Island', mapFile: 'Phillip Island Grand Prix Circuit track map.svg', laps: 27, length: '4.445 km', turns: 12 },
  MAL: { emoji: '🇲🇾', country: 'Malasia', type: 'Permanente', label: 'Sepang International Circuit', mapFile: 'Sepang International Circuit track map.svg', laps: 20, length: '5.543 km', turns: 15 },
  POR: { emoji: '🇵🇹', country: 'Portugal', type: 'Permanente', label: 'Portimão — Algarve', mapFile: 'Autódromo Internacional do Algarve track map.svg', laps: 25, length: '4.653 km', turns: 15 },
  VAL: { emoji: '🇪🇸', country: 'España', type: 'Permanente', label: 'Valencia — Ricardo Tormo', mapFile: 'Circuit de Valencia Ricardo Tormo track map.svg', laps: 27, length: '4.005 km', turns: 14 },
};

function getCircuitInfo(race) {
  const meta = MOTOGP_CIRCUITS[race.shortName] || {};
  return {
    laps: meta.laps || 24,
    length: meta.length || '5.0 km',
    turns: meta.turns || 14,
  };
}

function getCircuitCard(race, accentColor) {
  const c = accentColor || '#FF0000';
  const meta = MOTOGP_CIRCUITS[race.shortName] || {
    emoji: getFlag(race.country?.slice(0, 2)?.toUpperCase()) || '🏁',
    country: race.country,
    type: 'Permanente',
    label: race.circuitName,
    layout: null,
  };
  const circuitInfo = getCircuitInfo(race);
  const layout = meta.layout;
  const mapUrl = layout
    ? `${CIRCUIT_MAP_BASE}/${layout}.svg`
    : (meta.mapFile ? `${WIKI_MAP_BASE}/${encodeURIComponent(meta.mapFile)}` : null);
  const mapClass = layout ? 'track-map-img' : 'track-map-img track-map-wiki';
  const fbId = `track-fb-${race.shortName || race.round}`;

  return `
    <div class="circuit-identity-card mb24" style="--cic-color:${c}">
      <div class="cic-main-grid">
        <div class="cic-info-section">
          <div class="cic-flag">${meta.emoji || '🏁'}</div>
          <div class="cic-badge" style="background:${c}">${meta.type || 'GP'}</div>
          <div class="cic-country">${meta.country || race.country}</div>
          <div class="cic-label">${meta.label || race.raceName}</div>
          <div class="cic-label" style="margin-top:4px;font-size:11px;">${race.sponsoredName || ''}</div>
        </div>
        <div class="cic-map-section">
          ${mapUrl
            ? `<img src="${mapUrl}" alt="Trazado ${race.raceName}" class="${mapClass}"
                 style="max-width:100%;max-height:140px;filter:drop-shadow(0 0 10px ${c}88)"
                 onerror="this.style.display='none';document.getElementById('${fbId}').style.display='flex';" />`
            : ''}
          <div id="${fbId}" style="display:${mapUrl ? 'none' : 'flex'};align-items:center;justify-content:center;min-height:120px;color:var(--text3);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;flex-direction:column;gap:8px;">
            <span style="font-size:32px">🏍️</span>
            <span>${race.circuitName}</span>
          </div>
        </div>
      </div>
      <div class="cic-stats">
        <div class="cic-stat"><span class="cic-val" style="color:${c}">${circuitInfo.laps}</span><span class="cic-key">Vueltas</span></div>
        <div class="cic-stat"><span class="cic-val">${circuitInfo.length}</span><span class="cic-key">Long. Vuelta</span></div>
        <div class="cic-stat"><span class="cic-val">${circuitInfo.turns}</span><span class="cic-key">Curvas</span></div>
        <div class="cic-stat"><span class="cic-val" style="color:var(--green)">${race.dateStart?.split('-').reverse().slice(0,2).join('/') || '—'}</span><span class="cic-key">Fecha</span></div>
      </div>
    </div>`;
}

function getTeamLogoSVG(teamId, color) {
  const team = TEAMS[teamId];
  const c = color || team?.color || '#FFF';
  const abbr = team?.abbr || (team?.name || teamId).split(' ').map(w => w[0]).join('').slice(0, 3).toUpperCase();
  return `<svg viewBox="0 0 80 80" class="team-logo-svg"><rect x="6" y="6" width="68" height="68" rx="14" fill="${c}18" stroke="${c}" stroke-width="2.5"/><text x="40" y="48" font-family="Orbitron,Inter,sans-serif" font-weight="900" font-size="15" fill="${c}" text-anchor="middle">${abbr}</text></svg>`;
}

function getRiderBio(riderId) {
  const r = RIDERS[riderId];
  if (!r) return 'Piloto MotoGP 2026.';
  const s = STANDINGS_CACHE.riders.find(x => x.id === riderId);
  const team = TEAMS[r.team]?.name || '';
  const factory = CONSTRUCTORS[r.constructor]?.name || '';
  return `${r.name} (#${r.number}) representa a ${team} con moto ${factory}. En la temporada 2026 acumula ${s?.points || 0} puntos, ${s?.wins || 0} victorias y ${s?.podiums || 0} podios en MotoGP™.`;
}
