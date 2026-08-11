/** Proposal on-chain data */
export interface Proposal {
  id: string;
  title: string;
  description: string;
  code_url: string;
  use_case: string;
  submitter: string;
  submitted_at: string;
  evaluated: boolean;
  verdict?: Verdict;
  overall_score?: number;
  scores?: Scores;
  reasoning?: string;
  improvements?: string;
  evaluated_at?: string;
}

/** 5-dimension evaluation scores */
export interface Scores {
  correctness: number;
  security: number;
  gas_efficiency: number;
  code_quality: number;
  documentation: number;
}

/** Registry entry (list view) */
export interface RegistryEntry {
  id: string;
  title: string;
  submitter: string;
  evaluated: boolean;
  verdict?: Verdict;
  overall_score?: number;
}

/** Platform stats */
export interface Stats {
  total_proposals: number;
  evaluated: number;
  ready: number;
  needs_work: number;
  rejected: number;
}

export type Verdict = 'READY' | 'NEEDS_WORK' | 'REJECTED';

export const VERDICT_LABELS: Record<Verdict, string> = {
  READY: 'Ready',
  NEEDS_WORK: 'Needs Work',
  REJECTED: 'Rejected',
};

export const VERDICT_COLORS: Record<Verdict, { bg: string; text: string; border: string }> = {
  READY: { bg: '#0d3320', text: '#34d399', border: '#16a34a' },
  NEEDS_WORK: { bg: '#3d2e00', text: '#fbbf24', border: '#d97706' },
  REJECTED: { bg: '#3d0a0a', text: '#f87171', border: '#dc2626' },
};

export const SCORE_LABELS: Record<keyof Scores, string> = {
  correctness: 'Correctness',
  security: 'Security',
  gas_efficiency: 'Gas Efficiency',
  code_quality: 'Code Quality',
  documentation: 'Documentation',
};
