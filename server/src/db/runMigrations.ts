import { db } from '../config/database';
import { up as m005 } from './migrations/005_migrations_table';
import { up as m001 } from './migrations/001_init';
import { up as m002 } from './migrations/002_conversations';
import { up as m003 } from './migrations/003_messages';
import { up as m004 } from './migrations/004_groups';

const migrations = [
  { name: '005_migrations_table', up: m005 },
  { name: '001_init', up: m001 },
  { name: '002_conversations', up: m002 },
  { name: '003_messages', up: m003 },
  { name: '004_groups', up: m004 },
];

export function runMigrations() {
  // Create migrations table first
  m005();

  const applied = db
    .prepare('SELECT name FROM _migrations')
    .all() as { name: string }[];
  const appliedNames = new Set(applied.map((r) => r.name));

  for (const migration of migrations) {
    if (!appliedNames.has(migration.name)) {
      console.log(`Applying migration: ${migration.name}`);
      migration.up();
      db.prepare('INSERT INTO _migrations (name, applied_at) VALUES (?, ?)').run(
        migration.name,
        Date.now()
      );
    }
  }
  console.log('All migrations applied.');
}

if (require.main === module) {
  runMigrations();
}
