import { createReadClient, createWriteClient } from './genlayer';
import { CONTRACT_ADDRESS } from './config';
import type { Proposal, RegistryEntry, Stats } from './types';

const ADDRESS = CONTRACT_ADDRESS;

// Helper: timeout wrapper
function withTimeout<T>(promise: Promise<T>, ms = 15000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), ms)),
  ]);
}

// Helper: sleep
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Helper: retry with backoff
async function retryCall<T>(fn: () => Promise<T>, maxRetries = 4, delayMs = 2000): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (e: any) {
      const msg = e?.message || String(e);
      const isRateLimit = msg.includes('rate limit') || msg.includes('timeout') || msg.includes('Failed to fetch') || msg.includes('at capacity');
      if (isRateLimit && attempt < maxRetries) {
        const wait = Math.min(delayMs * Math.pow(1.5, attempt - 1), 20000);
        console.warn(`Retry ${attempt}/${maxRetries} after ${wait}ms: ${msg.slice(0, 80)}`);
        await sleep(wait);
      } else {
        throw e;
      }
    }
  }
  throw new Error('Max retries exceeded');
}

// Normalize on-chain proposal data to match contract's get_proposal() return
function normalizeProposal(data: any, fallbackId: string): Proposal {
  return {
    id: Number(data.id ?? fallbackId),
    submitter: String(data.submitter ?? ''),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    code_url: String(data.code_url ?? ''),
    use_case: String(data.use_case ?? ''),
    consensus_score: Number(data.consensus_score ?? 0),
    nondeterminism_score: Number(data.nondeterminism_score ?? 0),
    state_design_score: Number(data.state_design_score ?? 0),
    security_score: Number(data.security_score ?? 0),
    innovation_score: Number(data.innovation_score ?? 0),
    total_score: Number(data.total_score ?? 0),
    verdict: String(data.verdict ?? ''),
    reasoning: String(data.reasoning ?? ''),
    improvement_notes: String(data.improvement_notes ?? ''),
    submitted_at: Number(data.submitted_at ?? 0),
    evaluated_at: Number(data.evaluated_at ?? 0),
    eval_count: Number(data.eval_count ?? 0),
    status: String(data.status ?? 'pending'),
    dispute_reason: String(data.dispute_reason ?? ''),
    dispute_round: Number(data.dispute_round ?? 0),
    last_disputed_at: Number(data.last_disputed_at ?? 0),
  };
}

// ---- WRITES ----

/** Submit a new contract proposal */
export async function submitProposal(
  account: `0x${string}`,
  title: string,
  description: string,
  code_url: string,
  use_case: string
): Promise<string> {
  const hash = await retryCall(async () => {
    const client = createWriteClient(account);
    return await client.writeContract({
      address: ADDRESS,
      functionName: 'submit_proposal',
      args: [title, description, code_url, use_case],
      value: 0n,
    });
  });
  return String(hash);
}

/** Trigger evaluation of a proposal */
export async function evaluateProposal(account: `0x${string}`, proposalId: number): Promise<string> {
  const hash = await retryCall(async () => {
    const client = createWriteClient(account);
    return await client.writeContract({
      address: ADDRESS,
      functionName: 'evaluate',
      args: [proposalId],
      value: 0n,
    });
  });
  return String(hash);
}

/** Raise a dispute against an evaluation */
export async function raiseDispute(
  account: `0x${string}`,
  proposalId: number,
  reason: string
): Promise<string> {
  const hash = await retryCall(async () => {
    const client = createWriteClient(account);
    return await client.writeContract({
      address: ADDRESS,
      functionName: 'raise_dispute',
      args: [proposalId, reason],
      value: 0n,
    });
  });
  return String(hash);
}

/** Settle a proposal (finalize after dispute window) */
export async function settleProposal(account: `0x${string}`, proposalId: number): Promise<string> {
  const hash = await retryCall(async () => {
    const client = createWriteClient(account);
    return await client.writeContract({
      address: ADDRESS,
      functionName: 'settle',
      args: [proposalId],
      value: 0n,
    });
  });
  return String(hash);
}

