import * as SQLite from 'expo-sqlite';
import { SCHEMA } from './schema';
import { migrateV2, migrateV3, migrateV4 } from './migrations';
import { seedDemoRatings, seedIfEmpty } from './seed';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

// Uygulama açılışında bir kez çağrılır: DB'yi açar, tabloları kurar, seed'i yükler.
export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync('halcyons.db');
      await db.execAsync(SCHEMA);
      await seedIfEmpty(db);
      await seedDemoRatings(db);
      await migrateV2(db);
      await migrateV3(db);
      await migrateV4(db);
      return db;
    })();
  }
  return dbPromise;
}
