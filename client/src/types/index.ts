export type UserRole = 'user' | 'official' | 'admin';

export type IssueStatus = 'Reported' | 'Acknowledged' | 'In Progress' | 'Resolved';

export type IssuePriority = 'Low' | 'Medium' | 'High' | 'Urgent';

export type IssueSeverity = 'blue' | 'orange' | 'yellow' | 'red';

export type Department =
  | 'EB'
  | 'Madurai Corp'
  | 'PWD'
  | 'Water Supply'
  | 'Health'
  | 'Urban Planning'
  | 'Education'
  | 'Transport';

export interface User {
  _id: string;
  username: string;
  email: string;
  name: string;
  role: UserRole;
  isVerified: boolean;
  department?: Department | null;
  bio?: string;
  avatar?: string;
}

export interface IssueLocation {
  lat: number;
  lng: number;
  address: string;
}

export interface IssueComment {
  _id?: string;
  user?: Pick<User, '_id' | 'name' | 'username' | 'avatar' | 'role' | 'isVerified' | 'department'>;
  text: string;
  createdAt: string;
}

export interface Issue {
  _id: string;
  title: string;
  description: string;
  category: string;
  wardNumber: string;
  zoneNumber?: string;
  location: IssueLocation;
  priority?: IssuePriority;
  severity: IssueSeverity;
  urgencyScore?: number;
  images?: string[];
  status: IssueStatus;
  reportedBy?: Pick<User, '_id' | 'name' | 'username' | 'avatar' | 'role' | 'isVerified' | 'department'>;
  upvotes: string[];
  downvotes: string[];
  comments: IssueComment[];
  assignedDepartment?: string;
  assignedOfficial?: Pick<User, '_id' | 'name' | 'username' | 'department'>;
  acknowledged?: boolean;
  acknowledgedAt?: string;
  resolvedAt?: string;
  officialReplies: IssueComment[];
  createdAt: string;
  updatedAt?: string;
}

export interface Ward {
  _id: string;
  wardNumber: string;
  zoneNumber: string;
  name?: string;
}

export interface HotspotCluster {
  id: number;
  centroid: { lat: number; lng: number };
  count: number;
  dominantSeverity: IssueSeverity;
  urgencyScore: number;
  categories: string[];
  issues: Issue[];
}

export interface PaginationInfo {
  current: number;
  pages: number;
  total: number;
}
