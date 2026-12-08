// Quick sanity checks run in CI: JS syntax, valid JSON, and every UI language has every string.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const root = join(import.meta.dirname, '..');
let failed = 0;
const fail = (m) => { console.error('✗', m); failed++; };
const walk = (dir, out = []) => { for (const f of readdirSync(dir)) { if (f === 'node_modules' || f.startsWith('.')) continue; const p = join(dir, f); statSync(p).isDirectory() ? walk(p, out) : out.push(p); } return out; };

for (const p of walk(join(root, 'extension')).concat(walk(join(root, 'server')), walk(join(root, 'scripts')))) {
  if (p.endsWith('.js') || p.endsWith('.mjs')) { try { execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' }); } catch (e) { fail(`${p}: ${e.stderr}`); } }
  if (p.endsWith('.json')) { try { JSON.parse(readFileSync(p, 'utf8')); } catch (e) { fail(`${p}: ${e.message}`); } }
}

const sandbox = { navigator: { language: 'en' } };
sandbox.globalThis = sandbox;
vm.runInNewContext(readFileSync(join(root, 'extension/shared/i18n.js'), 'utf8'), sandbox);
const { strings, UI_LANGS } = sandbox.DC_I18N;
const keys = Object.keys(strings.en);
for (const [code] of UI_LANGS) {
  const missing = keys.filter((k) => !(k in strings[code]));
  if (missing.length) fail(`i18n ${code} is missing: ${missing.join(', ')}`);
}
const manifest = JSON.parse(readFileSync(join(root, 'extension/manifest.json'), 'utf8'));
for (const loc of readdirSync(join(root, 'extension/_locales'))) {
  const msgs = JSON.parse(readFileSync(join(root, 'extension/_locales', loc, 'messages.json'), 'utf8'));
  if (msgs.extDescription.message.length > 132) fail(`${loc} description is longer than 132 characters`);
}
if (failed) process.exit(1);
console.log(`✓ all checks passed (version ${manifest.version}, ${UI_LANGS.length} UI languages, ${keys.length} strings)`);
