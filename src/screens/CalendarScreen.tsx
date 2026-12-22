import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { getDb } from '../db/database';
import type { CalendarStackParams } from '../navigation/CalendarStack';
import { colors, spacing } from '../theme';
import { bugunStr, uzunTarih } from '../utils/date';
import { turBul } from '../utils/etkinlik';

interface Etkinlik {
  id: number;
  title: string;
  type: string;
  start_at: string; // "2026-12-21 18:30"
  location: string | null;
}

type Sekme = 'YAKLASAN' | 'GECMIS';

export default function CalendarScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<NativeStackNavigationProp<CalendarStackParams>>();
  const [sekme, setSekme] = useState<Sekme>('YAKLASAN');
  const [liste, setListe] = useState<Etkinlik[]>([]);

  // Sekme değişince ve ekrana dönülünce listeyi tazele.
  useFocusEffect(
    useCallback(() => {
      let aktif = true;
      (async () => {
        const db = await getDb();
        const bugun = bugunStr() + ' 00:00';
        const sorgu =
          sekme === 'YAKLASAN'
            ? 'SELECT id, title, type, start_at, location FROM events WHERE start_at >= ? ORDER BY start_at ASC'
            : 'SELECT id, title, type, start_at, location FROM events WHERE start_at < ? ORDER BY start_at DESC';
        const satirlar = await db.getAllAsync<Etkinlik>(sorgu, [bugun]);
        if (aktif) setListe(satirlar);
      })();
      return () => {
        aktif = false;
      };
    }, [sekme]),
  );

  return (
    <View style={styles.container}>
      <View style={styles.ust}>
        <View style={styles.sekmeler}>
          <Pressable onPress={() => setSekme('YAKLASAN')} style={[styles.chip, sekme === 'YAKLASAN' && styles.chipAktif]}>
            <Text style={[styles.chipYazi, sekme === 'YAKLASAN' && styles.chipYaziAktif]}>Yaklaşan</Text>
          </Pressable>
          <Pressable onPress={() => setSekme('GECMIS')} style={[styles.chip, sekme === 'GECMIS' && styles.chipAktif]}>
            <Text style={[styles.chipYazi, sekme === 'GECMIS' && styles.chipYaziAktif]}>Geçmiş</Text>
          </Pressable>
        </View>
        {user?.role === 'coach' && (
          <Pressable style={styles.ekle} onPress={() => navigation.navigate('Ekle')}>
            <Text style={styles.ekleYazi}>+ Etkinlik</Text>
          </Pressable>
        )}
      </View>

      <FlatList
        data={liste}
        keyExtractor={(e) => String(e.id)}
        contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.lg }}
        ListEmptyComponent={<Text style={styles.bos}>Etkinlik yok.</Text>}
        renderItem={({ item }) => {
          const [tarih, saat] = item.start_at.split(' ');
          const tur = turBul(item.type);
          return (
            <Pressable style={styles.kart} onPress={() => navigation.navigate('Etkinlik', { eventId: item.id })}>
              <View style={{ flex: 1 }}>
                <Text style={styles.tarih}>
                  {uzunTarih(tarih)} · {saat}
                </Text>
                <Text style={styles.baslik}>{item.title}</Text>
                {item.location ? <Text style={styles.yer}>{item.location}</Text> : null}
              </View>
              <View style={[styles.rozet, { backgroundColor: tur.renk }]}>
                <Text style={styles.rozetYazi}>{tur.label}</Text>
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg, padding: spacing.md, paddingTop: spacing.lg * 2 },
  ust: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sekmeler: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipAktif: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipYazi: { color: colors.muted, fontWeight: '600' },
  chipYaziAktif: { color: colors.primaryText },
  ekle: { backgroundColor: colors.primary, borderRadius: 20, paddingVertical: spacing.sm, paddingHorizontal: spacing.md },
  ekleYazi: { color: colors.primaryText, fontWeight: '700' },
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
  },
  tarih: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  baslik: { color: colors.text, fontSize: 16, fontWeight: '700', marginVertical: 2 },
  yer: { color: colors.muted, fontSize: 13 },
  rozet: { borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 },
  rozetYazi: { color: '#fff', fontSize: 12, fontWeight: '700' },
  bos: { color: colors.muted, textAlign: 'center', marginTop: spacing.lg },
});
