// Waits for the GitHub Actions runs of a pushed commit and prints a short result (few lines = few tokens).
// The Claude session starts it in the background after every `git push`: `node scripts/watch-ci.mjs [sha]`
// (default: HEAD). Exit 0 = all passed (or superseded by a newer push), 1 = something failed, 2 = no runs / timeout.
// On a failure it prints the failing Playwright tests and their first error lines, not the whole log.
import { execFileSync } from 'node:child_process';

const sh = (cmd, args) => execFileSync(cmd, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 64 << 20 }).trim();
const sha = process.argv[2] || sh('git', ['rev-parse', 'HEAD']);
const short = sha.slice(0, 7);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const runs = () => {
  try { return JSON.parse(sh('gh', ['run', 'list', '--commit', sha, '--json', 'databaseId,name,status,conclusion'])); }
  catch { return null; }
};

const start = Date.now();
let rs = [];
for (;;) {
  await sleep(20_000);
  rs = runs() ?? rs;
  if (rs.length && rs.every((r) => r.status === 'completed')) break;
  if (!rs.length && Date.now() - start > 3 * 60_000) { console.log(`CI ${short}: no runs appeared`); process.exit(2); }
  if (Date.now() - start > 30 * 60_000) { console.log(`CI ${short}: timeout, still running`); process.exit(2); }
}

const real = rs.filter((r) => r.conclusion !== 'cancelled');
if (!real.length) { console.log(`CI ${short}: cancelled (a newer push is running)`); process.exit(0); }
const bad = real.filter((r) => r.conclusion !== 'success');
console.log(`CI ${short}: ${bad.length ? 'FAILED' : 'passed'} — ` + real.map((r) => `${r.name} ${r.conclusion === 'success' ? '✔' : '✘ ' + r.conclusion}`).join(', '));
for (const r of bad) {
  let logText = '';
  try { logText = sh('gh', ['run', 'view', String(r.databaseId), '--log-failed']); } catch { continue; }
  const lines = logText.split('\n').map((l) => l.replace(/^[^\t]*\t[^\t]*\t(\S+Z )?/, ''));
  const picked = [];
  const seen = new Set();
  for (let i = 0; i < lines.length && picked.length < 40; i++) {
    const l = lines[i];
    if (/✘/.test(l)) { const t = l.trim(); if (!seen.has(t)) { seen.add(t); picked.push(t); } continue; }
    if (/^\s*\d+\) \[/.test(l)) {
      // the numbered failure block: keep its error message and the spec line it points at
      for (let j = i + 1; j < Math.min(lines.length, i + 25); j++) {
        const m = lines[j].trim();
        if (/^(Error|TimeoutError|Expected|Received|at .*\.spec\.ts)/.test(m) && !seen.has(m)) { seen.add(m); picked.push('    ' + m); }
      }
    }
  }
  if (!picked.length) picked.push(...lines.filter((l) => /error/i.test(l)).slice(0, 15).map((l) => l.trim()));
  console.log(`--- ${r.name}:\n` + picked.join('\n'));
}
process.exit(bad.length ? 1 : 0);
