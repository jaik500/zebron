// Chooses the Zebron environment for this build (npm "prebuild").
// ZEBRON_ENV = production (default) | staging. App Hosting sets it per
// backend (apphosting.staging.yaml). Writes
// src/app/core/environment/active-environment.ts only when it changes.
import fs from 'node:fs';

const NAMES = ['production', 'staging'];
const name = (process.env.ZEBRON_ENV || 'production').trim();
if (!NAMES.includes(name)) {
  console.error(`ZEBRON_ENV must be one of ${NAMES.join(', ')}; got "${name}".`);
  process.exit(1);
}

const file = 'src/app/core/environment/active-environment.ts';
const current = fs.readFileSync(file, 'utf8');
const next = current.replace(/ACTIVE_ENVIRONMENT: ZebronEnvironmentName = '[a-z]+'/,
  `ACTIVE_ENVIRONMENT: ZebronEnvironmentName = '${name}'`);
if (next === current) {
  console.log(`Zebron environment: ${name}`);
} else {
  fs.writeFileSync(file, next);
  console.log(`Zebron environment: ${name} (active-environment.ts updated)`);
}
