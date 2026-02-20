import {
  format,
  formatDistanceToNow,
  isToday,
  isYesterday,
  isSameWeek,
  parseISO,
  differenceInMinutes,
} from 'date-fns';

export function formatTime(timestamp: number): string {
  return format(new Date(timestamp), 'h:mm a');
}

export function formatDate(timestamp: number): string {
  return format(new Date(timestamp), 'MMM d, yyyy');
}

export function formatDateLabel(timestamp: number): string {
  const date = new Date(timestamp);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  if (isSameWeek(date, new Date())) return format(date, 'EEEE');
  return format(date, 'MMM d');
}

export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  if (remainingMins === 0) return `${hours}h`;
  return `${hours}h ${remainingMins}m`;
}

export function formatDurationLong(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours} hour${hours !== 1 ? 's' : ''}`);
  if (mins > 0) parts.push(`${mins} minute${mins !== 1 ? 's' : ''}`);
  return parts.join(' ') || '0 minutes';
}

export function formatRelative(timestamp: number): string {
  return formatDistanceToNow(new Date(timestamp), { addSuffix: true });
}

export function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function getISODate(timestamp?: number): string {
  return format(timestamp ? new Date(timestamp) : new Date(), 'yyyy-MM-dd');
}

export function minutesBetween(start: number, end: number): number {
  return differenceInMinutes(new Date(end), new Date(start));
}
