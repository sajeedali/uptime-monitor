// A small stand-in for D1 built on Node's own SQLite, so the tests run the real SQL.
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const schema = readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8');

export function createDb() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(schema);

  function statement(sql, values = []) {
    return {
      bind: (...args) => statement(sql, args),
      run: async () => sqlite.prepare(sql).run(...values),
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
    };
  }

  return {
    prepare: (sql) => statement(sql),
    batch: async (statements) => {
      for (const s of statements) await s.run();
    },
  };
}
