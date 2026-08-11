import React, { useState, useCallback } from 'react';
import { useWallet } from './lib/useWallet';
import { Submit } from './pages/Submit';
import { Registry } from './pages/Registry';
import { ProposalDetail } from './pages/ProposalDetail';
import { Shield, Send, List, LogOut, Wallet, AlertTriangle } from 'lucide-react';

type Page = 'submit' | 'registry' | 'detail';

export function App() {
  const { wallet, connect, disconnect, connecting } = useWallet();
  const [page, setPage] = useState<Page>('registry');
  const [selectedId, setSelectedId] = useState<string>('');

  const navigateTo = useCallback((p: Page, id?: string) => {
    setPage(p);
    if (id) setSelectedId(id);
  }, []);

  const shortAddr = wallet.account
    ? `${wallet.account.slice(0, 6)}...${wallet.account.slice(-4)}`
    : '';

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-brand">
          <div className="logo-icon">
            <Shield size={20} />
          </div>
          <h1>AuditForge</h1>
          <span className="network-badge">Bradbury Testnet</span>
        </div>

        <nav className="header-nav">
          <button
            className={`nav-btn ${page === 'submit' ? 'active' : ''}`}
            onClick={() => navigateTo('submit')}
          >
            <Send size={16} />
            Submit
          </button>
          <button
            className={`nav-btn ${page === 'registry' ? 'active' : ''}`}
            onClick={() => navigateTo('registry')}
          >
            <List size={16} />
            Registry
          </button>
        </nav>

        <div className="wallet-section">
          {wallet.connected ? (
            <>
              <span className="wallet-address">{shortAddr}</span>
              <button className="disconnect-btn" onClick={disconnect} title="Disconnect">
                <LogOut size={14} />
              </button>
            </>
          ) : (
            <button className="connect-btn" onClick={connect} disabled={connecting}>
              <Wallet size={16} />
              {connecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          )}
        </div>
      </header>

      {/* Chain warning */}
      {wallet.connected && !wallet.isCorrectChain && (
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '16px 24px 0' }}>
          <div className="chain-warning">
            <AlertTriangle size={16} />
            Please switch to Bradbury Testnet (Chain ID 4221) to interact with AuditForge.
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="main-content">
        {page === 'submit' && (
          <Submit
            wallet={wallet}
            onSubmitted={() => navigateTo('registry')}
          />
        )}
        {page === 'registry' && (
          <Registry
            onSelect={(id) => navigateTo('detail', id)}
          />
        )}
        {page === 'detail' && selectedId && (
          <ProposalDetail
            proposalId={selectedId}
            wallet={wallet}
            onBack={() => navigateTo('registry')}
          />
        )}
      </main>
    </div>
  );
}
