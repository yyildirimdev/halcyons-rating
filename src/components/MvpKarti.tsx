import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getDb } from '../db/database';
import { colors, spacing } from '../theme';
import { getWeekStart } from '../utils/week';

interface Props {
  birim: 'OFF' | 'DEF';
  baslik: string;
}

interface Sira {
  id: number;
  full_name: string;
  position: string;
  ort: number;
}

// Bu haftanın en yüksek puan ortalamasına sahip 3 oyuncusunu gösterir.
export default function MvpKarti({ birim, baslik }: Props) {
  const [liste, setListe] = useState<Sira[]>([]);

  // Ekrana her dönüldüğünde sıralamayı tazele (yeni puan girilmiş olabilir).
  useFocusEffect(
    useCallback(() => {
      let aktif = true;
      (async () => {
        const db = await getDb();
        const satirlar = await db.getAllAsync<Sira>(
          `SELECT p.id, p.full_name, p.position, AVG(rs.score) AS ort
           FROM players p
           JOIN ratings r ON r.player_id = p.id
           JOIN rating_scores rs ON rs.rating_id = r.id
           WHERE r.week_start = ? AND p.unit = ?
           GROUP BY p.id
           ORDER BY ort DESC
           LIMIT 3`,
          [getWeekStart(), birim],
        );
        if (aktif) setListe(satirlar);
      })();
      return () => {
        aktif = false;
      };
    }, [birim]),
  );

  return (
    <View style={[styles.kart, { borderLeftColor: birim === 'OFF' ? colors.off : colors.def }]}>
      <Text style={styles.baslik}>{baslik}</Text>
      {liste.length === 0 ? (
        <Text style={styles.bos}>Bu hafta henüz puan girilmedi.</Text>
      ) : (
        liste.map((o, i) => (
          <View key={o.id} style={[styles.satir, i === 0 && styles.ilkSatir]}>
            <Text style={[styles.sira, i === 0 && styles.birinci]}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.isim}>{o.full_name}</Text>
              <Text style={styles.pozisyon}>{o.position}</Text>
            </View>
            <Text style={styles.puan}>{o.ort.toFixed(1)}</Text>
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  kart: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
    borderLeftWidth: 4,
  },
  baslik: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: spacing.sm },
  bos: { color: colors.muted },
  satir: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  sira: { color: colors.muted, fontSize: 18, fontWeight: '800', width: 24, textAlign: 'center' },
  ilkSatir: { backgroundColor: 'rgba(242,138,46,0.12)', borderRadius: 10 },
  birinci: { color: colors.primary },
  isim: { color: colors.text, fontSize: 15, fontWeight: '600' },
  pozisyon: { color: colors.muted, fontSize: 12 },
  puan: { color: colors.primary, fontSize: 18, fontWeight: '800' },
});
