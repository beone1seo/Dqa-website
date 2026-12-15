
/** "3 خدمات فرعية" with the Arabic number agreement. */
export function subServicesCount(count) {
  if (count === 1) return 'خدمة فرعية واحدة';
  if (count === 2) return 'خدمتان فرعيتان';
  if (count >= 3 && count <= 10) return `${count} خدمات فرعية`;
  return `${count} خدمة فرعية`;
}
