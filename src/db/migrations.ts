import type { SQLiteDatabase } from 'expo-sqlite';
import { toScore } from './scoring';
import { tarihStr } from '../utils/date';
import { getWeekStart } from '../utils/week';

const KOC_KRITERLERI = [
  ['Açıklık ve iletişim', 'Beklentileri ve görevleri net anlatması'],
  ['Antrenman kalitesi', 'Planlı, verimli ve çeşitli antrenman'],
  ['Adil davranış', 'Oyunculara eşit ve adil yaklaşması'],
  ['Taktik bilgisi', 'Oyun planı ve düzeltmelerinin kalitesi'],
  ['Motivasyon', 'Takımı motive etmesi, güven vermesi'],
] as const;

// Versiyon 2: koç değerlendirme kriterleri, ikinci koçlar, demo etkinlik/duyuru/test verileri.
// PRAGMA user_version ile sadece bir kez çalışır.
export async function migrateV2(db: SQLiteDatabase): Promise<void> {
  const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (v && v.user_version >= 2) return;

  // Eski koç puan tablosu kullanılmıyordu; yeni kriter tablosuna bağlı haliyle yeniden kur.
  await db.execAsync(`
    DROP TABLE IF EXISTS coach_review_scores;
    CREATE TABLE coach_review_scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      review_id INTEGER NOT NULL REFERENCES coach_reviews(id) ON DELETE CASCADE,
      criterion_id INTEGER NOT NULL REFERENCES coach_criteria(id),
      score REAL NOT NULL CHECK (score BETWEEN 1 AND 10),
      UNIQUE (review_id, criterion_id)
    );
  `);

  const kriterSayisi = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM coach_criteria');
  const koc = await db.getFirstAsync<{ id: number }>("SELECT id FROM users WHERE role = 'coach' ORDER BY id LIMIT 1");

  await db.withTransactionAsync(async () => {
    if (kriterSayisi && kriterSayisi.n === 0) {
      let sira = 0;
      for (const [ad, aciklama] of KOC_KRITERLERI) {
        await db.runAsync(
          'INSERT INTO coach_criteria (name, description, sort_order) VALUES (?, ?, ?)',
          [ad, aciklama, sira++],
        );
      }
    }

    // Her birime ikinci bir koç: "haftanın koçları" sıralaması anlamlı olsun.
    await db.runAsync(
      "INSERT OR IGNORE INTO users (username, password, role, unit, full_name) VALUES ('kocoff2', '1234', 'coach', 'OFF', 'Yardımcı Koç Ofans')",
    );
    await db.runAsync(
      "INSERT OR IGNORE INTO users (username, password, role, unit, full_name) VALUES ('kocdef2', '1234', 'coach', 'DEF', 'Yardımcı Koç Defans')",
    );

    // Demo etkinlikler (bugünden itibaren)
    const etkinlikSayisi = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM events');
    if (etkinlikSayisi && etkinlikSayisi.n === 0) {
      const bugun = new Date();
      const gun = (kac: number) => tarihStr(new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() + kac));
      const demo: [string, string, string, string, string][] = [
        ['Antrenman', 'ANTRENMAN', `${gun(1)} 18:30`, 'Antrenman sahası', 'Kondisyon ve takım çalışması'],
        ['Takım toplantısı', 'TOPLANTI', `${gun(3)} 19:00`, 'Toplantı odası', 'Sezon planı konuşulacak'],
        ['Hazırlık maçı', 'MAC', `${gun(5)} 15:00`, 'Saha', 'Forma ve ekipman hazır olsun'],
      ];
      for (const [baslik, tur, zaman, yer, not] of demo) {
        await db.runAsync(
          'INSERT INTO events (title, type, start_at, location, note, created_by) VALUES (?, ?, ?, ?, ?, ?)',
          [baslik, tur, zaman, yer, not, koc?.id ?? null],
        );
      }
    }

    // Demo duyuru
    const duyuruSayisi = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM announcements');
    if (duyuruSayisi && duyuruSayisi.n === 0) {
      await db.runAsync('INSERT INTO announcements (title, body, created_by) VALUES (?, ?, ?)', [
        'Haftalık puanlama',
        'Haftalık oyuncu puanları her hafta antrenman sonrası girilecek. Takvimdeki yoklamayı antrenmandan önce doldurmayı unutmayın.',
        koc?.id ?? null,
      ]);
    }

    // Demo ölçüm sonuçları (oyuncu başına 3 test)
    const testSayisi = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM test_results');
    if (testSayisi && testSayisi.n === 0) {
      const oyuncular = await db.getAllAsync<{ id: number; weight_kg: number | null }>(
        'SELECT id, weight_kg FROM players',
      );
      const kriterler = await db.getAllAsync<{ id: number; code: string; kind: 'LIFT' | 'SPEED' | 'JUMP' | 'TIME'; target: number }>(
        "SELECT id, code, kind, target FROM criteria WHERE frequency = 'PERIODIC'",
      );
      const bugunStr = tarihStr(new Date());
      for (const o of oyuncular) {
        if (!o.weight_kg) continue;
        const degerler: Record<string, number> = {
          bench: Math.round((o.weight_kg * (0.8 + (o.id % 3) * 0.2)) / 2.5) * 2.5,
          yard40: Math.round((4.6 + (o.id % 4) * 0.2) * 100) / 100,
          dikey: 60 + (o.id % 5) * 4,
        };
        for (const k of kriterler) {
          const deger = degerler[k.code];
          if (!deger) continue;
          await db.runAsync(
            'INSERT INTO test_results (player_id, criterion_id, value, score, weight_kg_at_test, tested_at) VALUES (?, ?, ?, ?, ?, ?)',
            [o.id, k.id, deger, toScore(k.kind, deger, k.target, o.weight_kg), o.weight_kg, bugunStr],
          );
        }
      }
    }
  });

  await db.execAsync('PRAGMA user_version = 2');
}

