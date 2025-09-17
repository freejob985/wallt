import { formatDistanceToNow, format, isToday, isThisMonth, isThisYear } from 'date-fns';
import { ar } from 'date-fns/locale';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EGP',
    minimumFractionDigits: 0
  }).format(amount);
}

export function formatDate(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'dd/MM/yyyy HH:mm', { locale: ar });
}

export function formatDateShort(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return format(dateObj, 'dd/MM/yyyy', { locale: ar });
}

export function formatTimeAgo(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return `منذ ${formatDistanceToNow(dateObj, { locale: ar })}`;
}

export function isDateToday(date: string | Date): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return isToday(dateObj);
}

export function isDateThisMonth(date: string | Date): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return isThisMonth(dateObj);
}

export function isDateThisYear(date: string | Date): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return isThisYear(dateObj);
}

export function getDateRangeFilter(startDate?: string, endDate?: string) {
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;
  
  return (date: string | Date) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (start && dateObj < start) return false;
    if (end && dateObj > end) return false;
    
    return true;
  };
}