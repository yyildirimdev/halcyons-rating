export type EtkinlikTuru = 'ANTRENMAN' | 'TOPLANTI' | 'MAC' | 'ETKINLIK';

export const TURLER: { key: EtkinlikTuru; label: string; renk: string }[] = [
  { key: 'ANTRENMAN', label: 'Antrenman', renk: '#F97316' },
  { key: 'TOPLANTI', label: 'Toplantı', renk: '#3B82F6' },
  { key: 'MAC', label: 'Maç', renk: '#EF4444' },
  { key: 'ETKINLIK', label: 'Etkinlik', renk: '#8B5CF6' },
];

export function turBul(key: string) {
  return TURLER.find((t) => t.key === key) ?? TURLER[0];
}
