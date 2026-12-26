/**
 * Creates or updates the private Cloud Run service office-converter.
 *
 *   node services/office-converter/deploy.mjs zebron-staging            shows the commands
 *   node services/office-converter/deploy.mjs zebron-staging --apply    runs them
 *
 * Staging first, then zebron-2b49f (production). Safe to run again.
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const [project, flag] = process.argv.slice(2);
if (!['zebron-staging', 'zebron-2b49f'].includes(project)) throw new Error('Name the project: zebron-staging or zebron-2b49f.');
const apply = flag === '--apply';
const windows = process.platform === 'win32';

function gcloud(args, { read = false, mayFail = false } = {}) {
  if (!read) console.log(`gcloud ${args.join(' ')}`);
  if (!read && !apply) return '';
  const result = spawnSync(windows ? 'gcloud.cmd' : 'gcloud', [...args, '--project', project, '--quiet'], {
    encoding: 'utf8',
    shell: windows,
    stdio: ['ignore', 'pipe', read ? 'pipe' : 'inherit'],
  });
  if (result.status !== 0 && !mayFail) throw new Error(`gcloud ended with ${result.status}: ${result.stderr ?? ''}`);
  return result.status === 0 ? result.stdout.trim() : '';
}

const region = 'us-central1';
const service = 'office-converter';
const identity = `${service}@${project}.iam.gserviceaccount.com`;
const source = fileURLToPath(new URL('.', import.meta.url)).replace(/[\\/]$/, '');

const number = gcloud(['projects', 'describe', project, '--format=value(projectNumber)'], { read: true });

// Its own identity, with no role: a file that broke out of LibreOffice could reach nothing.
if (!gcloud(['iam', 'service-accounts', 'describe', identity, '--format=value(email)'], { read: true, mayFail: true })) {
  gcloud(['iam', 'service-accounts', 'create', service, '--display-name=office-converter']);
}

gcloud([
  'run', 'deploy', service, '--source', source, '--region', region,
  '--service-account', identity, '--no-allow-unauthenticated',
  '--concurrency', '1', '--min-instances', '0', '--max-instances', '3',
  '--cpu', '2', '--memory', '2Gi', '--timeout', '180',
]);

// Only the Cloud Functions may call it.
gcloud([
  'run', 'services', 'add-iam-policy-binding', service, '--region', region,
  `--member=serviceAccount:${number}-compute@developer.gserviceaccount.com`, '--role=roles/run.invoker',
]);
console.log(apply ? 'Done.' : 'Nothing was changed. Add --apply to run these commands.');
