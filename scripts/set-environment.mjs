// Chooses the Zebron environment for this build (npm "prebuild").
//
// ZEBRON_ENV = production | staging. App Hosting sets it per backend
// (apphosting.staging.yaml). When App Hosting also tells the build its
// project (FIREBASE_CONFIG / FIREBASE_WEBAPP_CONFIG), the environment must
// match that project, so a staging backend can never build a site that
// talks to production (or the other way round). Without ZEBRON_ENV the
// project decides; on a developer's computer it is production.
//
// Writes src/app/core/environment/active-environment.ts only when it changes.
import fs from 'node:fs';

const PROJECTS = { production: 'zebron-2b49f', staging: 'zebron-staging' };

function buildProject() {
  for (const variable of ['FIREBASE_WEBAPP_CONFIG', 'FIREBASE_CONFIG']) {
    const value = process.env[variable];
    if (!value) continue;
    try {
      const projectId = JSON.parse(value).projectId;
      if (projectId) return projectId;
    } catch {
      // Not JSON: ignore.
    }
  }
  return process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || '';
}

const project = buildProject();
const fromProject = Object.keys(PROJECTS).find((name) => PROJECTS[name] === project);
const name = (process.env.ZEBRON_ENV || fromProject || 'production').trim();

if (!PROJECTS[name]) {
  console.error(`ZEBRON_ENV must be one of ${Object.keys(PROJECTS).join(', ')}; got "${name}".`);
  process.exit(1);
}
if (project && project !== PROJECTS[name]) {
  console.error(`This build runs in project "${project}" but would use the ${name} settings (${PROJECTS[name]}). Set ZEBRON_ENV for this backend (apphosting.<environment>.yaml).`);
  process.exit(1);
}

const file = 'src/app/core/environment/active-environment.ts';
const current = fs.readFileSync(file, 'utf8');
const next = current.replace(/ACTIVE_ENVIRONMENT: ZebronEnvironmentName = '[a-z]+'/,
  `ACTIVE_ENVIRONMENT: ZebronEnvironmentName = '${name}'`);
if (next !== current) fs.writeFileSync(file, next);
console.log(`Zebron environment: ${name}${project ? ` (project ${project})` : ''}`);
