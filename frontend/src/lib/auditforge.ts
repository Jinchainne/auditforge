import { createReadClient, createWriteClient } from './genlayer';
import { CONTRACT_ADDRESS } from './config';
import type { Proposal, RegistryEntry, Stats } from './types';

const ADDRESS = CONTRACT_ADDRESS;

// Helper: timeout wrapper
function withTimeout<T>(promise: Promise<T>, ms = 10000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('RPC timeout')), ms)),
  ]);
}

// Helper: sleep
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Helper: retry with backoff
async function retryCall<T>(fn: () => Promise<T>, maxRetries = 3, delayMs = 3000): Promise<T> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (e: any) {
      const msg = e?.message || String(e);
      if (
        (msg.includes('rate limit') || msg.includes('timeout') || msg.includes('Failed to fetch')) &&
        attempt < maxRetries
      ) {
        await sleep(delayMs);
        delayMs = Math.min(delayMs * 1.5, 15000);
      } else {
        throw e;
      }
    }
  }
  throw new Error('Max retries exceeded');
}

/** Submit a new contract proposal */
export async function submitProposal(
  account: `0x${string}`,
  title: string,
  description: string,
  code_url: string,
  use_case: string
): Promise<string> {
  const client = createWriteClient(account);
  const hash = await client.writeContract({
    address: ADDRESS,
    functionName: 'submit_proposal',
    args: [title, description, code_url, use_case],
    value: 0n,
  });
  return String(hash);
}

/** Trigger evaluation of a proposal */
export async function evaluateProposal(account: `0x${string}`, proposalId: string): Promise<string> {
  const client = createWriteClient(account);
  const hash = await client.writeContract({
    address: ADDRESS,
    functionName: 'evaluate_proposal',
    args: [proposalId],
    value: 0n,
  });
  return String(hash);
}

/** Get a single proposal by ID */
export async function getProposal(proposalId: string): Promise<Proposal | null> {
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
    return normalizeProposal(data, proposalId);
  } catch (e) {
    console.error('getProposal error:', e);
    return null;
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
      id: String(entry.id ?? ''),
      title: String(entry.title ?? ''),
      submitter: String(entry.submitter ?? ''),
      evaluated: Boolean(entry.evaluated),
      verdict: entry.verdict || undefined,
      overall_score: entry.overall_score != null ? Number(entry.overall_score) : undefined,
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
    if (!raw) return { total_proposals: 0, evaluated: 0, ready: 0, needs_work: 0, rejected: 0 };
    const data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return {
      total_proposals: Number(data.total_proposals ?? 0),
      evaluated: Number(data.evaluated ?? 0),
      ready: Number(data.ready ?? 0),
      needs_work: Number(data.needs_work ?? 0),
      rejected: Number(data.rejected ?? 0),
    };
  } catch (e) {
    console.error('getStats error:', e);
    return { total_proposals: 0, evaluated: 0, ready: 0, needs_work: 0, rejected: 0 };
  }
}

/** List all proposal IDs */
export async function listAllIds(): Promise<string[]> {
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
    if (Array.isArray(data)) return data.map(String);
    return [];
  } catch (e) {
    console.error('listAllIds error:', e);
    return [];
  }
}

// Normalize on-chain proposal data
function normalizeProposal(data: any, fallbackId: string): Proposal {
  return {
    id: String(data.id ?? fallbackId),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    code_url: String(data.code_url ?? data.codeUrl ?? ''),
    use_case: String(data.use_case ?? data.useCase ?? ''),
    submitter: String(data.submitter ?? ''),
    submitted_at: String(data.submitted_at ?? data.submittedAt ?? ''),
    evaluated: Boolean(data.evaluated),
    verdict: data.verdict || undefined,
    overall_score: data.overall_score != null ? Number(data.overall_score) : undefined,
    scores: data.scores
      ? {
          correctness: Number(data.scores.correctness ?? 0),
          security: Number(data.scores.security ?? 0),
          gas_efficiency: Number(data.scores.gas_efficiency ?? 0),
          code_quality: Number(data.scores.code_quality ?? 0),
          documentation: Number(data.scores.documentation ?? 0),
        }
      : undefined,
    reasoning: data.reasoning || undefined,
    improvements: data.improvements || undefined,
    evaluated_at: data.evaluated_at || data.evaluatedAt || undefined,
  };
}
