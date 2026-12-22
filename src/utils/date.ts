// Tarih yardımcıları. Tarihler veri tabanında "YYYY-AA-GG", saat "SS:DD" olarak tutulur.
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const KISA_GUNLER = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

const iki = (n: number) => String(n).padStart(2, '0');

export function tarihStr(d: Date): string {
  return `${d.getFullYear()}-${iki(d.getMonth() + 1)}-${iki(d.getDate())}`;
}

export function bugunStr(): string {
  return tarihStr(new Date());
}

// "2026-12-21" -> "21 Aralık Pazartesi"
export function uzunTarih(t: string): string {
  const [y, m, g] = t.split('-').map(Number);
  const d = new Date(y, m - 1, g);
  return `${g} ${AYLAR[m - 1]} ${GUNLER[d.getDay()]}`;
}

// Bugünden başlayarak "adet" günlük seçenek listesi: { value: "2026-12-21", label: "Pzt 21.12" }
export function gunSecenekleri(adet: number): { value: string; label: string }[] {
  const simdi = new Date();
  const liste = [];
  for (let i = 0; i < adet; i++) {
    const d = new Date(simdi.getFullYear(), simdi.getMonth(), simdi.getDate() + i);
    liste.push({ value: tarihStr(d), label: `${KISA_GUNLER[d.getDay()]} ${iki(d.getDate())}.${iki(d.getMonth() + 1)}` });
  }
  return liste;
}

export function saatGecerliMi(saat: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(saat);
}
