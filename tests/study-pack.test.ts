import { afterEach, describe, it, expect, vi } from 'vitest';
import { strToU8, zipSync } from 'fflate';
import { StudyPack, type StudyStore } from '../src/core/study-pack';
import { sha256 } from '../src/core/module-installation';
import { bundledLibraryFolder } from '../src/core/bundled-library-files';
import { downloadStudyPack, studyUrl } from '../src/obsidian/study-store';
import { requestUrl } from 'obsidian';

vi.mock('obsidian', () => ({requestUrl:vi.fn(), Platform:{isDesktopApp:false}, FileSystemAdapter:class {}}));

async function fixture() {
  const contents = ['interlinear/JHN-3.json','mhc/JHN.json'];
  const raw = strToU8('λόγος · קוּם');
  const bytes = contents.map(name => zipSync({ [name]:raw }));
  const parts = await Promise.all(bytes.map(async (data,i) => ({
    sha256:await sha256(data), bytes:data.length, files:{[contents[i]]:raw.length}
  })));
  const archive = zipSync({'0.zip':bytes[0], '1.zip':bytes[1]}, {level:0});
  const index = {bytes:archive.length, sha256:await sha256(archive), parts};
  const saved = new Map<string, Uint8Array>();
  const store: StudyStore = {
    present: async p => saved.get(p.sha256)?.length === p.bytes,
    read: async p => saved.get(p.sha256)!,
    save: async (p,data) => {saved.set(p.sha256,data.slice());}
  };
  const pack = new StudyPack(index,store);
  const source = async () => new Uint8Array(archive).buffer;
  const install = (signal=new AbortController().signal) => pack.install(source,signal,vi.fn());
  return { pack,saved,store,parts,archive,source,install,index,raw };
}

describe('offline study pack', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('releases a cancelled network transfer without waiting for the host', async () => {
    vi.stubGlobal('window',globalThis);
    vi.mocked(requestUrl).mockReturnValueOnce(new Promise(()=>{}) as ReturnType<typeof requestUrl>);
    const cancel = new AbortController();
    const pending = downloadStudyPack('0.1.20',10,cancel.signal);
    cancel.abort();
    await expect(pending).rejects.toThrow(/cancel/i);
  });
  it('retains extracted data until the verified pack is active, then reopens without a download', async () => {
    const {pack,store,index,install,raw} = await fixture();
    const adapter = {read:vi.fn().mockResolvedValue('manual'),stat:vi.fn()};
    const folder = bundledLibraryFolder(adapter,'plugin','interlinear',pack);
    expect(await folder.read('JHN-3.json')).toBe('manual');
    await install();
    expect(await folder.read('JHN-3.json')).toBe('λόγος · קוּם');
    expect(await folder.size('JHN-3.json')).toBe(raw.length);
    expect(await folder.size('unknown')).toBeNull();
    await expect(folder.read('../file')).rejects.toThrow();
    const restarted = new StudyPack(index,store);
    await restarted.open();
    expect(restarted.ready).toBe(true);
    expect(await restarted.read('mhc/JHN.json')).toBe('λόγος · קוּם');
    expect(adapter.read).toHaveBeenCalledTimes(1);
  });

  it('rejects changed ZIPs before extraction and does not expose incomplete parts after restart', async () => {
    const {pack,archive,install,store,saved,index} = await fixture();
    archive[0] ^= 1;
    await expect(install()).rejects.toThrow(/verification/);
    expect(saved.size).toBe(0);
    archive[0] ^= 1;
    const save=store.save;
    store.save = async (part,data) => {
      if(saved.size) throw Error('disk full');
      await save(part,data);
    };
    await expect(install()).rejects.toThrow('disk full');
    const reopened=new StudyPack(index,store);
    await reopened.open();
    expect(reopened.ready).toBe(false);
    expect(pack.ready).toBe(false);
    store.save=save;
    await install();
    expect(pack.ready).toBe(true);
  });

  it('refuses same-length disk damage before decoding and permits repair', async () => {
    const {pack,install,saved,parts}=await fixture();
    await install();
    saved.get(parts[0].sha256)![0] ^= 1;
    await expect(pack.read('interlinear/JHN-3.json')).rejects.toThrow(/verification/);
    await install();
    expect(await pack.read('interlinear/JHN-3.json')).toBe('λόγος · קוּם');
  });

  it('discards a cancelled transfer and blocks concurrent activations', async () => {
    const {pack,source,install,saved}=await fixture();
    const controller=new AbortController();
    const pending=pack.install(async()=>{
      await expect(install()).rejects.toThrow(/already running/);
      controller.abort();
      return source();
    },controller.signal,vi.fn());
    await expect(pending).rejects.toThrow(/cancel/i);
    expect(saved.size).toBe(0);
    await install();
    expect(pack.ready).toBe(true);
  });

  it('only requests the data asset from the matching release and checks its size and hash', async () => {
    const {pack,archive,index,source}=await fixture();
    expect(()=>studyUrl('../bad')).toThrow();
    const mock = vi.mocked(requestUrl);
    const response = {status:200, arrayBuffer:await source(),headers:{},json:{},text:''};
    mock.mockResolvedValueOnce(response);
    vi.stubGlobal('window',globalThis);
    const load=()=>downloadStudyPack('0.1.20',index.bytes,new AbortController().signal);
    await pack.install(load,new AbortController().signal,vi.fn());
    expect(mock).toHaveBeenCalledWith({url:'https://github.com/dernestbank/versedock-obsidian/releases/download/0.1.20/SwordDock-study.zip',throw:false});
    for (const bad of [{status:404},{arrayBuffer:new ArrayBuffer(1)}]) {
      mock.mockResolvedValueOnce({...response,...bad});
      await expect(load()).rejects.toThrow();
    }
    archive[2] ^= 1;
    mock.mockResolvedValueOnce({...response,arrayBuffer:await source()});
    await expect(pack.install(load,new AbortController().signal,vi.fn())).rejects.toThrow(/verification/);
    expect(await pack.read('mhc/JHN.json')).toBe('λόγος · קוּם');
  });
});
