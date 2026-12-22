import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme';

interface Props {
  ad: string;
  aciklama: string;
  secili?: number;
  onSec: (puan: number) => void;
}

const PUANLAR = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// Bir kriter için 1-10 arası puan seçtiren kart (rating ve koç değerlendirme formlarında ortak).
export default function PuanSecici({ ad, aciklama, secili, onSec }: Props) {
  return (
    <View style={styles.kart}>
      <Text style={styles.kriter}>{ad}</Text>
      <Text style={styles.aciklama}>{aciklama}</Text>
      <View style={styles.puanSatiri}>
        {PUANLAR.map((p) => (
          <Pressable key={p} onPress={() => onSec(p)} style={[styles.puan, secili === p && styles.puanSecili]}>
            <Text style={[styles.puanYazi, secili === p && styles.puanYaziSecili]}>{p}</Text>
          </Pressable>
        ))}
      </View>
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
    gap: spacing.xs,
  },
  kriter: { color: colors.text, fontSize: 16, fontWeight: '700' },
  aciklama: { color: colors.muted, fontSize: 12, marginBottom: spacing.sm },
  puanSatiri: { flexDirection: 'row', gap: 4 },
  puan: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  puanSecili: { backgroundColor: colors.primary, borderColor: colors.primary },
  puanYazi: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  puanYaziSecili: { color: colors.primaryText },
});
