
export const MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const getSundays = (numWeeks: number = 12): string[] => {
  const sundays: string[] = [];
  const curr = new Date();
  curr.setDate(curr.getDate() - curr.getDay());
  for (let i = 0; i < numWeeks; i++) {
    const d = new Date(curr);
    d.setDate(d.getDate() - (i * 7));
    sundays.push(d.toISOString().split('T')[0]);
  }
  return sundays.reverse();
};

export const getMonths = (numMonths: number = 12): string[] => {
  const months: string[] = [];
  const curr = new Date();
  curr.setDate(1);
  for (let i = 0; i < numMonths; i++) {
    const d = new Date(curr);
    d.setMonth(d.getMonth() - i);
    months.push(d.toLocaleString('default', { month: 'short', year: '2-digit' }));
  }
  return months.reverse();
};

export const getAvailableYears = (members: any[]): number[] => {
  const currentYear = new Date().getFullYear();
  const years = new Set<number>([currentYear]);
  
  members.forEach(m => {
    const enrollYear = new Date(m.createdAt).getFullYear();
    years.add(enrollYear);
    m.attendance.forEach((a: any) => {
      years.add(new Date(a.date).getFullYear());
    });
  });
  
  return Array.from(years).sort((a, b) => b - a);
};

export const getSundaysInMonth = (year: number, monthIndex: number): string[] => {
  const sundays: string[] = [];
  const date = new Date(year, monthIndex, 1);
  // Find first Sunday
  while (date.getDay() !== 0) {
    date.setDate(date.getDate() + 1);
  }
  while (date.getMonth() === monthIndex) {
    sundays.push(new Date(date).toISOString().split('T')[0]);
    date.setDate(date.getDate() + 7);
  }
  return sundays;
};

export const getMemberCategory = (attendance: { date: string, present: boolean }[], joinedAt: string): string => {
  const joinedDate = joinedAt.split('T')[0];
  const allSundays = getSundays(12);
  const reversedSundays = [...allSundays].reverse();
  
  let consecutiveMisses = 0;
  for (const sunday of reversedSundays) {
    if (sunday < joinedDate) break;
    const record = attendance.find(a => a.date === sunday);
    if (!record || !record.present) {
      consecutiveMisses++;
    } else {
      break;
    }
  }

  if (consecutiveMisses >= 3) return 'Need a visit';
  if (consecutiveMisses >= 2) return 'Need follow up';
  return 'Regular';
};

export const getAttendanceColor = (missedConsecutive: number): string => {
  if (missedConsecutive === 0) return 'bg-emerald-400';
  if (missedConsecutive === 1) return 'bg-red-200';
  if (missedConsecutive === 2) return 'bg-red-400';
  if (missedConsecutive >= 3) return 'bg-red-700';
  return 'bg-slate-200';
};
