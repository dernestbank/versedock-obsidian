import { beforeAll, describe, expect, it } from 'vitest';
import initSqlJs, { type SqlJsStatic } from 'sql.js';
import { prepareLocalModule } from '../src/core/local-module-import';
import { commentarySectionsForPassage } from '../src/core/installed-study';
import { parseReference } from '../src/core/references';
import { ResourceEntryIndex } from '../src/core/resource-links';

let sql: SqlJsStatic;
beforeAll(async () => { sql = await initSqlJs(); });

const first = '<p>First source entry.</p>';
const second = '<p>Second source entry.</p>';
const coordinate = '66.1.9-20';

// Bridgeway has two distinct Commentary records for Revelation 1:9–20.
// These synthetic texts exercise its schema without distributing the module.
async function prepareCommentary(texts: string[]) {
  const db = new sql.Database();
  try {
    db.run("CREATE TABLE Details(Title TEXT); INSERT INTO Details VALUES('Commentary fixture')");
    db.run('CREATE TABLE Commentary(id INTEGER PRIMARY KEY, Book INT, Chapter INT, FromVerse INT, ToVerse INT, Data TEXT)');
    db.run("INSERT INTO Commentary VALUES(1000,66,1,8,8,'Earlier source entry')");
    texts.forEach((text, index) => {
      db.run('INSERT INTO Commentary VALUES(?,66,1,9,20,?)', [1253 + index, text]);
    });
    const { module } = await prepareLocalModule(sql, { name: 'fixture.cmt.mybible', bytes: db.export() }, 'commentary');
    return module;
  } finally {
    db.close();
  }
}

describe('MySword commentary with multiple entries at one source coordinate', () => {
  it('keeps both source texts addressable and shows both for passage and source links', async () => {
    const module = await prepareCommentary([first, second]);
    expect(module.entries.map(e => [e.key, e.source])).toEqual([
      ['66.1.8-8', 'Earlier source entry'], [coordinate, first], [coordinate + '#2', second]
    ]);
    const passage = commentarySectionsForPassage(module.entries, parseReference('Revelation 1:12')).passage;
    expect(passage.map(e => e.source)).toEqual([first, second]);
    expect(passage.map(e => e.reference)).toEqual(Array(2).fill({ book: 66, chapter: 1, verse: 9, endVerse: 20 }));
    const linked = new ResourceEntryIndex(module).resolve({
      kind: 'commentary', range: { start: {book:66, chapter:1, verse:9}, end: {book:66, chapter:1, verse:20} }
    });
    expect(linked.entries).toEqual(passage);
  });

  it('keeps the same keys for the same content across physical row order, including identical records', async () => {
    const expected = [[coordinate, first], [coordinate + '#2', first], [coordinate + '#3', second]];
    for (const texts of [[second, first, first], [first, first, second]]) {
      const module = await prepareCommentary(texts);
      expect(module.entries.slice(1).map(e => [e.key, e.source])).toEqual(expected);
    }
  });

  it('still rejects conflicting Bible texts at a single verse', async () => {
    const db = new sql.Database();
    try {
      db.run("CREATE TABLE Details(Title TEXT); INSERT INTO Details VALUES('Bible fixture')");
      db.run("CREATE TABLE Bible(Book INT, Chapter INT, Verse INT, Scripture TEXT); INSERT INTO Bible VALUES(66,1,9,'One'),(66,1,9,'Two')");
      await expect(prepareLocalModule(sql, {name:'fixture.bbl.mybible', bytes:db.export()}, 'bible'))
        .rejects.toThrow(/duplicate|ambiguous/i);
    } finally {
      db.close();
    }
  });
});
