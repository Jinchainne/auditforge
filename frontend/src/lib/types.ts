/** Proposal on-chain data */
export interface Proposal {
  id: number;
  submitter: string;
  title: string;
  description: string;
  code_url: string;
  use_case: string;
  consensus_score: number;
  nondeterminism_score: number;
  state_design_score: number;
  security_score: number;
  innovation_score: number;
  total_score: number;
  verdict: string;
  reasoning: string;
  improvement_notes: string;
  submitted_at: number;
  evaluated_at: number;
  eval_count: number;
  status: string;
  dispute_reason: string;
  dispute_round: number;
  last_disputed_at: number;
}

/** Registry entry (list view) */
export interface RegistryEntry {
  id: number;
  title: string;
  submitter: string;
  total_score: number;
  verdict: string;
  status: string;
  evaluated_at: number;
  dispute_round: number;
}

/** Platform stats */
export interface Stats {
  total_proposals: number;
  evaluated: number;
  ready: number;
  needs_work: number;
  rejected: number;
  disputed: number;
  settled: number;
}

/** Verdict labels */
export const VERDICT_LABELS: Record<string, string> = {
  ready: 'Ready',
  needs_work: 'Needs Work',
  rejected: 'Rejected',
};

export const VERDICT_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  ready: { bg: '#0d3320', text: '#34d399', border: '#16a34a' },
  needs_work: { bg: '#3d2e00', text: '#fbbf24', border: '#d97706' },
  rejected: { bg: '#3d0a0a', text: '#f87171', border: '#dc2626' },
};

/** Status labels */
export const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  evaluated: 'Evaluated',
  disputed: 'Disputed',
  settled: 'Settled',
};

export const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  pending: { bg: '#1e293b', text: '#94a3b8', border: '#475569' },
  evaluated: { bg: '#0d3320', text: '#34d399', border: '#16a34a' },
  disputed: { bg: '#3d2e00', text: '#fbbf24', border: '#d97706' },
  settled: { bg: '#1e1b4b', text: '#a78bfa', border: '#7c3aed' },
};

/** Score dimension labels */
export const SCORE_DIMENSIONS = [
  { key: 'consensus_score', label: 'Consensus Pattern', icon: '🔗' },
  { key: 'nondeterminism_score', label: 'Non-determinism', icon: '🎲' },
  { key: 'state_design_score', label: 'State Design', icon: '🏗️' },
  { key: 'security_score', label: 'Security', icon: '🛡️' },
  { key: 'innovation_score', label: 'Innovation', icon: '💡' },
] as const;
