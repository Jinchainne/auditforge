import { createClient } from 'genlayer-js';
import { CHAIN, RPC_URL } from './config';

/**
 * Read-only client — no wallet needed.
 * IMPORTANT: Always pass explicit endpoint per GenLayer skill.
 * createClient has NO .connect() method — do NOT call it.
 */
export function createReadClient() {
  return createClient({
    chain: CHAIN,
    endpoint: RPC_URL,
  });
}

/**
 * Write client — requires wallet provider.
 * MUST include provider for write operations.
 */
export function createWriteClient(account: `0x${string}`) {
  const provider = window.ethereum;
  if (!provider) throw new Error('No wallet provider found');

  return createClient({
    chain: CHAIN,
    endpoint: RPC_URL,
    account,
    provider: provider as any,
  });
}
