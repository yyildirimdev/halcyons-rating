# Halcyons Rating

Halcyons amerikan futbolu takımı için **oyuncu rating, takvim ve yoklama** mobil uygulaması.
MBP 221 (Mobil Uygulama Geliştirme) dersi final projesi — Yunus Emre Yıldırım, 20242425051.

## Problem ve amaç
Takımda oyuncu performansı sözlü ve dağınık takip ediliyor. Uygulama; koçların oyuncuları her hafta aynı kriterlerle
puanlamasını, ölçüm testlerini (bench, squat, 40 yard vb.) kaydetmesini, antrenman/maç takvimini ve oyuncu katılımını
tek yerden yönetmeyi sağlar. Hedef kullanıcılar: takımın koçları ve oyuncuları.

## Özellikler
- **Rol bazlı giriş:** koç (ofans/defans birimi) ve oyuncu. Veri tabanındaki `users` tablosundan doğrulanır.
- **Haftalık rating:** koç, kendi biriminin oyuncularını 7 kriterden 1–10 arası puanlar. Aynı hafta tekrar kaydedilirse güncellenir.
- **Haftanın MVP'leri:** ofans ve defans ayrı sıralanır (haftalık ortalama).
- **Gelişim grafiği:** oyuncu profilinde son 8 haftanın puan ortalaması.
- **Ölçüm testleri:** bench, squat, deadlift, 40 yard, dikey/yatay sıçrama, shuttle. Puan, oyuncunun kilosuna göre 10 üzerinden hesaplanır.
- **Takvim:** antrenman, toplantı, maç, etkinlik. Koç ekler ve siler.
- **Yoklama:** oyuncu "geliyorum / gelemiyorum" (mazeretli) der; koç listeyi görür, katılım oranı profilde hesaplanır.
- **Koç değerlendirme:** oyuncular kendi birimindeki koçları haftalık puanlar; "Haftanın Koçları" ana sayfada gösterilir.
- **Duyurular:** koç yayınlar, herkes okur.
- **Hava durumu:** etkinlik gününün İzmir tahmini (Open-Meteo).

## Teknolojiler
| | |
|---|---|
| Çatı | React Native + Expo (SDK 58), TypeScript |
| Veri tabanı | `expo-sqlite` (cihazda yerel SQLite, 12 tablo) |
| Gezinme | `@react-navigation` (native-stack, bottom-tabs) |
| Diğer | `react-native-screens`, `react-native-safe-area-context`, `expo-status-bar` |
| Harici API | [Open-Meteo](https://open-meteo.com/) (ücretsiz, API anahtarı gerektirmez) |

## Kurulum ve çalıştırma
```bash
npm install
npx expo start      # ardından Android emülatör için "a" tuşu
```
İlk açılışta veri tabanı, tablolar ve demo veriler otomatik oluşturulur. Gizli anahtar veya `.env` dosyası gerekmez.

**Demo hesaplar** (şifre hepsinde `1234`, yalnızca demo amaçlı düz metin):

| Kullanıcı | Rol |
|---|---|
| `kocoff`, `kocoff2` | Koç — ofans |
| `kocdef`, `kocdef2` | Koç — defans |
| `yunus`, `oyuncu4`, `oyuncu5` | Oyuncu — defans |
| `oyuncu2`, `oyuncu3`, `oyuncu6` | Oyuncu — ofans |

## Proje yapısı
```
App.tsx                 giriş noktası: veri tabanını kurar, sağlayıcıları ve gezintiyi bağlar
src/db/                 schema (tablolar), seed (demo veri), migrations, scoring (puan hesabı), database (bağlantı)
src/auth/               oturum yönetimi (AuthContext)
src/navigation/         alt menü ve her sekmenin iç ekran yığınları
src/screens/            ekranlar (giriş, ana sayfa, oyuncular, takvim, duyurular, koç değerlendirme...)
src/components/         tekrar kullanılan bileşenler (PuanSecici, MvpKarti, KocKarti, HavaDurumu)
src/utils/              tarih/hafta yardımcıları, etkinlik türleri, hava durumu isteği
src/theme.ts            renk ve boşluk değerleri (Halcyons logosundan)
```

## Veri tabanı
`users`, `players`, `criteria`, `ratings`, `rating_scores`, `test_results`, `events`, `attendance`,
`coach_reviews`, `coach_criteria`, `coach_review_scores`, `announcements`.
Bir koç, bir oyuncu ve bir hafta için tek rating kaydı tutulur (`UNIQUE`). Şema sürümleri `PRAGMA user_version` ile yönetilir.

## Puan hesabı
Ölçüm sonuçları 1–10 arasına çevrilir: kaldırma = `kg / vücut ağırlığı / hedef`, 40 yard = kiloya göre düzeltilmiş
Speed Score, sıçrama = `değer / hedef`, shuttle = `hedef / süre`. Hedef değerler yaklaşık antrenman standartlarıdır.

## Kullanılan dış kaynaklar
React Native, Expo ve React Navigation dokümantasyonları; Open-Meteo API dokümantasyonu; Speed Score formülü (NFL Combine literatürü).
Takım logosu ve fotoğrafı Halcyons takımına aittir.
