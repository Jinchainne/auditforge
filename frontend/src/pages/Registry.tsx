import React, { useState, useEffect, useCallback } from 'react';
import {
  List, BarChart3, RefreshCw, CheckCircle, XCircle, AlertTriangle,
  Loader2, ExternalLink, Gavel, Scale, Search, Filter
} from 'lucide-react';
import { getRegistry, getStats } from '../lib/auditforge';
import type { RegistryEntry, Stats } from '../lib/types';
import { VERDICT_LABELS, VERDICT_COLORS, STATUS_LABELS, STATUS_COLORS } from '../lib/types';

interface Props {
  onSelect: (id: string) => void;
}

function VerdictBadge({ verdict }: { verdict: string }) {
  if (!verdict) return React.createElement('span', { style: { fontSize: 11, color: 'var(--text-muted)' } }, 'Pending');
  const colors = VERDICT_COLORS[verdict];
  const label = VERDICT_LABELS[verdict] || verdict;
  return React.createElement('span', {
    style: {
      background: colors?.bg, color: colors?.text, border: `1px solid ${colors?.border}`,
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 700,
      textTransform: 'uppercase', letterSpacing: '0.04em',
    }
  }, label);
}

function StatusChip({ status }: { status: string }) {
  const colors = STATUS_COLORS[status];
  const label = STATUS_LABELS[status] || status;
  return React.createElement('span', {
    style: {
      background: colors?.bg, color: colors?.text, border: `1px solid ${colors?.border}`,
      padding: '2px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600,
      textTransform: 'uppercase', letterSpacing: '0.05em',
    }
  }, label);
}

function ScoreBar({ score }: { score: number }) {
  return React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, minWidth: 100 } },
    React.createElement('div', { style: { flex: 1, height: 5, background: 'var(--bg-input)', borderRadius: 3, overflow: 'hidden' } },
      React.createElement('div', { style: {
        width: `${score}%`, height: '100%', borderRadius: 3,
        background: score >= 70 ? 'var(--green)' : score >= 40 ? 'var(--amber)' : 'var(--red)',
      }})
    ),
    React.createElement('span', {
      style: { fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', minWidth: 24 }
    }, score)
  );
}

