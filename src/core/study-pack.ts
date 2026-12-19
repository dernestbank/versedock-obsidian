import { unzipSync } from 'fflate';
import { sha256 } from './module-installation';
import { checkCancelled } from './reading-modules';

export interface StudyPart {
  bytes: number;
  sha256: string;
  files: Record<string, number>;
}
export interface StudyIndex {
  bytes: number;
  sha256: string;
  parts: StudyPart[];
}
declare const SWORDDOCK_STUDY: StudyIndex | undefined;
export const studyIndex = typeof SWORDDOCK_STUDY === 'undefined' ? null : SWORDDOCK_STUDY;

export interface StudyStore {
  present(part: StudyPart): Promise<boolean>;
  read(part: StudyPart): Promise<Uint8Array>;
  save(part: StudyPart, bytes: Uint8Array): Promise<void>;
}

export async function verifyPart(part: Pick<StudyPart, "bytes" | "sha256">, data: Uint8Array): Promise<void> {
  if (data.length !== part.bytes || await sha256(data) !== part.sha256)
    throw Error('Study data failed verification. Choose Set up offline study to repair it.');
}

/** The executable pins every part and the entire transfer. ZIP names never become vault paths. */
export class StudyPack {
  private readonly lookup = new Map<string, StudyPart>();
  private cached?: { part: StudyPart; bytes: Uint8Array };
  private active = false;
  private installing = false;
  get ready(): boolean { return this.active; }

  constructor(readonly index: StudyIndex, private readonly store: StudyStore) {
    for (const part of index.parts) for (const key of Object.keys(part.files)) this.lookup.set(key, part);
  }

  async open(): Promise<void> {
    // Only stat at startup. Each compressed part is authenticated before the first read.
    this.cached = undefined;
    this.active = false;
    for (const part of this.index.parts) if (!await this.store.present(part)) return;
    this.active = true;
  }

  size(key: string): number | null {
    return this.lookup.get(key)?.files[key] ?? null;
  }

  async read(key: string): Promise<string> {
    const part = this.lookup.get(key);
    if (!this.active || !part) throw Error('Study resource unavailable.');
    let bytes = this.cached?.part === part ? this.cached.bytes : undefined;
    if (!bytes) {
      bytes = await this.store.read(part);
      await verifyPart(part, bytes);
      this.cached = { part, bytes };
    }
    const raw = unzipSync(bytes, { filter: entry => entry.name === key })[key];
    if (!raw || raw.length !== part.files[key]) throw Error('Incomplete study resource.');
    return new TextDecoder().decode(raw);
  }

  async install(source: () => Promise<ArrayBuffer>, signal: AbortSignal,
    progress: (message: string) => void): Promise<void> {
    if (this.installing) throw Error('Offline study setup is already running.');
    this.installing = true;
    try {
      checkCancelled(signal);
      const archive = new Uint8Array(await source());
      checkCancelled(signal);
      progress('Verifying the study pack…');
      // Reject unknown files before inspecting any ZIP headers or decompressing any content.
      await verifyPart(this.index, archive);
      for (const [i, part] of this.index.parts.entries()) {
        checkCancelled(signal);
        progress('Saving study data · ' + (i + 1) + ' of ' + this.index.parts.length);
        const file = i + '.zip';
        const bytes = unzipSync(archive, { filter: entry => entry.name === file })[file];
        if (!bytes) throw Error('Incomplete offline study pack.');
        await verifyPart(part, bytes);
        checkCancelled(signal);
        await this.store.save(part, bytes);
      }
      checkCancelled(signal);
      this.cached = undefined;
      this.active = true;
    } finally {
      this.installing = false;
    }
  }
}
