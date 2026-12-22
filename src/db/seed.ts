import type { SQLiteDatabase } from 'expo-sqlite';
import { getWeekStart } from '../utils/week';

// 7 haftalık RATING + 7 dönemlik ölçüm kriteri. target = 10 puan sayılan değer.
const CRITERIA = [
  // --- Haftalık (koç 1-10 verir)
  ['tutum', 'Tutum ve disiplin', 'Kurallara uyum, zamanında gelme, davranış', 'RATING', 'WEEKLY', null],
  ['takim', 'Takım çalışması ve iletişim', 'Takım arkadaşlarıyla uyum, sahada konuşma, liderlik', 'RATING', 'WEEKLY', null],
  ['efor', 'Efor', 'Antrenmanda gösterdiği çaba', 'RATING', 'WEEKLY', null],
  ['zeka', 'Oyun zekâsı', 'Playbook bilgisi, görevini bilmesi, sahayı okuması', 'RATING', 'WEEKLY', null],
  ['teknik', 'Teknik', 'Pozisyonunun tekniğini doğru uygulaması', 'RATING', 'WEEKLY', null],
  ['fiziksel_oyun', 'Fiziksel oyun', 'Temas, agresiflik, sertlik', 'RATING', 'WEEKLY', null],
  ['performans', 'Haftalık performans', 'Bu hafta genel olarak nasıldı', 'RATING', 'WEEKLY', null],
  // --- Dönemlik ölçümler
  ['bench', 'Bench press', 'Kaldırılan kg / vücut kilosu', 'LIFT', 'PERIODIC', 1.2],
  ['squat', 'Squat', 'Kaldırılan kg / vücut kilosu', 'LIFT', 'PERIODIC', 1.8],
  ['deadlift', 'Deadlift', 'Kaldırılan kg / vücut kilosu', 'LIFT', 'PERIODIC', 2.2],
  ['yard40', '40 yard', 'Süre (sn); Speed Score ile kiloya göre düzeltilir', 'SPEED', 'PERIODIC', 110],
  ['dikey', 'Dikey sıçrama', 'cm', 'JUMP', 'PERIODIC', 80],
  ['yatay', 'Yatay sıçrama', 'cm', 'JUMP', 'PERIODIC', 300],
  ['shuttle', '5-10-5 shuttle', 'Süre (sn), küçük iyi', 'TIME', 'PERIODIC', 4.2],
] as const;

// Demo kullanıcıları (sunumda rol değiştirerek göstereceğiz).
const COACHES = [
  ['kocoff', '1234', 'OFF', 'Koç Ofans'],
  ['kocdef', '1234', 'DEF', 'Koç Defans'],
] as const;

// [kullanıcı adı, ad, forma, pozisyon, birim, boy, kilo]
const PLAYERS = [
  ['yunus', 'Yunus Emre Yıldırım', 94, 'DL', 'DEF', 183, 100],
  ['oyuncu2', 'Demo Oyuncu 2', 12, 'QB', 'OFF', 182, 85],
  ['oyuncu3', 'Demo Oyuncu 3', 81, 'WR', 'OFF', 178, 72],
  ['oyuncu4', 'Demo Oyuncu 4', 22, 'DB', 'DEF', 176, 78],
  ['oyuncu5', 'Demo Oyuncu 5', 54, 'LB', 'DEF', 185, 92],
  ['oyuncu6', 'Demo Oyuncu 6', 72, 'OL', 'OFF', 188, 115],
] as const;

export async function seedIfEmpty(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM criteria');
  if (row && row.n > 0) return;

  await db.withTransactionAsync(async () => {
    let order = 0;
    for (const [code, name, desc, kind, freq, target] of CRITERIA) {
      await db.runAsync(
        'INSERT INTO criteria (code,name,description,kind,frequency,target,sort_order) VALUES (?,?,?,?,?,?,?)',
        [code, name, desc, kind, freq, target, order++],
      );
    }
    for (const [username, pass, unit, name] of COACHES) {
      await db.runAsync(
        "INSERT INTO users (username,password,role,unit,full_name) VALUES (?,?, 'coach', ?, ?)",
        [username, pass, unit, name],
      );
    }
    for (const [username, name, no, pos, unit, h, w] of PLAYERS) {
      const res = await db.runAsync(
        "INSERT INTO users (username,password,role,unit,full_name) VALUES (?,?, 'player', ?, ?)",
        [username, '1234', unit, name],
      );
      await db.runAsync(
        'INSERT INTO players (user_id,full_name,jersey_no,position,unit,height_cm,weight_kg) VALUES (?,?,?,?,?,?,?)',
        [res.lastInsertRowId, name, no, pos, unit, h, w],
      );
    }
  });
}

// Gelişim grafiği dolu görünsün diye son 5 haftaya demo puanlar ekler.
// PRAGMA user_version ile sadece bir kez çalışır.
export async function seedDemoRatings(db: SQLiteDatabase): Promise<void> {
  const v = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (v && v.user_version >= 1) return;

  const oyuncular = await db.getAllAsync<{ id: number; unit: string }>('SELECT id, unit FROM players');
  const koclar = await db.getAllAsync<{ id: number; unit: string }>(
    "SELECT id, unit FROM users WHERE role = 'coach'",
  );
  const kriterler = await db.getAllAsync<{ id: number }>(
    "SELECT id FROM criteria WHERE frequency = 'WEEKLY' ORDER BY sort_order",
  );
  const bugun = new Date();

  await db.withTransactionAsync(async () => {
    for (const o of oyuncular) {
      const koc = koclar.find((k) => k.unit === o.unit);
      if (!koc) continue;
      for (let h = 5; h >= 1; h--) {
        const tarih = new Date(bugun.getFullYear(), bugun.getMonth(), bugun.getDate() - h * 7);
        const hafta = getWeekStart(tarih);
        await db.runAsync(
          'INSERT OR IGNORE INTO ratings (player_id, coach_id, week_start) VALUES (?, ?, ?)',
          [o.id, koc.id, hafta],
        );
        const satir = await db.getFirstAsync<{ id: number }>(
          'SELECT id FROM ratings WHERE player_id = ? AND coach_id = ? AND week_start = ?',
          [o.id, koc.id, hafta],
        );
        for (const k of kriterler) {
          // Oyuncuya göre bir taban puan, her hafta biraz yükselen çizgi ve küçük dalgalanma
          const taban = 5 + (o.id % 3);
          const gelisim = (5 - h) * 0.5;
          const dalga = ((o.id * 7 + k.id * 3 + h * 5) % 3) - 1;
          const puan = Math.max(1, Math.min(10, Math.round(taban + gelisim + dalga)));
          await db.runAsync(
            'INSERT OR IGNORE INTO rating_scores (rating_id, criterion_id, score) VALUES (?, ?, ?)',
            [satir!.id, k.id, puan],
          );
        }
      }
    }
  });
  await db.execAsync('PRAGMA user_version = 1');
}
