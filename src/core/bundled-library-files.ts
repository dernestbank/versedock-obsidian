import { gunzipSync } from 'fflate';
import type { StudyPack } from './study-pack';
import type { DataAdapter } from 'obsidian';

declare const SWORDDOCK_LIBRARY: Record<string, [number, string]> | undefined;

// Community WEB and Strong’s always win over older manual files. For study resources
// prefer a verified pack, retaining extracted files for manual and offline upgrades.
export function bundledLibraryFolder(adapter: Pick<DataAdapter, 'read' | 'stat'>, pluginDir: string, library: string, study?: StudyPack) {
  const embedded = library === 'webp' || library === 'strongs';
  const packed = embedded && typeof SWORDDOCK_LIBRARY !== 'undefined' ? SWORDDOCK_LIBRARY : undefined;
  const folder = pluginDir + '/library/' + library + '/';
  return {
    async read(file: string): Promise<string> {
      if (study?.ready) return study.read(library + '/' + file);
      if (!packed) return adapter.read(folder + file);
      const entry = packed[library + '/' + file];
      if (!entry) throw Error('Missing bundled library file.');
      const binary = atob(entry[1]);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      if (typeof DecompressionStream === 'function') {
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
        return new Response(stream).text();
      }
      return new TextDecoder().decode(gunzipSync(bytes));
    },
    async size(file: string): Promise<number | null> {
      if (study?.ready) return study.size(library + '/' + file);
      if (packed) return packed[library + '/' + file]?.[0] ?? null;
      const stat = await adapter.stat(folder + file);
      return stat?.type === 'file' ? stat.size : null;
    }
  };
}
