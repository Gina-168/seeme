export function getMonthDays(date: Date): Date[] {
  const year = date.getFullYear();
  const month = date.getMonth();
  
  // Get first day of month and last day of month
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  
  // Get days to show from previous month
  const startDay = firstDay.getDay(); // 0-6 (Sun-Sat)
  const prevMonthDays = startDay > 0 ? startDay : 0;
  
  // Get days to show from next month (complete the grid)
  const totalDays = lastDay.getDate();
  const endDay = lastDay.getDay();
  const nextMonthDays = endDay < 6 ? 6 - endDay : 0;
  
  const yearForPrev = month === 0 ? year - 1 : year;
  const monthForPrev = month === 0 ? 11 : month - 1;
  const prevMonthLastDay = new Date(year, month, 0).getDate();
  
  const days: Date[] = [];
  
  // Previous month days
  for (let i = prevMonthDays; i > 0; i--) {
    days.push(new Date(yearForPrev, monthForPrev, prevMonthLastDay - i + 1));
  }
  
  // Current month days
  for (let i = 1; i <= totalDays; i++) {
    days.push(new Date(year, month, i));
  }
  
  // Next month days
  for (let i = 1; i <= nextMonthDays; i++) {
    days.push(new Date(year, month + 1, i));
  }
  
  return days;
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isSameDay(date1: Date, date2: Date): boolean {
  return formatDateKey(date1) === formatDateKey(date2);
}

export function parseTimeString(time: string): { hours: number, minutes: number } | null {
  const match = time.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hours = parseInt(match[1]!);
  const minutes = parseInt(match[2]!);

  if (hours >= 24 || minutes >= 60) return null;

  return { hours, minutes };
}

export function isTimePast(timeStr: string, date: Date = new Date()): boolean {
  const time = parseTimeString(timeStr);
  if (!time) return false;

  return (
    date.getHours() > time.hours ||
    (date.getHours() === time.hours && date.getMinutes() >= time.minutes)
  );
}
    
export function getCurrentStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  
  const sortedDates = [...dates].sort();
  let streak = 1;
  
  for (let i = sortedDates.length - 1; i > 0; i--) {
    const currentDateStr = sortedDates[i];
    const prevDateStr = sortedDates[i - 1];
    
    const current = new Date(currentDateStr!);
    const previous = new Date(prevDateStr!);

    const diffInDays = Math.floor(
      (current.getTime() - previous.getTime()) / (1000 * 60 * 60 * 24)
    );
    
    if (diffInDays === 1) {
      streak++;
    } else if (diffInDays > 1) {
      break;
    }
  }
  
  return streak;
}

export function getWeekDays(date: Date): Date[] {
  const result = [];
  const dayOfWeek = date.getDay();
  const startDate = new Date(date);
  startDate.setDate(date.getDate() - dayOfWeek);

  for (let i = 0; i < 7; i++) {
    const newDate = new Date(startDate);
    newDate.setDate(startDate.getDate() + i);
    result.push(newDate);
  }

  return result;
}