// Sürüm 3: geçmiş etkinlikler ve yoklamaları (Geçmiş sekmesi ve katılım oranı demoda dolu görünsün).
export async function migrateV3(db: SQLiteDatabase): Promise<void> {
  const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (v && v.user_version >= 3) return;

  const koc = await db.getFirstAsync<{ id: number }>("SELECT id FROM users WHERE role = 'coach' ORDER BY id LIMIT 1");
  const oyuncular = await db.getAllAsync<{ id: number }>('SELECT id FROM players ORDER BY id');
  const bugun = new Date();
  const gun = (kac: number) => tarihStr(new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - kac));

  const gecmis: [string, string, string, string][] = [
    ['Antrenman', 'ANTRENMAN', `${gun(3)} 18:30`, 'Antrenman sahası'],
    ['Antrenman', 'ANTRENMAN', `${gun(6)} 18:30`, 'Antrenman sahası'],
  ];
  const mazeretler = ['Sınavım vardı', 'Ders çıkışı geç oldu', 'Hastaydım'];

  await db.withTransactionAsync(async () => {
    for (let e = 0; e < gecmis.length; e++) {
      const [baslik, tur, zaman, yer] = gecmis[e];
      const r = await db.runAsync(
        'INSERT INTO events (title, type, start_at, location, note, created_by) VALUES (?, ?, ?, ?, ?, ?)',
        [baslik, tur, zaman, yer, null, koc?.id ?? null],
      );
      for (const o of oyuncular) {
        // Çoğu oyuncu gelir; her etkinlikte birkaç oyuncu mazeretle gelemez.
        const gelmedi = (o.id + e) % 4 === 0;
        await db.runAsync('INSERT OR IGNORE INTO attendance (event_id, player_id, status, excuse) VALUES (?, ?, ?, ?)', [
          r.lastInsertRowId,
          o.id,
          gelmedi ? 'GELMIYOR' : 'GELIYOR',
          gelmedi ? mazeretler[(o.id + e) % mazeretler.length] : null,
        ]);
      }
    }
  });

  await db.execAsync('PRAGMA user_version = 3');
}

// Sürüm 4: demo veride boş kalan geçen haftayı doldurur (gelişim grafiği kesintisiz görünsün).
// Bu haftadan bir önceki hafta için, o haftada kaydı olmayan oyunculara birim koçu adına puan ekler.
export async function migrateV4(db: SQLiteDatabase): Promise<void> {
  const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (v && v.user_version >= 4) return;

  const bugun = new Date();
  const gecenHafta = getWeekStart(new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - 7));
  const oyuncular = await db.getAllAsync<{ id: number; unit: string }>('SELECT id, unit FROM players');
  const koclar = await db.getAllAsync<{ id: number; unit: string }>(
    "SELECT id, unit FROM users WHERE role = 'coach' ORDER BY id",
  );
  const kriterler = await db.getAllAsync<{ id: number }>(
    "SELECT id FROM criteria WHERE frequency = 'WEEKLY' ORDER BY sort_order",
  );

  await db.withTransactionAsync(async () => {
    for (const o of oyuncular) {
      const koc = koclar.find((k) => k.unit === o.unit);
      if (!koc) continue;
      await db.runAsync('INSERT OR IGNORE INTO ratings (player_id, coach_id, week_start) VALUES (?, ?, ?)', [
        o.id,
        koc.id,
        gecenHafta,
      ]);
      const satir = await db.getFirstAsync<{ id: number }>(
        'SELECT id FROM ratings WHERE player_id = ? AND coach_id = ? AND week_start = ?',
        [o.id, koc.id, gecenHafta],
      );
      for (const k of kriterler) {
        const taban = 7 + (o.id % 3) * 0.5;
        const dalga = ((o.id * 5 + k.id * 3) % 3) - 1;
        const puan = Math.max(1, Math.min(10, Math.round(taban + dalga)));
        await db.runAsync('INSERT OR IGNORE INTO rating_scores (rating_id, criterion_id, score) VALUES (?, ?, ?)', [
          satir!.id,
          k.id,
          puan,
        ]);
      }
    }
  });

  await db.execAsync('PRAGMA user_version = 4');
}
