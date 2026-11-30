// Native acceptance checks for the Reader. The caller supplies a disposable vault.
import assert from 'node:assert/strict';
import path from 'node:path';

const phrase = 'God so loved the world';
const note = 'Love comes before the gift.';
const customColor = '#387c71';
const markButton = 'Mark selected text or verses';

async function phrasePoints(verse, phrase) {
  await verse.scrollIntoViewIfNeeded();
  return verse.evaluate((el, phrase) => {
    const node = el.firstChild;
    const index = node.textContent.indexOf(phrase);
    if (index < 0) throw Error('Expected WEB verse text.');
    const range = el.ownerDocument.createRange();
    const point = offset => {
      range.setStart(node, offset); range.collapse(true);
      const rect = range.getBoundingClientRect();
      return {x: rect.x, y: rect.y + rect.height / 2};
    };
    return [point(index), point(index + phrase.length)];
  }, phrase);
}

export async function createReaderAnnotations(page, scratch) {
  const reader = page.locator('.vd-reader:visible');
  const verse = reader.locator('[data-reference="John.3.16"]');
  const points = await phrasePoints(verse, phrase);
  await page.mouse.move(points[0].x, points[0].y);
  await page.mouse.down();
  await page.mouse.move(points[1].x, points[1].y, {steps:12});
  await page.mouse.up();
  assert.equal(await page.evaluate(() => document.getSelection().toString()), phrase);
  const mark = reader.getByRole('button', {name:markButton});
  // A selection handle or keyboard can move focus to the tools and dismiss the
  // native range before the Mark button ever receives pointerdown.
  await mark.focus();
  await mark.evaluate(async button => {
    const doc = button.ownerDocument;
    const selection = doc.getSelection();
    if (selection.rangeCount > 0) {
      const changed = new Promise(resolve => doc.addEventListener('selectionchange', resolve, {once:true}));
      selection.removeAllRanges();
      await changed;
    }
  });
  assert.equal(await page.evaluate(() => document.getSelection().toString()), '');
  await mark.click();
  const editor = page.locator('.vd-annotation-editor:visible');
  assert.equal(await editor.locator('blockquote').innerText(), phrase);
  await editor.getByLabel('Color', {exact:true}).selectOption('blue');
  await editor.getByLabel('Annotation (optional)').fill(note);
  await editor.screenshot({path:path.join(scratch,'annotation-editor.png')});
  await editor.getByRole('button',{name:'Save mark'}).click();
  const saved = verse.locator('mark.vd-mark-blue');
  await saved.waitFor();
  assert.equal(await saved.innerText(), phrase);
  await saved.click();
  await editor.getByLabel('Mark style', {exact:true}).selectOption('underline');
  await editor.getByRole('button',{name:'Save mark'}).click();
  const underline = verse.locator('.vd-mark-underline');
  await underline.click();
  assert.equal(await editor.getByLabel('Color', {exact:true}).inputValue(), 'blue');
  await editor.getByLabel('Mark style', {exact:true}).selectOption('wavy');
  await editor.getByLabel('Color', {exact:true}).selectOption('custom');
  // Commit a color choice without opening a platform-specific color picker.
  await editor.getByLabel('Custom color', {exact:true}).evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input', {bubbles:true}));
    input.dispatchEvent(new Event('change', {bubbles:true}));
  }, customColor);
  const opacity = editor.getByRole('slider', {name:'Opacity', exact:true});
  await opacity.press('Home');
  for (let i = 0; i < 6; i++) await opacity.press('PageUp');
  assert.equal(await opacity.inputValue(), '60');
  await editor.screenshot({path:path.join(scratch,'annotation-editor.png')});
  await editor.getByRole('button',{name:'Save mark'}).click();
  await underline.waitFor({state:'detached'});
  const wavy = verse.locator('mark').filter({hasText:phrase});
  await wavy.waitFor();
  assert.equal(await wavy.innerText(), phrase);
  assert.equal(await wavy.evaluate(mark => getComputedStyle(mark).textDecorationStyle), 'wavy');

  // A backward selection spans two rows, their verse numbers and the active row's controls.
  await reader.evaluate(el => {
    const start = el.querySelector('[data-reference="John.3.16"]').lastChild;
    const finish = el.querySelector('[data-reference="John.3.17"]').firstChild;
    el.ownerDocument.getSelection().setBaseAndExtent(finish, 7, start, start.length - 13);
  });
  await reader.getByRole('button',{name:markButton}).click();
  const quote = await editor.locator('blockquote').innerText();
  assert.match(quote,/eternal life\. For God$/);
  await editor.getByLabel('Color', {exact:true}).selectOption('rose');
  await editor.getByRole('button',{name:'Save mark'}).click();
  await reader.locator('[data-reference="John.3.17"] .vd-mark-rose').waitFor();

  await reader.locator('.vd-verse[data-verse="18"] .vd-verse-num').click();
  await reader.getByRole('button',{name:markButton}).click();
  assert.match(await editor.locator('strong').first().innerText(), /John 3:18/);
  const full = reader.locator('[data-reference="John.3.18"]');
  assert.equal(await editor.locator('blockquote').textContent(), await full.textContent());
  await editor.getByRole('button',{name:'Save mark'}).click();
  await full.locator('.vd-mark-amber').waitFor();
  await reader.screenshot({path:path.join(scratch,'marked-reader.png')});
}

