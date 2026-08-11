import { testnetBradbury } from 'genlayer-js/chains';

// Contract address — update after deployment
export const CONTRACT_ADDRESS: `0x${string}` =
  (import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`) ||
  '0xb3A1ab82A7549A87F8305F31E262589696c3CeF7';

// Bradbury Testnet
export const CHAIN = testnetBradbury;
export const CHAIN_ID = '0x107D'; // 4221
export const CHAIN_ID_DEC = 4221;
export const RPC_URL = 'https://rpc-bradbury.genlayer.com';
export const EXPLORER_URL = 'https://explorer-bradbury.genlayer.com';
export const NETWORK_NAME = 'Bradbury Testnet';

export const EXPLORER_TX_URL = (hash: string) => `${EXPLORER_URL}/tx/${hash}`;
export const EXPLORER_ADDR_URL = (addr: string) => `${EXPLORER_URL}/address/${addr}`;
