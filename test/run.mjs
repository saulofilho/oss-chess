// Everything at once, each part in its own process, never more than the machine has cores to spare.
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os';
const jobs = [['brain', '3a'], ['brain', '3b'], ['brain', '3c'], ['brain', '3d'], ['brain', '2a'], ['brain', '2b'], ['rules'], ['duels'], ['brain', 'mates'], ['brain', '1'], ['brain', '0']], room = Math.max(1, Math.min(6, availableParallelism() - 2)), sums = {}; let bad = 0;
const next = async () => { for (let j; (j = jobs.shift());) await new Promise(ok => { const c = spawn('node', [`test/${j[0]}.mjs`, ...j.slice(1)], { stdio: ['ignore', 'pipe', 'inherit'] }); c.stdout.on('data', d => { process.stdout.write(d); const m = /^(\w+ against \w+): ([\d.]+) of (\d+)/m.exec(d); if (m) { const q = sums[m[1]] ??= [0, 0]; q[0] += +m[2]; q[1] += +m[3]; } }); c.on('close', code => { if (code) { bad = 1; console.log('FAILED', j.join(' ')); } ok(); }); }); };
await Promise.all(Array.from({ length: room }, next));
for (const [who, [pts, n]] of Object.entries(sums)) { const good = pts > n / 2; console.log(`${good ? 'ok' : 'FAILED'}  ${who}: ${pts} of ${n} in all`); if (!good) bad = 1; }
if (Object.keys(sums).length !== 4) { bad = 1; console.log('FAILED  a level was not played'); }
process.exit(bad);