export async function verifyDrawnAnnotations(page, scratch) {
  const reader = page.locator('.vd-reader:visible');
  const pencil = reader.getByRole('button', {name:'Draw mark on Scripture'});
  const editor = page.locator('.vd-annotation-editor:visible');
  const input = await page.context().newCDPSession(page);
  try {
    await reader.evaluate(el => { el.style.maxWidth = '390px'; });
    assert.ok(await reader.evaluate(el => el.clientWidth <= 390));
    for (const [type, number, chosen] of [['pen',19,'the light'],['touch',20,'the light']]) {
      const verse = reader.locator(`[data-reference="John.3.${number}"]`);
      await pencil.click();
      assert.equal(await pencil.getAttribute('aria-pressed'), 'true');
      const [start, end] = await phrasePoints(verse, chosen);
      if (type === 'pen') {
        await input.send('Input.dispatchMouseEvent', {type:'mousePressed', pointerType:'pen', button:'left', buttons:1, ...start});
        await input.send('Input.dispatchMouseEvent', {type:'mouseMoved', pointerType:'pen', buttons:1, ...end});
        await input.send('Input.dispatchMouseEvent', {type:'mouseReleased', pointerType:'pen', button:'left', ...end});
      } else {
        await input.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[start]});
        await input.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[end]});
        await input.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
      }
      assert.equal(await editor.locator('blockquote').innerText(), chosen);
      assert.equal(await pencil.getAttribute('aria-pressed'), 'false');
      await editor.getByLabel('Mark style', {exact:true}).selectOption(type === 'pen' ? 'wavy' : 'underline');
      if (type === 'pen') await editor.screenshot({path:path.join(scratch,'pen-annotation-editor.png')});
      await editor.getByRole('button',{name:'Save mark'}).click();
      assert.equal(await verse.locator('mark').innerText(), chosen);
    }
  } finally {
    await reader.evaluate(el => { el.style.removeProperty('max-width'); });
    await input.detach();
  }
  await page.evaluate(() => app.commands.executeCommandById('versedock:focus-toggle'));
  await page.locator('.vd-reader[data-mode="focus"]:visible').waitFor();
  await pencil.focus();
  await page.keyboard.press('Enter');
  assert.equal(await pencil.getAttribute('aria-pressed'), 'true');
  await pencil.press('Escape');
  assert.equal(await pencil.getAttribute('aria-pressed'), 'false');
  assert.equal(await reader.getAttribute('data-mode'), 'focus');
  await pencil.press('Escape');
  await page.locator('.vd-reader:not([data-mode="focus"]):visible').waitFor();
}

export async function verifyRestartedAnnotations(page) {
  const reader = page.locator('.vd-reader:visible');
  await reader.locator('[data-reference="John.3.18"] .vd-mark-amber').waitFor();
  assert.equal(await reader.locator('[data-reference="John.3.19"] .vd-mark-wavy').innerText(), 'the light');
  assert.equal(await reader.locator('[data-reference="John.3.20"] .vd-mark-underline').innerText(), 'the light');
  const edited = reader.locator('[data-reference="John.3.16"] mark').filter({hasText:phrase});
  assert.equal(await edited.innerText(), phrase);
  assert.equal(await edited.getAttribute('title'), note);
  assert.equal(await edited.evaluate(mark => getComputedStyle(mark).textDecorationStyle), 'wavy');
  await page.evaluate(() => app.commands.executeCommandById('versedock:open-navigation'));
  await page.getByRole('button',{name:'Highlights',exact:true}).click();
  const entry = page.locator('.vd-annotation-entry').filter({hasText:note});
  await entry.getByRole('button',{name:'Edit annotation'}).click();
  const editor = page.locator('.vd-annotation-editor:visible');
  assert.equal(await editor.locator('blockquote').innerText(), phrase);
  assert.equal(await editor.getByLabel('Annotation (optional)').inputValue(), note);
  assert.equal(await editor.getByLabel('Color', {exact:true}).inputValue(), 'custom');
  assert.equal(await editor.getByLabel('Custom color', {exact:true}).inputValue(), customColor);
  assert.equal(await editor.getByLabel('Mark style', {exact:true}).inputValue(), 'wavy');
  assert.equal(await editor.getByRole('slider', {name:'Opacity', exact:true}).inputValue(), '60');
  await editor.getByRole('button',{name:'Remove mark'}).click();
  await entry.waitFor({state:'detached'});
  await page.evaluate(() => app.commands.executeCommandById('versedock:open-reader'));
  await edited.waitFor({state:'detached'});
  await reader.locator('[data-reference="John.3.16"] .vd-mark-rose').waitFor();
}
