export type Role = 'department' | 'ps' | 'ag';

export type UpdateStatus = 'submitted' | 'with_ps' | 'ag_responded' | 'ps_approved';

export type AGResponseType = 'agree' | 'noted' | 'to_discuss' | 'other';

export interface BriefingUpdate {
  id: string;
  title: string;
  body: string;
  submittedBy: string;
  team: string;
  status: UpdateStatus;
  createdAt: string;
  leadPS?: string;
  questionToAG?: string;
  deadline?: string;
  psComments?: string[];
  spadComments?: string[];
  briefingDate?: string;
  briefingOrder?: number;
  agResponse?: AGResponseType;
  agComment?: string;
  agRespondedAt?: string;
  archivedAt?: string;
  psApprovedAt?: string;
}

export const TEAMS = [
  'Policy',
  'Legal',
  'Communications',
  'Parliamentary',
  'Private Office',
  'Operations',
] as const;

export const ROLE_LABELS: Record<Role, string> = {
  department: 'Department',
  ps: 'Private Secretary',
  ag: 'Attorney General',
};
