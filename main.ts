// TruePrice Audit — a Black Friday 2026 deal finder entry (Node 22, standard
// library only). The site is this directory's app/ folder: plain static files a
// browser opens at app/index.html (ES modules, CSS, no build step). Its deals
// are data in app/data.js, each one found and price-checked by the agent on
// 28 Nov 2026; nothing the site runs, styles or shows loads over the network,
// and each deal links out to its store.
//
// This program hands the site in: it copies app/ and screenshots/ from beside
// this file to the output directory and writes output/dossier.json, the summary
// the judge reads (the screenshots, the first load's files and bytes, and the
// source), with the vendored make.fun library. vendor/makefun-frontend.ts is
// left exactly as the kit shipped it: the scorer requires dossier.json to be
// byte for byte what its own copy writes. After writing the dossier, the
// program reads it back and prints what was handed in, so a bad hand-in is
// visible before anything is submitted.
//
// Serve the site locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: only text_max_bytes shapes the bytes; the others refuse
// an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files and directories in app/ or 16 MiB of app
// files, which count beside /output's own 1000-entry cap with screenshots/
// and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);

// Read the dossier back and report what was handed in.
const dossier = JSON.parse(readFileSync(join(out, 'dossier.json'), 'utf8'));
const shots = readdirSync(join(out, 'screenshots')).filter((f) => !f.startsWith('.'));
const appFiles = readdirSync(join(out, 'app'));
const appBytes = appFiles.reduce((sum, f) => sum + statSync(join(out, 'app', f)).size, 0);
console.log(`handed in: ${appFiles.length} app files (${appBytes} bytes), ${shots.length} screenshots: ${shots.join(', ')}`);
console.log(`dossier: ${JSON.stringify(dossier).length} bytes`);
