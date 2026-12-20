export type ContestStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'OPEN'
  | 'LOCKED'
  | 'PENDING_RESULT'
  | 'RESULT_PROPOSED'
  | 'VERIFIED'
  | 'SCORED'
  | 'ARCHIVED';

export type ContestCategory =
  | 'CRICKET'
  | 'FOOTBALL'
  | 'OTHER_SPORTS'
  | 'TECHNOLOGY'
  | 'ENTERTAINMENT'
  | 'GENERAL_KNOWLEDGE'
  | 'CURRENT_AFFAIRS';

export interface PublicProfile {
  id: string;
  displayName: string;
  avatarUrl?: string;
}

export interface ContestSummary {
  id: string;
  slug: string;
  title: string;
  category: ContestCategory;
  status: ContestStatus;
  opensAt: string;
  locksAt: string;
}
