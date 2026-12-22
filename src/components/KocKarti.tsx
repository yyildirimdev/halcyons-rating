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
  ort: number;
  oy: number; // kaç oyuncu değerlendirdi
}

// Bu hafta oyuncuların verdiği puanlara göre birimin koç sıralaması ("haftanın koçları").
export default function KocKarti({ birim, baslik }: Props) {
  const [liste, setListe] = useState<Sira[]>([]);

  useFocusEffect(
    useCallback(() => {
      let aktif = true;
      (async () => {
        const db = await getDb();
        const satirlar = await db.getAllAsync<Sira>(
          `SELECT u.id, u.full_name, AVG(s.score) AS ort, COUNT(DISTINCT cr.id) AS oy
           FROM coach_reviews cr
           JOIN coach_review_scores s ON s.review_id = cr.id
           JOIN users u ON u.id = cr.coach_id
           WHERE cr.week_start = ? AND u.unit = ?
           GROUP BY u.id
           ORDER BY ort DESC`,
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
        <Text style={styles.bos}>Bu hafta henüz değerlendirme yok.</Text>
      ) : (
        liste.map((k, i) => (
          <View key={k.id} style={[styles.satir, i === 0 && styles.ilkSatir]}>
            <Text style={[styles.sira, i === 0 && styles.birinci]}>{i + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.isim}>{k.full_name}</Text>
              <Text style={styles.alt}>{k.oy} oyuncu değerlendirdi</Text>
            </View>
            <Text style={styles.puan}>{k.ort.toFixed(1)}</Text>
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
  alt: { color: colors.muted, fontSize: 12 },
  puan: { color: colors.primary, fontSize: 18, fontWeight: '800' },
});
