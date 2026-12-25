export type WorkStatus = 'in_progress' | 'completed' | 'on_hold';

export type TabId = 'monthly' | 'weekly' | 'daily';

export interface PastelColorPreset {
  id: string;
  name: string;
  bg: string;
  border: string;
  dot: string;
  text: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  color: string;
  borderColor: string;
  dotColor: string;
  textColor: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleItem {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkLog {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  projectId: string;
  title: string;
  content: string;
  status: WorkStatus;
  seriesId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  isDemo?: boolean;
}
