export function validDateKey(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  // A civil date must be checked in UTC, independently of local time-zone offsets.
  // Historical Vladivostok offsets differ from today's UTC+10; using the business
  // zone here incorrectly rejects valid birthdays (e.g. 1991-10-15).
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function parseBirthDate(value: string) {
  if (!validDateKey(value)) throw new Error("Проверьте дату рождения");
  const date = new Date(`${value}T00:00:00.000Z`);
  if (date > new Date()) throw new Error("Проверьте дату рождения");
  return date;
}
