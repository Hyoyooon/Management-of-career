const KO_DAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function addDays(dateKey: string, delta: number): string {
  const d = parseDateKey(dateKey);
  d.setDate(d.getDate() + delta);
  return toDateKey(d);
}

export function addMonths(year: number, monthIndex: number, delta: number): { year: number; month: number } {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/**
 * 월별 달력용 42칸(6주) 날짜 배열 반환 (일요일 시작)
 */
export function getMonthGridDays(year: number, monthIndex: number): { dateKey: string; isCurrentMonth: boolean }[] {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = firstDay.getDay(); // 0 (Sun) .. 6 (Sat)
  const startDate = new Date(year, monthIndex, 1 - startOffset);

  const cells: { dateKey: string; isCurrentMonth: boolean }[] = [];
  for (let i = 0; i < 42; i++) {
    const current = new Date(startDate);
    current.setDate(startDate.getDate() + i);
    cells.push({
      dateKey: toDateKey(current),
      isCurrentMonth: current.getMonth() === monthIndex,
    });
  }
  return cells;
}

/**
 * 주별 달력용 월요일~일요일 7일 배열 반환
 */
export function getWeekDaysMondayStart(anchorDateKey: string): string[] {
  const d = parseDateKey(anchorDateKey);
  const day = d.getDay(); // 0 (Sun) .. 6 (Sat)
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);

  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    return toDateKey(cur);
  });
}

export function formatKoreanDate(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const dow = KO_DAYS[d.getDay()];
  return `${y}년 ${m}월 ${day}일 (${dow})`;
}

export function getDayOfWeekLabel(dateKey: string): string {
  return KO_DAYS[parseDateKey(dateKey).getDay()];
}

export function isWeekend(dateKey: string): boolean {
  const day = parseDateKey(dateKey).getDay();
  return day === 0 || day === 6;
}

/**
 * 다음 평일(주말 건너뛰기) 반환: 금->월(+3), 토->월(+2), 그 외(+1)
 */
export function getNextWorkday(dateKey: string): string {
  const d = parseDateKey(dateKey);
  const day = d.getDay();
  const delta = day === 5 ? 3 : day === 6 ? 2 : 1;
  return addDays(dateKey, delta);
}
