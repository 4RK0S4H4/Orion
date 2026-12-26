/* A few child processes side by side (issue #30: the checker proofs and the page checker ran one page after another, 11 and
   9 minutes of a CI job on a four-core runner). Each task runs as spawnSync would run it (status, signal, stdout, stderr;
   killed at its timeout), and the results come back in the order the tasks were given, so what is printed and checked is
   exactly what a run one after another prints and checks.
     const results = await pool([[cmd, args, { timeout }], ...], jobs)
   S4_JOBS sets how many at once (default: the cores less one, at most 3). */
import { spawn } from 'node:child_process';
import os from 'node:os';

export const JOBS = Math.max(1, +process.env.S4_JOBS || Math.min(3, (os.availableParallelism ? os.availableParallelism() : os.cpus().length) - 1));

export function run(cmd, args, { timeout = 120000, cwd } = {}) {
  return new Promise((done) => {
    const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', timedOut = false;
    child.stdout.setEncoding('utf8').on('data', (d) => { stdout += d; });
    child.stderr.setEncoding('utf8').on('data', (d) => { stderr += d; });
    const t = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); }, timeout);
    child.on('close', (status, signal) => { clearTimeout(t); done({ status: timedOut ? null : status, signal: timedOut ? 'SIGTERM' : signal, stdout, stderr }); });
    child.on('error', (error) => { clearTimeout(t); done({ status: null, signal: null, stdout, stderr, error }); });
  });
}

if (JOBS > 1 && !process.env.S4_CHECK_JOBS) process.env.S4_CHECK_JOBS = '1';   /* a page checker started here looks at one size at a time: its neighbours have the other cores (round 152) */

export async function pool(tasks, jobs = JOBS) {
  const out = new Array(tasks.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(jobs, tasks.length) }, async () => {
    while (next < tasks.length) { const i = next++; const [cmd, args, opts] = tasks[i]; out[i] = await run(cmd, args, opts); }
  }));
  return out;
}
