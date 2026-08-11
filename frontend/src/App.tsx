import React, { useState, useCallback } from 'react';
import { useWallet } from './lib/useWallet';
import { useToast, ToastProvider } from './lib/toast';
import { Submit } from './pages/Submit';
import { Registry } from './pages/Registry';
import { ProposalDetail } from './pages/ProposalDetail';
import { MyProposals } from './pages/MyProposals';
import {
  Shield, Send, List, LogOut, Wallet, AlertTriangle,
  FileSearch, User, BarChart3, ChevronRight
} from 'lucide-react';

type Page = 'submit' | 'registry' | 'my-proposals' | 'detail';

function AppInner() {
  const { wallet, connect, disconnect, connecting } = useWallet();
  const { toast } = useToast();
  const [page, setPage] = useState<Page>('registry');
  const [selectedId, setSelectedId] = useState<string>('');
  const [refreshKey, setRefreshKey] = useState(0);

  const navigateTo = useCallback((p: Page, id?: string) => {
    setPage(p);
    if (id) setSelectedId(id);
    // Force fresh data load on registry/my-proposals
    if (p === 'registry' || p === 'my-proposals') setRefreshKey(k => k + 1);
  }, []);

  const shortAddr = wallet.account
    ? `${wallet.account.slice(0, 6)}...${wallet.account.slice(-4)}`
    : '';

  const navItems = [
    { id: 'registry' as Page, label: 'Registry', icon: List, badge: null },
    { id: 'submit' as Page, label: 'Submit', icon: Send, badge: null },
    { id: 'my-proposals' as Page, label: 'My Proposals', icon: User, badge: null },
  ];

  return (
    React.createElement('div', { className: 'app-shell' },
      /* Sidebar */
      React.createElement('aside', { className: 'sidebar' },
        React.createElement('div', { className: 'sidebar-brand' },
          React.createElement('div', { className: 'logo-icon' },
            React.createElement(Shield, { size: 20 })
          ),
          React.createElement('div', null,
            React.createElement('h1', null, 'AuditForge'),
          ),
          React.createElement('span', { className: 'network-tag' }, 'v2'),
        ),

        React.createElement('nav', { className: 'sidebar-nav' },
          React.createElement('div', { className: 'sidebar-section-label' }, 'Navigation'),
          ...navItems.map(item =>
            React.createElement('button', {
              key: item.id,
              className: `sidebar-link ${page === item.id ? 'active' : ''}`,
              onClick: () => navigateTo(item.id),
            },
              React.createElement(item.icon, { size: 16, className: 'link-icon' }),
              React.createElement('span', null, item.label),
              item.badge != null && React.createElement('span', { className: 'badge-count' }, item.badge),
            )
          ),
        ),

        React.createElement('div', { className: 'sidebar-footer' },
          wallet.connected ? (
            React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
              React.createElement('div', { className: 'wallet-pill' },
                React.createElement('span', { className: 'dot' }),
                React.createElement('span', null, shortAddr),
              ),
              React.createElement('button', {
                className: 'btn-ghost btn-sm',
                onClick: disconnect,
                style: { width: '100%', justifyContent: 'center' }
              },
                React.createElement(LogOut, { size: 12 }),
                'Disconnect'
              )
            )
          ) : (
            React.createElement('button', {
              className: 'connect-btn',
              onClick: connect,
              disabled: connecting,
              style: { width: '100%', justifyContent: 'center' }
            },
              React.createElement(Wallet, { size: 14 }),
              connecting ? 'Connecting...' : 'Connect Wallet'
            )
          )
        )
      ),

      /* Main Area */
      React.createElement('div', { className: 'main-area' },
        /* Header */
        React.createElement('header', { className: 'main-header' },
          React.createElement('div', { className: 'main-header-left' },
            React.createElement('h2', null,
              page === 'registry' ? 'Proposal Registry' :
              page === 'submit' ? 'Submit Proposal' :
              page === 'my-proposals' ? 'My Proposals' :
              'Proposal Detail'
            ),
            React.createElement('span', { className: 'page-badge' }, 'Bradbury Testnet'),
          ),
          React.createElement('div', { className: 'main-header-right' },
            wallet.connected && !wallet.isCorrectChain && (
              React.createElement('div', { className: 'chain-warning', style: { margin: 0, fontSize: 11 } },
                React.createElement(AlertTriangle, { size: 12 }),
                'Switch to Bradbury'
              )
            ),
          )
        ),

        /* Content */
        React.createElement('main', { className: 'main-content' },
          page === 'submit' && React.createElement(Submit, {
            wallet,
            onSubmitted: () => { navigateTo('registry'); toast('success', 'Proposal submitted successfully!'); }
          }),
          page === 'registry' && React.createElement(Registry, {
            key: `registry-${refreshKey}`,
            onSelect: (id) => navigateTo('detail', id)
          }),
          page === 'my-proposals' && React.createElement(MyProposals, {
            key: `my-${refreshKey}`,
            wallet,
            onSelect: (id) => navigateTo('detail', id)
          }),
          page === 'detail' && selectedId && React.createElement(ProposalDetail, {
            proposalId: selectedId,
            wallet,
            onBack: () => navigateTo('registry')
          }),
        )
      )
    )
  );
}

export function App() {
  return React.createElement(ToastProvider, null,
    React.createElement(AppInner)
  );
}
