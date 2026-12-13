import type { Department, IssuePriority, IssueSeverity, IssueStatus } from '../types';

export const CATEGORIES: string[] = [
  'Road Damage',
  'Footpath',
  'Street Light',
  'Power Outage',
  'Garbage Collection',
  'Water Supply',
  'Water Leakage',
  'Sewerage',
  'Drainage',
  'Public Safety',
  'Noise Pollution',
  'Illegal Dumping',
  'Park Maintenance',
  'Traffic Signal',
  'Other',
];

export const DEPARTMENTS: Department[] = [
  'EB',
  'Madurai Corp',
  'PWD',
  'Water Supply',
  'Health',
  'Urban Planning',
  'Education',
  'Transport',
];

export const PRIORITIES: IssuePriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export const STATUSES: IssueStatus[] = ['Reported', 'Acknowledged', 'In Progress', 'Resolved'];

export const STATUS_COLORS: Record<IssueStatus, string> = {
  Reported: 'bg-blue-100 text-blue-800',
  Acknowledged: 'bg-yellow-100 text-yellow-800',
  'In Progress': 'bg-orange-100 text-orange-800',
  Resolved: 'bg-green-100 text-green-800',
};

export const PRIORITY_COLORS: Record<IssuePriority, string> = {
  Low: 'bg-blue-100 text-blue-800',
  Medium: 'bg-orange-100 text-orange-800',
  High: 'bg-yellow-100 text-yellow-800',
  Urgent: 'bg-red-100 text-red-800',
};

export function severityToPriority(severity?: IssueSeverity): IssuePriority {
  switch (severity) {
    case 'red':
      return 'Urgent';
    case 'yellow':
      return 'High';
    case 'orange':
      return 'Medium';
    default:
      return 'Low';
  }
}

export function formatDate(dateString?: string): string {
  if (!dateString) return 'N/A';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(createdAt?: string): string {
  if (!createdAt) return 'Unknown time';
  const diffMs = Date.now() - new Date(createdAt).getTime();
  const diffMinutes = Math.max(0, Math.floor(diffMs / (1000 * 60)));
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
}
