import { chromium } from 'playwright';
import { mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'publicacion', 'capturas');
const DESTACADAS_ONLY = process.argv.includes('--destacadas');
const BASE = process.env.CAPTURE_URL || 'http://127.0.0.1:8080/';
const VIEWPORT = { width: 1440, height: 900 };

function slug(text) {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function waitReady(page) {
  await page.waitForFunction(() => {
    const loading = document.getElementById('loadingScreen');
    const hidden = !loading || loading.style.display === 'none';
    const main = document.getElementById('mainContent');
    const hasContent = main && (
      main.querySelector('.card, .f1-table, .stat-card, .driver-pro-card, .driver-hero, .h2h-wrap')
    );
    return hidden && hasContent;
  }, { timeout: 120000 });
  await page.waitForTimeout(900);
  const portrait = page.locator('.dpc-face-img.is-official');
  if (await portrait.count() > 0) {
    await portrait.first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(800);
  }
}

async function setFilters(page, { race = 'all', team = 'all', rider = 'all' }) {
  await page.selectOption('#filterRace', String(race));
  await page.waitForTimeout(200);
  await page.selectOption('#filterTeam', team);
  await page.waitForTimeout(200);
  await page.selectOption('#filterRider', rider);
  await waitReady(page);
}

async function screenshot(page, folder, filename, { fullPage = true, clip } = {}) {
  const dir = join(OUT, folder);
  mkdirSync(dir, { recursive: true });
  await page.screenshot({
    path: join(dir, filename),
    fullPage: clip ? false : fullPage,
    clip,
    animations: 'disabled',
  });
  console.log('✓', join(folder, filename));
}

async function screenshotHeaderFilters(page, folder, filename) {
  const header = page.locator('header');
  const filters = page.locator('.filters-bar');
  await header.waitFor({ state: 'visible' });
  await filters.waitFor({ state: 'visible' });
  const hb = await header.boundingBox();
  const fb = await filters.boundingBox();
  if (!hb || !fb) throw new Error('No se pudo medir header/filtros');
  await screenshot(page, folder, filename, {
    fullPage: false,
    clip: {
      x: 0,
      y: Math.max(0, Math.floor(hb.y)),
      width: VIEWPORT.width,
      height: Math.ceil(hb.height + fb.height + 2),
    },
  });
}

async function main() {
  mkdirSync(OUT, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
  });
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await waitReady(page);

  await setFilters(page, {});
  await screenshot(page, 'destacadas', '01-campeonato-general-todo.png');
  await screenshotHeaderFilters(page, 'destacadas', '02-header-y-filtros.png');

  const riderOptions = await page.$$eval('#filterRider option', opts =>
    opts.map(o => ({ value: o.value, text: o.textContent?.trim() || '' }))
      .filter(o => o.value !== 'all')
  );

  const raceOptions = await page.$$eval('#filterRace option', opts =>
    opts.map(o => ({ value: o.value, text: o.textContent?.trim() || '' }))
      .filter(o => o.value !== 'all')
  );
  const finishedRaces = raceOptions.filter(r => r.text.startsWith('✓'));
  const firstRace = finishedRaces[0]?.value || raceOptions[0]?.value || '1';
  const secondRace = finishedRaces[1]?.value || finishedRaces[0]?.value || '2';

  if (!DESTACADAS_ONLY) {
    for (const r of finishedRaces) {
      await setFilters(page, { race: r.value });
      const name = `${String(r.value).padStart(2, '0')}-${slug(r.text.replace(/^✓\s*Rd\s*\d+:\s*/i, ''))}.png`;
      await screenshot(page, 'carreras', name);
    }

    const teamOptions = await page.$$eval('#filterTeam option', opts =>
      opts.map(o => ({ value: o.value, text: o.textContent?.trim() || '' }))
        .filter(o => o.value !== 'all')
    );
    for (const t of teamOptions) {
      await setFilters(page, { team: t.value });
      await screenshot(page, 'equipos', `${slug(t.text)}.png`);
    }

    for (const d of riderOptions) {
      await setFilters(page, { race: 'all', team: 'all', rider: d.value });
      const label = d.text.replace(/^.\s*/, '').split(' ').pop() || d.value;
      await screenshot(page, 'pilotos', `${slug(label)}.png`);
    }
  }

  const combos = [
    { file: '03-una-carrera-terminada.png', race: firstRace, team: 'all', rider: 'all' },
    { file: '04-segunda-carrera-terminada.png', race: secondRace, team: 'all', rider: 'all' },
    { file: '05-todas-carreras-equipo-ducati.png', race: 'all', team: 'ducati_lenovo_team', rider: 'all' },
    { file: '06-todas-carreras-equipo-ktm-factory.png', race: 'all', team: 'red_bull_ktm_factory_racing', rider: 'all' },
    { file: '07-todas-carreras-equipo-aprilia.png', race: 'all', team: 'aprilia_racing', rider: 'all' },
    { file: '08-carrera-equipo-ducati-todos-pilotos.png', race: firstRace, team: 'ducati_lenovo_team', rider: 'all' },
    { file: '09-todas-carreras-piloto-marquez.png', race: 'all', team: 'all', rider: 'marc_marquez' },
    { file: '10-todas-carreras-piloto-bagnaia.png', race: 'all', team: 'all', rider: 'francesco_bagnaia' },
    { file: '11-todas-carreras-piloto-martin.png', race: 'all', team: 'all', rider: 'jorge_martin' },
    { file: '12-piloto-marquez-perfil.png', race: 'all', team: 'all', rider: 'marc_marquez' },
    { file: '13-piloto-bagnaia-perfil.png', race: 'all', team: 'all', rider: 'francesco_bagnaia' },
    { file: '14-piloto-martin-perfil.png', race: 'all', team: 'all', rider: 'jorge_martin' },
    { file: '15-piloto-acosta-perfil.png', race: 'all', team: 'all', rider: 'pedro_acosta' },
    { file: '16-equipo-vr46-vista.png', race: 'all', team: 'pertamina_enduro_vr46_racing_team', rider: 'all' },
    { file: '17-carrera-equipo-piloto-marquez.png', race: firstRace, team: 'ducati_lenovo_team', rider: 'marc_marquez' },
    { file: '18-todas-carreras-equipo-yamaha.png', race: 'all', team: 'monster_energy_yamaha_motogp_team', rider: 'all' },
  ];

  for (const c of combos) {
    await setFilters(page, { race: c.race, team: c.team, rider: c.rider });
    await screenshot(page, 'destacadas', c.file);
  }

  await browser.close();
  console.log('\nCapturas guardadas en:', OUT);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
