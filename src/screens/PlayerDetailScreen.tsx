import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useAuth } from '../auth/AuthContext';
import { getDb } from '../db/database';
import type { PlayersStackParams } from '../navigation/PlayersStack';
import { colors, spacing } from '../theme';

interface Oyuncu {
  full_name: string;
  jersey_no: number | null;
  position: string;
  unit: 'OFF' | 'DEF';
  height_cm: number | null;
  weight_kg: number | null;
}

interface HaftaPuani {
  week_start: string;
  ort: number;
}

interface TestSonucu {
  name: string;
  kind: 'LIFT' | 'SPEED' | 'JUMP' | 'TIME';
  value: number;
  score: number;
  tested_at: string;
  weight_kg_at_test: number | null;
}

interface Katilim {
  toplam: number;
  geldi: number;
}

const GRAFIK_YUKSEKLIK = 140;
const BIRIM = { LIFT: 'kg', SPEED: 'sn', JUMP: 'cm', TIME: 'sn' } as const;

// "2026-12-14" -> "14.12"
function kisaTarih(t: string): string {
  const [, ay, gun] = t.split('-');
  return `${gun}.${ay}`;
}

// Puana göre renk: düşük kırmızı, orta turuncu, yüksek yeşil
function puanRengi(p: number): string {
  if (p < 5) return colors.accent;
  if (p < 7.5) return colors.primary;
  return colors.good;
}

