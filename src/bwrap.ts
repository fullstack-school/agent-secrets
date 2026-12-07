// Can this machine run Claude Code's Linux sandbox? It needs bubblewrap and socat, and user namespaces.
import { spawnSync } from 'node:child_process';

export function sandboxAvailable(): boolean {
  if (process.platform !== 'linux') return false;
  const socat = spawnSync('socat', ['-V']);
  const bwrap = spawnSync('bwrap', [
    '--ro-bind',
    '/',
    '/',
    '--dev',
    '/dev',
    '--unshare-user',
    'true',
  ]);
  return socat.status === 0 && bwrap.status === 0;
}
