import React, { useState, useEffect, useCallback } from 'react';
import {
  User, Loader2, ExternalLink, BarChart3, RefreshCw
} from 'lucide-react';
import { listProposalsFor, getProposal } from '../lib/auditforge';
import { VERDICT_LABELS, VERDICT_COLORS, STATUS_LABELS, STATUS_COLORS } from '../lib/types';
import type { Proposal } from '../lib/types';
import type { WalletState } from '../lib/useWallet';

interface Props {
  wallet: WalletState;
  onSelect: (id: string) => void;
}

function VerdictBadge({ verdict }: { verdict: string }) {
  if (!verdict) return React.createElement('span', { style: { fontSize: 11, color: 'var(--text-muted)' } }, 'Pending');
  const colors = VERDICT_COLORS[verdict];
  const label = VERDICT_LABELS[verdict] || verdict;
  return React.createElement('span', {
    style: {
      background: colors?.bg, color: colors?.text, border: `1px solid ${colors?.border}`,
      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700,
    }
  }, label);
}

export function MyProposals({ wallet, onSelect }: Props) {
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProposals = useCallback(async () => {
    if (!wallet.connected || !wallet.account) { setLoading(false); return; }
    setLoading(true);
    try {
      const ids = await listProposalsFor(wallet.account);
      const results = await Promise.all(ids.map(id => getProposal(id)));
      setProposals(results.filter(Boolean) as Proposal[]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [wallet.account, wallet.connected]);

  useEffect(() => { loadProposals(); }, [loadProposals]);

  if (!wallet.connected) return React.createElement('div', { className: 'empty-state fade-in' },
    React.createElement(User, { size: 40, style: { opacity: 0.2 } }),
    React.createElement('p', null, 'Connect your wallet to view your proposals'),
  );

  if (loading) return React.createElement('div', { className: 'loading-page' },
    React.createElement(Loader2, { size: 24, className: 'spinner' }),
    React.createElement('span', null, 'Loading your proposals...'),
  );

  return React.createElement('div', { className: 'fade-in' },
    React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 } },
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
        React.createElement('div', { className: 'icon-box' }, React.createElement(User, { size: 16 })),
        React.createElement('h2', { style: { fontSize: 16, fontWeight: 700 } }, `Your Proposals (${proposals.length})`),
      ),
      React.createElement('button', { className: 'btn-ghost btn-sm', onClick: loadProposals },
        React.createElement(RefreshCw, { size: 12 }), 'Refresh'
      ),
    ),

    proposals.length === 0 ? (
      React.createElement('div', { className: 'empty-state' },
        React.createElement(BarChart3, { size: 40, style: { opacity: 0.2 } }),
        React.createElement('p', null, 'No proposals yet'),
        React.createElement('p', { style: { fontSize: 12 } }, 'Submit your first contract for evaluation.'),
      )
    ) : (
      React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
        ...proposals.map(p =>
          React.createElement('div', {
            key: p.id,
            className: 'card',
            style: { cursor: 'pointer', padding: 16 },
            onClick: () => onSelect(String(p.id)),
          },
            React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
              React.createElement('div', null,
                React.createElement('div', { style: { fontWeight: 600, fontSize: 14, marginBottom: 4 } }, p.title),
                React.createElement('div', { style: { fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' } },
                  `ID: ${p.id} · Status: ${STATUS_LABELS[p.status] || p.status}`
                ),
              ),
              React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
                p.verdict && React.createElement(VerdictBadge, { verdict: p.verdict }),
                p.total_score > 0 && React.createElement('span', {
                  style: { fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 800, color: 'var(--teal)' }
                }, p.total_score),
                React.createElement(ExternalLink, { size: 14, style: { color: 'var(--text-muted)' } }),
              ),
            ),
          )
        )
      )
    )
  );
}