export default function PlayerDetailScreen({
  route,
  navigation,
}: NativeStackScreenProps<PlayersStackParams, 'Detay'>) {
  const { playerId } = route.params;
  const { user } = useAuth();
  const [oyuncu, setOyuncu] = useState<Oyuncu | null>(null);
  const [haftalar, setHaftalar] = useState<HaftaPuani[]>([]);
  const [testler, setTestler] = useState<TestSonucu[]>([]);
  const [katilim, setKatilim] = useState<Katilim>({ toplam: 0, geldi: 0 });

  // Ekrana her dönüldüğünde oyuncuyu, grafiği, testleri ve katılımı tazele.
  useFocusEffect(
    useCallback(() => {
      (async () => {
        const db = await getDb();
        const o = await db.getFirstAsync<Oyuncu>(
          'SELECT full_name, jersey_no, position, unit, height_cm, weight_kg FROM players WHERE id = ?',
          [playerId],
        );
        setOyuncu(o ?? null);

        const h = await db.getAllAsync<HaftaPuani>(
          `SELECT r.week_start, AVG(rs.score) AS ort
           FROM ratings r
           JOIN rating_scores rs ON rs.rating_id = r.id
           WHERE r.player_id = ?
           GROUP BY r.week_start
           ORDER BY r.week_start DESC
           LIMIT 8`,
          [playerId],
        );
        setHaftalar(h.reverse()); // eskiden yeniye

        // Her test için en son girilen sonuç
        const t = await db.getAllAsync<TestSonucu>(
          `SELECT c.name, c.kind, tr.value, tr.score, tr.tested_at, tr.weight_kg_at_test
           FROM test_results tr
           JOIN criteria c ON c.id = tr.criterion_id
           WHERE tr.player_id = ?
             AND tr.id = (SELECT MAX(id) FROM test_results
                          WHERE player_id = tr.player_id AND criterion_id = tr.criterion_id)
           ORDER BY c.sort_order`,
          [playerId],
        );
        setTestler(t);

        // Katılım oranı: yoklamada "geliyorum" dediği etkinlik / yoklama verdiği etkinlik
        const k = await db.getFirstAsync<Katilim>(
          `SELECT COUNT(*) AS toplam, COALESCE(SUM(status = 'GELIYOR'), 0) AS geldi
           FROM attendance WHERE player_id = ?`,
          [playerId],
        );
        setKatilim(k ?? { toplam: 0, geldi: 0 });
      })();
    }, [playerId]),
  );

  if (!oyuncu) return null;

  const ilk = haftalar[0];
  const son = haftalar[haftalar.length - 1];
  const fark = haftalar.length >= 2 ? son.ort - ilk.ort : 0;
  const katilimYuzde = katilim.toplam > 0 ? Math.round((katilim.geldi / katilim.toplam) * 100) : null;
  const birimRenk = oyuncu.unit === 'OFF' ? colors.off : colors.def;

  // Koç sadece kendi biriminin (ofans/defans) oyuncularına puan ve test girebilir.
  const kocBu = user?.role === 'coach' && user.unit === oyuncu.unit;
  const baskaBirimKocu = user?.role === 'coach' && !kocBu;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.md, gap: spacing.md }}>
      {/* Profil kartı */}
      <View style={styles.kart}>
        <View style={styles.profilUst}>
          <View style={[styles.formaKutu, { borderColor: birimRenk }]}>
            <Text style={styles.formaNo}>{oyuncu.jersey_no ?? '-'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.isim}>{oyuncu.full_name}</Text>
            <View style={styles.rozetSatiri}>
              <View style={[styles.rozet, { backgroundColor: birimRenk }]}>
                <Text style={styles.rozetYazi}>{oyuncu.unit === 'OFF' ? 'Ofans' : 'Defans'}</Text>
              </View>
              <View style={styles.rozetGri}>
                <Text style={styles.rozetGriYazi}>{oyuncu.position}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.istatistikSatiri}>
          <View style={styles.istatistik}>
            <Text style={styles.istatistikDeger}>{oyuncu.height_cm ?? '-'}</Text>
            <Text style={styles.istatistikEtiket}>Boy (cm)</Text>
          </View>
          <View style={styles.istatistik}>
            <Text style={styles.istatistikDeger}>{oyuncu.weight_kg ?? '-'}</Text>
            <Text style={styles.istatistikEtiket}>Kilo (kg)</Text>
          </View>
          <View style={styles.istatistik}>
            <Text style={styles.istatistikDeger}>{katilimYuzde === null ? '-' : `%${katilimYuzde}`}</Text>
            <Text style={styles.istatistikEtiket}>
              {katilimYuzde === null ? 'Katılım' : `Katılım (${katilim.geldi}/${katilim.toplam})`}
            </Text>
          </View>
        </View>
      </View>

      {/* Gelişim grafiği */}
      <View style={styles.kart}>
        <Text style={styles.baslik}>Gelişim Grafiği</Text>
        <Text style={styles.aciklama}>Haftalık puan ortalaması (10 üzerinden), son 8 hafta</Text>

        {haftalar.length === 0 ? (
          <Text style={styles.bos}>Henüz puan girilmedi.</Text>
        ) : (
          <>
            <View style={styles.ozetSatiri}>
              <Text style={styles.buyukPuan}>{son.ort.toFixed(1)}</Text>
              <Text style={styles.buyukPuanAlt}>/10 · son hafta</Text>
              {haftalar.length >= 2 && (
                <View style={[styles.farkRozet, { backgroundColor: fark >= 0 ? colors.good : colors.accent }]}>
                  <Text style={styles.farkYazi}>
                    {fark >= 0 ? '▲ +' : '▼ '}
                    {fark.toFixed(1)}
                  </Text>
                </View>
              )}
            </View>
            {haftalar.length >= 2 && (
              <Text style={styles.aciklama}>{kisaTarih(ilk.week_start)} haftasındaki ilk puana göre değişim</Text>
            )}

            {/* Izgara + çubuklar */}
            <View style={styles.grafikKutu}>
              {[10, 5].map((v) => (
                <View key={v} style={[styles.izgara, { bottom: (v / 10) * GRAFIK_YUKSEKLIK }]}>
                  <Text style={styles.izgaraYazi}>{v}</Text>
                  <View style={styles.izgaraCizgi} />
                </View>
              ))}
              <View style={styles.cubukSatiri}>
                {haftalar.map((h, i) => {
                  const sonMu = i === haftalar.length - 1;
                  return (
                    <View key={h.week_start} style={styles.cubukKolon}>
                      <Text style={[styles.cubukDeger, sonMu && { color: colors.primary }]}>{h.ort.toFixed(1)}</Text>
                      <View
                        style={[
                          styles.cubuk,
                          {
                            height: (h.ort / 10) * GRAFIK_YUKSEKLIK,
                            backgroundColor: sonMu ? colors.primary : 'rgba(242,138,46,0.35)',
                          },
                        ]}
                      />
                    </View>
                  );
                })}
              </View>
            </View>
            <View style={styles.tarihSatiri}>
              {haftalar.map((h) => (
                <Text key={h.week_start} style={styles.tarih}>
                  {kisaTarih(h.week_start)}
                </Text>
              ))}
            </View>
          </>
        )}
      </View>

      {/* Son ölçümler */}
      <View style={styles.kart}>
        <Text style={styles.baslik}>Son Ölçümler</Text>
        <Text style={styles.aciklama}>Ölçülen değer ve puanı (10 üzerinden)</Text>
        {testler.length === 0 ? (
          <Text style={styles.bos}>Henüz test sonucu girilmedi.</Text>
        ) : (
          testler.map((t) => (
            <View key={t.name} style={styles.testKutu}>
              <View style={styles.testUst}>
                <Text style={styles.testAd}>{t.name}</Text>
                <Text style={styles.testDeger}>
                  {t.value} <Text style={styles.testBirim}>{BIRIM[t.kind]}</Text>
                </Text>
              </View>
              <View style={styles.testAlt}>
                <View style={styles.cubukZemin}>
                  <View
                    style={[
                      styles.cubukDolu,
                      { width: `${Math.min(100, t.score * 10)}%`, backgroundColor: puanRengi(t.score) },
                    ]}
                  />
                </View>
                <Text style={[styles.testPuan, { color: puanRengi(t.score) }]}>{t.score.toFixed(1)}</Text>
              </View>
              <Text style={styles.testNot}>
                {kisaTarih(t.tested_at.slice(0, 10))}
                {t.kind === 'LIFT' && t.weight_kg_at_test
                  ? ` · vücut ağırlığının ${(t.value / t.weight_kg_at_test).toFixed(2)} katı`
                  : ''}
              </Text>
            </View>
          ))
        )}
      </View>

      {baskaBirimKocu && (
        <Text style={styles.aciklama}>
          Bu oyuncu {oyuncu.unit === 'OFF' ? 'ofans' : 'defans'} biriminde, sadece o birimin koçları puan verebilir.
        </Text>
      )}

      {kocBu && (
        <>
          <Pressable
            style={styles.buton}
            onPress={() => navigation.navigate('Rating', { playerId, playerName: oyuncu.full_name })}
          >
            <Text style={styles.butonYazi}>Bu Hafta Puan Ver</Text>
          </Pressable>
          <Pressable
            style={styles.butonAlt}
            onPress={() => navigation.navigate('Test', { playerId, playerName: oyuncu.full_name })}
          >
            <Text style={styles.butonAltYazi}>Test Sonucu Gir</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  kart: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 14,
    padding: spacing.md,
    gap: spacing.sm,
  },
  baslik: { color: colors.text, fontSize: 17, fontWeight: '800' },
  aciklama: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  bos: { color: colors.muted, fontSize: 14 },

  // Profil
  profilUst: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  formaKutu: {
    width: 64,
    height: 64,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bg,
  },
  formaNo: { color: colors.text, fontSize: 26, fontWeight: '900' },
  isim: { color: colors.text, fontSize: 20, fontWeight: '800' },
  rozetSatiri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  rozet: { borderRadius: 6, paddingVertical: 3, paddingHorizontal: 10 },
  rozetYazi: { color: '#fff', fontSize: 12, fontWeight: '800' },
  rozetGri: { borderRadius: 6, paddingVertical: 3, paddingHorizontal: 10, backgroundColor: colors.border },
  rozetGriYazi: { color: colors.text, fontSize: 12, fontWeight: '700' },
  istatistikSatiri: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  istatistik: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  istatistikDeger: { color: colors.text, fontSize: 20, fontWeight: '800' },
  istatistikEtiket: { color: colors.muted, fontSize: 11, marginTop: 2 },

  // Grafik
  ozetSatiri: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, marginTop: spacing.xs },
  buyukPuan: { color: colors.primary, fontSize: 36, fontWeight: '900' },
  buyukPuanAlt: { color: colors.muted, fontSize: 13 },
  farkRozet: { borderRadius: 6, paddingVertical: 2, paddingHorizontal: 8, alignSelf: 'center', marginLeft: 'auto' },
  farkYazi: { color: '#fff', fontSize: 13, fontWeight: '800' },
  grafikKutu: { height: GRAFIK_YUKSEKLIK, marginTop: spacing.lg, justifyContent: 'flex-end' },
  izgara: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center' },
  izgaraYazi: { color: colors.muted, fontSize: 10, width: 20 },
  izgaraCizgi: { flex: 1, height: 1, backgroundColor: colors.border },
  cubukSatiri: { flexDirection: 'row', alignItems: 'flex-end', paddingLeft: 22, gap: 6 },
  cubukKolon: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  cubukDeger: { color: colors.text, fontSize: 11, fontWeight: '700', marginBottom: 2 },
  cubuk: { width: '100%', borderRadius: 5 },
  tarihSatiri: { flexDirection: 'row', paddingLeft: 22, gap: 6 },
  tarih: { flex: 1, color: colors.muted, fontSize: 10, textAlign: 'center' },

  // Ölçümler
  testKutu: { backgroundColor: colors.bg, borderRadius: 10, padding: spacing.md, gap: 6, marginTop: spacing.xs },
  testUst: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  testAd: { color: colors.text, fontSize: 15, fontWeight: '700' },
  testDeger: { color: colors.text, fontSize: 18, fontWeight: '800' },
  testBirim: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  testAlt: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  cubukZemin: { flex: 1, height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  cubukDolu: { height: 8, borderRadius: 4 },
  testPuan: { fontSize: 16, fontWeight: '900', width: 36, textAlign: 'right' },
  testNot: { color: colors.muted, fontSize: 11 },

  buton: { backgroundColor: colors.primary, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  butonYazi: { color: colors.primaryText, fontSize: 16, fontWeight: '700' },
  butonAlt: { borderColor: colors.primary, borderWidth: 1, borderRadius: 12, padding: spacing.md, alignItems: 'center' },
  butonAltYazi: { color: colors.primary, fontSize: 16, fontWeight: '700' },
});
