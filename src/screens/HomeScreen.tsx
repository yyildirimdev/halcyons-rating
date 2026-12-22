import React, { useCallback, useState } from 'react';
import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../auth/AuthContext';
import HavaDurumu from '../components/HavaDurumu';
import KocKarti from '../components/KocKarti';
import MvpKarti from '../components/MvpKarti';
import { getDb } from '../db/database';
import { colors, logo, spacing, takimFoto } from '../theme';
import { bugunStr, uzunTarih } from '../utils/date';
import { turBul } from '../utils/etkinlik';

const UNIT_LABEL = { OFF: 'Ofans', DEF: 'Defans' } as const;

interface Etkinlik {
  title: string;
  type: string;
  start_at: string;
  location: string | null;
}

interface Duyuru {
  title: string;
  body: string;
}

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [etkinlik, setEtkinlik] = useState<Etkinlik | null>(null);
  const [duyuru, setDuyuru] = useState<Duyuru | null>(null);

  // Yaklaşan ilk etkinlik ve en son duyuru
  useFocusEffect(
    useCallback(() => {
      (async () => {
        const db = await getDb();
        const e = await db.getFirstAsync<Etkinlik>(
          'SELECT title, type, start_at, location FROM events WHERE start_at >= ? ORDER BY start_at ASC LIMIT 1',
          [bugunStr() + ' 00:00'],
        );
        setEtkinlik(e ?? null);
        const d = await db.getFirstAsync<Duyuru>('SELECT title, body FROM announcements ORDER BY id DESC LIMIT 1');
        setDuyuru(d ?? null);
      })();
    }, []),
  );

  if (!user) return null;

  const roleText =
    user.role === 'coach'
      ? `Koç${user.unit ? ' · ' + UNIT_LABEL[user.unit] : ''}`
      : `Oyuncu${user.unit ? ' · ' + UNIT_LABEL[user.unit] : ''}`;

  return (
    <ScrollView style={styles.container}>
      {/* Üst bant: takım fotoğrafı + koyu katman + logo */}
      <ImageBackground source={takimFoto} style={styles.hero} imageStyle={{ opacity: 0.9 }} resizeMode="cover">
        <View style={styles.heroKatman} />
        <View style={styles.heroUst}>
          <Image source={logo} style={styles.heroLogo} resizeMode="contain" />
          <Pressable onPress={logout} hitSlop={10}>
            <Text style={styles.logoutText}>Çıkış</Text>
          </Pressable>
        </View>
        <View>
          <Text style={styles.hello}>Hoş geldin,</Text>
          <Text style={styles.name}>{user.fullName}</Text>
          <View style={styles.rolRozet}>
            <Text style={styles.rolYazi}>{roleText}</Text>
          </View>
        </View>
      </ImageBackground>

      <View style={styles.body}>
        {duyuru && (
          <View style={[styles.card, styles.duyuru]}>
            <Text style={styles.cardTitle}>📢 {duyuru.title}</Text>
            <Text style={styles.govde}>{duyuru.body}</Text>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Yaklaşan etkinlik</Text>
          {etkinlik ? (
            <>
              <Text style={styles.etkinlikBaslik}>
                {etkinlik.title}
                {etkinlik.title.toLowerCase() === turBul(etkinlik.type).label.toLowerCase() ? '' : ' · ' + turBul(etkinlik.type).label}
              </Text>
              <Text style={styles.muted}>
                {uzunTarih(etkinlik.start_at.split(' ')[0])} · {etkinlik.start_at.split(' ')[1]}
                {etkinlik.location ? ` · ${etkinlik.location}` : ''}
              </Text>
              <HavaDurumu tarih={etkinlik.start_at.split(' ')[0]} />
            </>
          ) : (
            <Text style={styles.muted}>Planlı etkinlik yok.</Text>
          )}
        </View>

        <MvpKarti birim="OFF" baslik="Haftanın Ofans MVP'leri" />
        <MvpKarti birim="DEF" baslik="Haftanın Defans MVP'leri" />
        <KocKarti birim="OFF" baslik="Haftanın Ofans Koçları" />
        <KocKarti birim="DEF" baslik="Haftanın Defans Koçları" />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  hero: { height: 250, justifyContent: 'space-between', padding: spacing.lg, paddingTop: spacing.lg * 2 },
  heroKatman: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(11,11,12,0.72)' },
  heroUst: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroLogo: { width: 64, height: 48 },
  logoutText: { color: colors.text, fontWeight: '700', fontSize: 13, opacity: 0.8 },
  hello: { color: colors.muted, fontSize: 15 },
  name: { color: colors.text, fontSize: 28, fontWeight: '900' },
  rolRozet: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accent,
    borderRadius: 6,
    paddingVertical: 3,
    paddingHorizontal: 10,
    marginTop: spacing.sm,
  },
  rolYazi: { color: '#fff', fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  body: { padding: spacing.md, paddingTop: spacing.md },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  duyuru: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  govde: { color: colors.text, fontSize: 14, lineHeight: 20 },
  etkinlikBaslik: { color: colors.text, fontSize: 15, fontWeight: '600' },
  muted: { color: colors.muted },
});