// ---- READS ----

/** Get a single proposal by ID */
export async function getProposal(proposalId: number): Promise<Proposal | null> {
  const client = createReadClient();
  try {
    const raw = await withTimeout(
      client.readContract({
        address: ADDRESS,
        functionName: 'get_proposal',
        args: [proposalId],
      })
    );
    if (!raw) return null;
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return normalizeProposal(data, String(proposalId));
  } catch (e) {
    console.error('getProposal error:', e);
    return null;
  }
}

/** Get dispute deadline for a proposal */
export async function getDisputeDeadline(proposalId: number): Promise<number> {
  const client = createReadClient();
  try {
    const raw = await withTimeout(
      client.readContract({
        address: ADDRESS,
        functionName: 'get_dispute_deadline',
        args: [proposalId],
      })
    );
    return Number(raw ?? 0);
  } catch (e) {
    console.error('getDisputeDeadline error:', e);
    return 0;
  }
}

/** Get registry (list of all evaluated proposals) */
export async function getRegistry(): Promise<RegistryEntry[]> {
  const client = createReadClient();
  try {
    const raw = await withTimeout(
      client.readContract({
        address: ADDRESS,
        functionName: 'get_registry',
        args: [],
      })
    );
    if (!raw) return [];
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(data)) return [];
    return data.map((entry: any) => ({
      id: Number(entry.id ?? 0),
      title: String(entry.title ?? ''),
      submitter: String(entry.submitter ?? ''),
      total_score: Number(entry.total_score ?? 0),
      verdict: String(entry.verdict ?? ''),
      status: String(entry.status ?? ''),
      evaluated_at: Number(entry.evaluated_at ?? 0),
      dispute_round: Number(entry.dispute_round ?? 0),
    }));
  } catch (e) {
    console.error('getRegistry error:', e);
    return [];
  }
}

/** Get platform stats */
export async function getStats(): Promise<Stats> {
  const client = createReadClient();
  try {
    const raw = await withTimeout(
      client.readContract({
        address: ADDRESS,
        functionName: 'get_stats',
        args: [],
      })
    );
    if (!raw) return { total_proposals: 0, evaluated: 0, ready: 0, needs_work: 0, rejected: 0, disputed: 0, settled: 0 };
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return {
      total_proposals: Number(data.total_proposals ?? 0),
      evaluated: Number(data.evaluated ?? 0),
      ready: Number(data.ready ?? 0),
      needs_work: Number(data.needs_work ?? 0),
      rejected: Number(data.rejected ?? 0),
      disputed: Number(data.disputed ?? 0),
      settled: Number(data.settled ?? 0),
    };
  } catch (e) {
    console.error('getStats error:', e);
    return { total_proposals: 0, evaluated: 0, ready: 0, needs_work: 0, rejected: 0, disputed: 0, settled: 0 };
  }
}

/** List all proposal IDs */
export async function listAllIds(): Promise<number[]> {
  const client = createReadClient();
  try {
    const raw = await withTimeout(
      client.readContract({
        address: ADDRESS,
        functionName: 'list_all_ids',
        args: [],
      })
    );
    if (!raw) return [];
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(data)) return data.map(Number);
    return [];
  } catch (e) {
    console.error('listAllIds error:', e);
    return [];
  }
}

/** List proposals for a specific submitter */
export async function listProposalsFor(submitter: string): Promise<number[]> {
  const client = createReadClient();
  try {
    const raw = await withTimeout(
      client.readContract({
        address: ADDRESS,
        functionName: 'list_proposals_for',
        args: [submitter],
      })
    );
    if (!raw) return [];
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(data)) return data.map(Number);
    return [];
  } catch (e) {
    console.error('listProposalsFor error:', e);
    return [];
  }
}