export function Registry({ onSelect }: Props) {
  const [entries, setEntries] = useState<RegistryEntry[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filterVerdict, setFilterVerdict] = useState('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [registryData, statsData] = await Promise.all([getRegistry(), getStats()]);
      setEntries(registryData);
      setStats(statsData);
    } catch (e: any) {
      setError(e?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const filtered = entries.filter(e => {
    if (search) {
      const q = search.toLowerCase();
      if (!e.title.toLowerCase().includes(q) && !e.submitter.toLowerCase().includes(q)) return false;
    }
    if (filterVerdict !== 'all' && e.verdict !== filterVerdict) return false;
    return true;
  });

  if (loading) return React.createElement('div', { className: 'loading-page' },
    React.createElement(Loader2, { size: 24, className: 'spinner' }),
    React.createElement('span', null, 'Loading registry...')
  );

  const statItems = stats ? [
    { value: stats.total_proposals, label: 'Total', color: 'var(--teal)' },
    { value: stats.evaluated, label: 'Evaluated', color: 'var(--teal)' },
    { value: stats.ready, label: 'Ready', color: 'var(--green)' },
    { value: stats.needs_work, label: 'Needs Work', color: 'var(--amber)' },
    { value: stats.rejected, label: 'Rejected', color: 'var(--red)' },
    { value: stats.disputed, label: 'Disputed', color: 'var(--amber)' },
    { value: stats.settled, label: 'Settled', color: 'var(--purple)' },
  ] : [];

  return React.createElement('div', { className: 'fade-in' },
    /* Stats */
    stats && React.createElement('div', { className: 'stats-grid' },
      ...statItems.map((s, i) =>
        React.createElement('div', { key: i, className: 'stat-card' },
          React.createElement('div', { className: 'stat-value', style: { color: s.color } }, s.value),
          React.createElement('div', { className: 'stat-label' }, s.label),
        )
      )
    ),

    /* Registry Card */
    React.createElement('div', { className: 'card' },
      React.createElement('div', { className: 'card-header', style: { justifyContent: 'space-between' } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } },
          React.createElement('div', { className: 'icon-box' }, React.createElement(List, { size: 16 })),
          React.createElement('h2', null, 'All Proposals'),
        ),
        React.createElement('button', { className: 'btn-ghost btn-sm', onClick: loadData },
          React.createElement(RefreshCw, { size: 12 }),
          'Refresh'
        ),
      ),

      /* Search + Filter */
      React.createElement('div', { style: { display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' } },
        React.createElement('div', { className: 'search-bar', style: { flex: 1, minWidth: 200 } },
          React.createElement(Search, { size: 14, style: { color: 'var(--text-muted)' } }),
          React.createElement('input', {
            placeholder: 'Search by title or address...',
            value: search,
            onChange: (e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value),
          }),
        ),
        React.createElement('div', { className: 'filter-pills' },
          ...['all', 'ready', 'needs_work', 'rejected'].map(v =>
            React.createElement('button', {
              key: v,
              className: `filter-pill ${filterVerdict === v ? 'active' : ''}`,
              onClick: () => setFilterVerdict(v),
            }, v === 'all' ? 'All' : VERDICT_LABELS[v] || v)
          )
        ),
      ),

      error && React.createElement('div', { className: 'chain-warning' },
        React.createElement(AlertTriangle, { size: 14 }), error
      ),

      filtered.length === 0 ? (
        React.createElement('div', { className: 'empty-state' },
          React.createElement(BarChart3, { size: 40, style: { opacity: 0.2 } }),
          React.createElement('p', null, entries.length === 0 ? 'No proposals submitted yet' : 'No matching proposals'),
          React.createElement('p', { style: { fontSize: 12 } }, entries.length === 0 ? 'Be the first to submit a contract for evaluation.' : 'Try adjusting your search or filter.'),
        )
      ) : (
        React.createElement('div', { style: { overflowX: 'auto' } },
          React.createElement('table', { className: 'data-table' },
            React.createElement('thead', null,
              React.createElement('tr', null,
                React.createElement('th', null, 'ID'),
                React.createElement('th', null, 'Title'),
                React.createElement('th', null, 'Submitter'),
                React.createElement('th', null, 'Score'),
                React.createElement('th', null, 'Verdict'),
                React.createElement('th', null, 'Status'),
                React.createElement('th', null, ''),
              )
            ),
            React.createElement('tbody', null,
              ...filtered.map(entry =>
                React.createElement('tr', {
                  key: entry.id,
                  className: 'clickable-row',
                  onClick: () => onSelect(String(entry.id)),
                },
                  React.createElement('td', { className: 'mono' }, entry.id),
                  React.createElement('td', { style: { fontWeight: 500, maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, entry.title),
                  React.createElement('td', { className: 'mono' }, entry.submitter ? `${entry.submitter.slice(0, 6)}...${entry.submitter.slice(-4)}` : '—'),
                  React.createElement('td', null, React.createElement(ScoreBar, { score: entry.total_score })),
                  React.createElement('td', null, React.createElement(VerdictBadge, { verdict: entry.verdict })),
                  React.createElement('td', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
                    React.createElement(StatusChip, { status: entry.status }),
                    entry.dispute_round > 0 && React.createElement('span', { style: { fontSize: 10, color: 'var(--amber)', fontFamily: 'var(--font-mono)' } }, `R${entry.dispute_round}`),
                  ),
                  React.createElement('td', null, React.createElement(ExternalLink, { size: 12, style: { color: 'var(--text-muted)' } })),
                )
              )
            )
          )
        )
      )
    )
  );
}
