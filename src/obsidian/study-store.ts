import { requestUrl, type App } from 'obsidian';
import { type StudyPart, type StudyStore, verifyPart } from '../core/study-pack';
import { pathGuard } from './resource-store';

export function studyUrl(version: string): string {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error('Invalid study release.');
  return 'https://github.com/dernestbank/versedock-obsidian/releases/download/' + version + '/SwordDock-study.zip';
}

export async function downloadStudyPack(version: string, expected: number, signal: AbortSignal): Promise<ArrayBuffer> {
  if (signal.aborted) throw Error('Installation cancelled.');
  // Obsidian may finish the request after cancellation. Never install its late response.
  let cancel = () => {};
  let timer: number | undefined;
  const interrupted = new Promise<never>((_, reject) => {
    cancel = () => reject(Error('Installation cancelled.'));
    signal.addEventListener('abort', cancel, {once:true});
    timer = window.setTimeout(() => reject(Error('Study pack download timed out.')), 120_000);
  });
  try {
    const response = await Promise.race([requestUrl({ url: studyUrl(version), throw: false }), interrupted]);
    if (response.status !== 200 || response.arrayBuffer.byteLength !== expected)
      throw Error('The matching study pack was unavailable.');
    return response.arrayBuffer;
  } finally {
    window.clearTimeout(timer);
    signal.removeEventListener('abort', cancel);
  }
}

/** A verified, immutable part can be reused after an update or interrupted import. */
export async function createStudyStore(app: App): Promise<StudyStore> {
  const { adapter, configDir } = app.vault;
  const base = configDir + '/versedock';
  const root = base + '/study';
  const guard = await pathGuard(app, root);
  const name = (part: StudyPart) => {
    if (!/^[a-f0-9]{64}$/.test(part.sha256) || part.bytes >= 5_000_000) throw Error('Invalid study part.');
    return part.sha256 + '.zip';
  };
  async function present(part: StudyPart) {
    const file = name(part);
    const stat = await adapter.stat(root + '/' + file);
    if (!stat) return false;
    await guard(file);
    return stat.type === 'file' && stat.size === part.bytes;
  }
  async function read(part: StudyPart) {
    if (!await present(part)) throw Error('Offline study files are incomplete. Run setup again.');
    return new Uint8Array(await adapter.readBinary(root + '/' + name(part)));
  }
  return {
    read, present,
    async save(part, bytes) {
      await guard('', true);
      if (!await adapter.exists(base)) await adapter.mkdir(base);
      if (!await adapter.exists(root)) await adapter.mkdir(root);
      await guard('');
      const file = name(part);
      const target = root + '/' + file;
      if (await present(part)) {
        const existing = await read(part);
        if (existing.every((value, i) => value === bytes[i]) && existing.length === bytes.length) return;
      }
      // Never write through an existing path. Preserve damaged data in case recovery is needed.
      const id = crypto.randomUUID();
      const temp = '.install-' + id;
      const stage = root + '/' + temp;
      if (await adapter.exists(stage)) throw Error('Study staging path already exists.');
      try {
        await adapter.writeBinary(stage, new Uint8Array(bytes).buffer);
        await guard(temp);
        await verifyPart(part, new Uint8Array(await adapter.readBinary(stage)));
        if (await adapter.exists(target)) {
          await guard(file);
          if ((await adapter.stat(target))?.type !== 'file') throw Error('Unexpected study directory.');
          await adapter.rename(target, target + '.damaged-' + id);
        }
        await adapter.rename(stage, target);
      } finally {
        if (await adapter.exists(stage)) { await guard(temp); await adapter.remove(stage); }
      }
    }
  };
}
