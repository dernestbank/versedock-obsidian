import { Modal, Notice, type App } from 'obsidian';
import type { StudyPack } from '../core/study-pack';
import { downloadStudyPack } from '../obsidian/study-store';
import { textButton } from './components';

export class StudyPackModal extends Modal {
  private readonly life = new AbortController();
  constructor(app: App, private readonly pack: StudyPack, private readonly version: string,
    private readonly refresh: () => Promise<void>) { super(app); }

  onOpen(): void {
    this.setTitle('Set up offline study');
    const root = this.contentEl;
    root.addClass('versedock', 'vd-study-setup');
    const signal = this.life.signal;
    const size = (this.pack.index.bytes / 1_000_000).toFixed(1) + ' MB';
    root.createEl('p', { text: 'Save these resources in this vault to use them without an internet connection.' });
    const list = root.createEl('ul');
    for (const title of ['Berean interlinear', 'Matthew Henry’s Commentary', 'OpenBible cross-references'])
      list.createEl('li', { text: title });
    root.createEl('p', { cls: 'vd-subtle', text: 'Download ' + size + ' from SwordDock’s GitHub release or choose SwordDock-study.zip from this release. Both options verify the files before use.' });
    const actions = root.createDiv({ cls: 'vd-action-row' });
    const download = textButton(actions, 'Download study pack', () => {
      void install(() => downloadStudyPack(this.version, this.pack.index.bytes, signal), 'Downloading study pack…');
    }, 'mod-cta');
    const input = root.createEl('input', { attr: { type: 'file', accept: '.zip', 'aria-label': 'Offline study ZIP' } });
    input.hidden = true;
    const choose = textButton(actions, 'Choose ZIP', () => input.click());
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      input.value = '';
      if (!file) return;
      if (file.size !== this.pack.index.bytes) {
        status.setText('Choose the matching SwordDock-study.zip file. The complete plugin ZIP is for manual installation.');
        return;
      }
      void install(() => file.arrayBuffer(), 'Reading local study pack…');
    });
    textButton(actions, 'Cancel', () => this.close());
    const status = root.createEl('p', { cls: 'vd-subtle', attr: { role: 'status', 'aria-live': 'polite' } });
    const install = async (source: () => Promise<ArrayBuffer>, message: string) => {
      download.disabled = choose.disabled = true;
      status.setText(message);
      try {
        await this.pack.install(source, signal, text => status.setText(text));
        if (signal.aborted) return;
        await this.refresh();
        if (signal.aborted) return;
        new Notice('All three study resources are ready offline.');
        this.close();
      } catch (error) {
        if (signal.aborted) return;
        status.setText((error instanceof Error ? error.message : 'Could not install the study pack.') + ' Retry or choose a local ZIP.');
        download.disabled = choose.disabled = false;
      }
    };
  }

  onClose(): void {
    this.life.abort();
    this.contentEl.empty();
  }
}
