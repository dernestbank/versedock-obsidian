import assert from 'node:assert/strict';
import initSqlJs from 'sql.js';

// Two tiny offline imports. Identical titles deliberately give no clue about lexical tags.
export async function verifyReaderStudy(page) {
  const SQL = await initSqlJs();
  const reader = page.locator('.vd-reader:visible');
  const details = reader.locator('.vd-word-details');
  const mode = name => reader.locator('[data-kjv-mode="' + name + '"]');
  async function openSample(abbreviation, text) {
    const db = new SQL.Database();
    db.run('CREATE TABLE Details(Title TEXT, Abbreviation TEXT, Author TEXT, Version TEXT, License TEXT)');
    db.run("INSERT INTO Details VALUES ('QA with Strong’s numbers',?,'SwordDock QA','1','Example fixture')", [abbreviation]);
    db.run('CREATE TABLE Bible(Book INT, Chapter INT, Verse INT, Scripture TEXT)');
    db.run("INSERT INTO Bible VALUES (43,3,16,?), (43,3,17,'Second sample.')", [text]);
    const bytes = Array.from(db.export());
    db.close();
    await page.evaluate(async bytes => {
      const plugin = app.plugins.plugins.versedock;
      const preview = await plugin.modules.previewLocalFile({name:'Fixture.bbl.mybible', bytes:new Uint8Array(bytes)});
      const info = await plugin.modules.installLocalFile(preview.ticket, 'Synthetic QA fixture');
      await plugin.setBibleEdition(info.id);
      await plugin.openReader();
    }, bytes);
    await reader.getByRole('button', {name:'Bible edition: ' + abbreviation, exact:true}).waitFor();
  }
  await openSample('Lite', 'A sample without tags.');
  assert.equal(await mode('interlinear').count(), 1, 'Installed Bibles must expose the companion');
  await mode('interlinear').click();
  await reader.locator('.vd-interlinear-word').first().waitFor();
  assert.match(await reader.locator('.vd-interlinear-source').innerText(), /Lite/);
  assert.equal(await details.count(), 0);
  await mode('reading').click();
  await details.locator('.vd-instant-details-toggle').click();
  assert.match(await details.innerText(), /Lite.*no Strong’s/i);
  await details.getByRole('button', {name:'Review tagged KJV'}).click();
  const review = page.locator('.vd-discovery-modal:visible');
  await review.getByText('KJV with Strong’s Numbers', {exact:true}).waitFor();
  await review.getByRole('button', {name:'Cancel'}).click();
  assert.equal(await reader.locator('.vd-tagged-word').count(), 0);

  await openSample('Tagged', 'Love<WG25> and rise<WH6965><WH2224>.');
  await reader.locator('.vd-strongs-toggle').click();
  const word = reader.locator('.vd-tagged-word').first();
  await word.hover();
  await details.locator('.vd-instant-word-definition').getByText(/love/i).waitFor();
  await word.press('Enter');
  await details.getByText(/Pinned/).waitFor();
  await details.getByRole('tab', {name:'Occurrences'}).click();
  await details.getByText(/G25 · 1 tagged verse in Tagged/).waitFor();
  await reader.locator('.vd-inline-strongs').getByText('H6965', {exact:true}).click();
  const modal = page.locator('.vd-word-study-modal:visible');
  await modal.locator('.vd-word-definition').getByText(/to rise/).waitFor();
  assert.equal(await modal.locator('.vd-word-definition').count(), 1);
  await modal.getByText('קוּם', {exact:true}).waitFor();
  await modal.getByText('koom', {exact:true}).waitFor();
  await modal.getByRole('button', {name:'Close'}).click();
  await details.getByText(/Pinned.*Love/).waitFor();
  await reader.locator('.vd-inline-strongs').getByText('H2224', {exact:true}).click();
  await modal.getByRole('button', {name:'Find H2224 occurrences in Tagged'}).click();
  await modal.getByRole('button', {name:'John 3:16', exact:true}).click();
  await modal.waitFor({state:'hidden', timeout:4000});
  await reader.getByRole('button', {name:'Bible edition: Tagged', exact:true}).waitFor();
  await reader.locator('.vd-verse-text').first().evaluate(el => {
    const [first, last] = el.querySelectorAll('.vd-tagged-word');
    el.ownerDocument.getSelection().setBaseAndExtent(first.firstChild, 0, last.firstChild, last.textContent.length);
  });
  await reader.getByRole('button', {name:'Mark selected text or verses'}).click();
  const editor = page.locator('.vd-annotation-editor:visible');
  assert.equal(await editor.locator('blockquote').innerText(), 'Love and rise');
  await editor.getByRole('button', {name:'Save mark'}).click();
  await reader.locator('.vd-verse-text mark').first().waitFor();
  await reader.locator('.vd-strongs-toggle').click();
  assert.equal(await reader.locator('.vd-inline-strongs').count(), 0);
  assert.equal(await reader.locator('.vd-verse-text').first().textContent(), 'Love and rise.');
  assert.equal((await reader.locator('.vd-verse-text mark').allTextContents()).join(''), 'Love and rise');
}
