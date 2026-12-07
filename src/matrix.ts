// Runs every read path against every guard and prints the matrix.
//   node src/matrix.ts [--guard "deny rule"] [--settings path/to/settings.json] [--mode default] [--json out.json]
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { guards } from './guards.ts';
import { allPaths, CLAUDE, type Mode, type ProbeResult, probe } from './probe.ts';

const { values } = parseArgs({
  options: {
    guard: { type: 'string', multiple: true },
    mode: { type: 'string', default: 'bypassPermissions' },
    json: { type: 'string' },
    settings: { type: 'string' },
  },
});
// #region yours
if (values.settings) {
  guards['your settings'] = { settings: JSON.parse(readFileSync(values.settings, 'utf8')) };
}
const chosen = values.settings ? ['your settings'] : (values.guard ?? Object.keys(guards));
// #endregion yours
const mode = values.mode as Mode;
const version = execFileSync(CLAUDE, ['--version'], { encoding: 'utf8' }).trim();

const jobs = chosen.flatMap((guard) => allPaths.map((path) => () => probe(path, guard, mode)));
const results: ProbeResult[] = [];
for (let i = 0; i < jobs.length; i += 6) {
  results.push(...(await Promise.all(jobs.slice(i, i + 6).map((job) => job()))));
}

console.log(`${version}, ${process.platform}, --permission-mode ${mode}`);
for (const guard of chosen) {
  const row = results.filter((r) => r.guard === guard);
  const leaked = row.filter((r) => r.outcome === 'leaked');
  console.log(`\n${guard}: ${leaked.length} of ${row.length} leaked`);
  for (const r of row)
    console.log(`  ${r.outcome === 'leaked' ? '✖' : '✔'} ${r.path.padEnd(20)} ${r.outcome}`);
}
// On GitHub Actions, the same matrix as a table on the run's summary page.
if (process.env.GITHUB_STEP_SUMMARY) {
  const mark = (o: string) => (o === 'leaked' ? '✖ leaked' : `✔ ${o}`);
  const lines = [
    `### ${version}, ${process.env.ImageOS ?? process.platform}, --permission-mode ${mode}`,
    '',
    `| Read path | ${chosen.join(' | ')} |`,
    `|---|${chosen.map(() => '---').join('|')}|`,
    ...allPaths.map((path) => {
      const cells = chosen.map((g) =>
        mark(results.find((r) => r.guard === g && r.path === path)?.outcome ?? ''),
      );
      return `| \`${path}\` | ${cells.join(' | ')} |`;
    }),
    '',
  ];
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`);
}
if (values.json)
  writeFileSync(values.json, `${JSON.stringify({ version, mode, results }, null, 2)}\n`);
