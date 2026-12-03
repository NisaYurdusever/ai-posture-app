/**
 * Tarih yardımcıları.
 *
 * NEDEN VAR: Projede gün karşılaştırmaları için yaygın olarak
 * `new Date().toISOString().split('T')[0]` kullanılıyordu. toISOString()
 * UTC döndürür; Türkiye (UTC+3) için bu, "günün" gece 00:00'da değil
 * sabah 03:00'te değişmesi demek. Döngü günü, su sayacı, streak ve
 * ProgressChart bu yüzden gece yarısı ile 03:00 arasında yanlış güne
 * yazılıyordu. Bu helper cihazın YEREL saatine göre YYYY-MM-DD verir.
 *
 * Gün karşılaştırması gereken her yerde toISOString() yerine bunu kullan.
 */
export function getLocalDateString(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
