// Verilen günün haftasının Pazartesi'sini "YYYY-AA-GG" olarak döndürür.
// Haftalık puanlar bu tarihle gruplanır.
export function getWeekStart(date: Date = new Date()): string {
  const gun = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const pazartesiyeFark = (gun.getDay() + 6) % 7; // Pazartesi = 0, Pazar = 6
  gun.setDate(gun.getDate() - pazartesiyeFark);

  const yil = gun.getFullYear();
  const ay = String(gun.getMonth() + 1).padStart(2, '0');
  const gunNo = String(gun.getDate()).padStart(2, '0');
  return `${yil}-${ay}-${gunNo}`;
}
