import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format } from "date-fns"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Safely formats a date string, handling PostgreSQL space-separated timestamps.
 * Normalizes "YYYY-MM-DD HH:MM:SS" to "YYYY-MM-DDTHH:MM:SS" for JS compatibility.
 */
export function formatDateSafe(dateStr: string | undefined | null, formatStr: string = 'MMMM dd, yyyy') {
  if (!dateStr) return 'N/A';
  try {
    const normalizedDateStr = dateStr.includes(' ') && !dateStr.includes('T')
      ? dateStr.replace(' ', 'T')
      : dateStr;

    const date = new Date(normalizedDateStr);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return format(date, formatStr);
  } catch (e) {
    console.error('Date parsing error:', e, 'for value:', dateStr);
    return 'N/A';
  }
}
