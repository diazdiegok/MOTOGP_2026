# MotoGP 2026 — Tablero de Temporada

Dashboard web estático de la temporada MotoGP 2026. Campeonato de pilotos y constructores, resultados por GP, sprint y filtros interactivos.

## Stack

- HTML / CSS / JS vanilla
- [Chart.js](https://www.chartjs.org/) (preparado para Fase 2)
- API oficial [MotoGP PulseLive](https://api.motogp.pulselive.com/motogp/v1)

## Uso local

```powershell
cd "c:\Users\diego\Desktop\MotoGP_2026"
npx serve -l 8080
```

Abrir http://127.0.0.1:8080

## GitHub Pages

Publicar la carpeta raíz en `diazdiegok.github.io/MotoGP_2026/`.

## CORS / datos

La API PulseLive bloquea peticiones directas del navegador. Al abrir la página el tablero intenta:

1. **API en vivo** (con proxies CORS: `codetabs`, `allorigins`)
2. **Caché local** `cache/season-2026.json` solo si la API falla

Tras cada carrera, al recargar la página deberías ver resultados nuevos si la API ya los publicó.

Regenerar caché:

```powershell
node scripts/build-cache.mjs
```

## Fase 1 (MVP)

- Campeonato pilotos + constructores
- Calendario 2026 (22 GPs)
- Resultados de carrera con sprint y vuelta rápida
- Filtros por GP / equipo / piloto
- Perfil piloto y vista equipo

## Publicación (LinkedIn)

Carpeta `publicacion/` con textos y capturas para redes:

```powershell
npm run serve
npm run capture
```

Ver `publicacion/README.md` y `publicacion/LINKEDIN.md`.
