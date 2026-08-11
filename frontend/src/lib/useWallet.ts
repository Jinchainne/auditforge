import { useState, useCallback, useEffect } from 'react';
import { CHAIN_ID, CHAIN_ID_DEC, NETWORK_NAME, RPC_URL, EXPLORER_URL } from './config';

export interface WalletState {
  account: `0x${string}`;
  connected: boolean;
  chainId: string;
  isCorrectChain: boolean;
}

async function switchToBradbury(): Promise<void> {
  const eth = window.ethereum;
  if (!eth) return;
  try {
    await eth.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: CHAIN_ID }],
    });
  } catch (e: any) {
    if (e.code === 4902) {
      await eth.request({
        method: 'wallet_addEthereumChain',
        params: [
          {
            chainId: CHAIN_ID,
            chainName: NETWORK_NAME,
            rpcUrls: [RPC_URL],
            nativeCurrency: { name: 'GEN Token', symbol: 'GEN', decimals: 18 },
            blockExplorerUrls: [EXPLORER_URL],
          },
        ],
      });
    } else {
      throw e;
    }
  }
}

export function useWallet() {
  const [wallet, setWallet] = useState<WalletState>({
    account: '' as `0x${string}`,
    connected: false,
    chainId: '',
    isCorrectChain: false,
  });
  const [connecting, setConnecting] = useState(false);

  const connect = useCallback(async () => {
    const eth = window.ethereum;
    if (!eth) {
      alert('No wallet detected. Please install MetaMask or another Web3 wallet.');
      return;
    }
    setConnecting(true);
    try {
      const accounts = (await eth.request({
        method: 'eth_requestAccounts',
      })) as string[];
      if (!accounts[0]) throw new Error('No accounts returned');

      await switchToBradbury();

      const chainId = (await eth.request({ method: 'eth_chainId' })) as string;
      setWallet({
        account: accounts[0] as `0x${string}`,
        connected: true,
        chainId,
        isCorrectChain: chainId.toLowerCase() === CHAIN_ID.toLowerCase(),
      });
    } catch (e: any) {
      console.error('Wallet connect error:', e);
    } finally {
      setConnecting(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    setWallet({
      account: '' as `0x${string}`,
      connected: false,
      chainId: '',
      isCorrectChain: false,
    });
  }, []);

  // Auto-reconnect on mount
  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;

    const tryAutoReconnect = async () => {
      try {
        const accounts = (await eth.request({
          method: 'eth_accounts',
        })) as string[];
        if (accounts[0]) {
          const chainId = (await eth.request({ method: 'eth_chainId' })) as string;
          setWallet({
            account: accounts[0] as `0x${string}`,
            connected: true,
            chainId,
            isCorrectChain: chainId.toLowerCase() === CHAIN_ID.toLowerCase(),
          });
        }
      } catch {}
    };
    tryAutoReconnect();

    const handleChainChanged = (...args: unknown[]) => {
      const newChainId = args[0] as string;
      setWallet((prev) => ({
        ...prev,
        chainId: newChainId,
        isCorrectChain: newChainId.toLowerCase() === CHAIN_ID.toLowerCase(),
      }));
    };

    const handleAccountsChanged = (...args: unknown[]) => {
      const accs = args[0] as string[];
      if (accs[0]) {
        setWallet((prev) => ({
          ...prev,
          account: accs[0] as `0x${string}`,
          connected: true,
        }));
      } else {
        disconnect();
      }
    };

    eth.on?.('chainChanged', handleChainChanged);
    eth.on?.('accountsChanged', handleAccountsChanged);

    return () => {
      eth.removeListener?.('chainChanged', handleChainChanged);
      eth.removeListener?.('accountsChanged', handleAccountsChanged);
    };
  }, [disconnect]);

  return { wallet, connect, disconnect, connecting, switchToBradbury };
}
