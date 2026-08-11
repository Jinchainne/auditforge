import React, { useState, useEffect, useCallback } from 'react';
import {
  List, BarChart3, RefreshCw, CheckCircle, XCircle, AlertTriangle,
  Loader2, ExternalLink
} from 'lucide-react';
import { getRegistry, getStats } from '../lib/auditforge';
import type { RegistryEntry, Stats, Verdict } from '../lib/types';

interface Props {
  onSelect: (id: string) => void;
}

function VerdictBadge({ verdict }: { verdict?: Verdict }) {
  if (!verdict) {
    return <span className="verdict-badge" style={{ background: 'var(--bg-input)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>Pending</span>;
  }
  const cls =
    verdict === 'READY' ? 'verdict-ready' :
    verdict === 'NEEDS_WORK' ? 'verdict-needs-work' :
    'verdict-rejected';
  const icon =
    verdict === 'READY' ? <CheckCircle size={12} /> :
    verdict === 'NEEDS_WORK' ? <AlertTriangle size={12} /> :
    <XCircle size={12} />;
  return (
    <span className={`verdict-badge ${cls}`}>
      {icon}
      {verdict === 'READY' ? 'Ready' : verdict === 'NEEDS_WORK' ? 'Needs Work' : 'Rejected'}
    </span>
  );
}

function ScoreBar({ score }: { score?: number }) {
  if (score == null) return <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>—</span>;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 120 }}>
      <div style={{ flex: 1, height: 6, background: 'var(--bg-input)', borderRadius: 3, overflow: 'hidden' }}>
        <div
          style={{
            width: `${score}%`,
            height: '100%',
            borderRadius: 3,
            background: score >= 70 ? 'var(--green)' : score >= 40 ? 'var(--amber)' : 'var(--red)',
          }}
        />
      </div>
      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', minWidth: 28 }}>
        {score}
      </span>
    </div>
  );
}

export function Registry({ onSelect }: Props) {
  const [entries, setEntries] = useState<RegistryEntry[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [registryData, statsData] = await Promise.all([
        getRegistry(),
        getStats(),
      ]);
      setEntries(registryData);
      setStats(statsData);
    } catch (e: any) {
      setError(e?.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="loading-page">
        <Loader2 size={28} className="spinner" />
        <span>Loading registry...</span>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Stats Dashboard */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.total_proposals}</div>
            <div className="stat-label">Total Proposals</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.evaluated}</div>
            <div className="stat-label">Evaluated</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ background: 'linear-gradient(135deg, #34d399, #2dd4bf)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {stats.ready}
            </div>
            <div className="stat-label">Ready</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {stats.needs_work}
            </div>
            <div className="stat-label">Needs Work</div>
          </div>
          <div className="stat-card">
            <div className="stat-value" style={{ background: 'linear-gradient(135deg, #f87171, #ef4444)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              {stats.rejected}
            </div>
            <div className="stat-label">Rejected</div>
          </div>
        </div>
      )}

      {/* Registry Table */}
      <div className="card">
        <div className="card-header" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="icon-box">
              <List size={18} />
            </div>
            <h2>Proposal Registry</h2>
          </div>
          <button className="btn-secondary btn-sm" onClick={loadData}>
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="chain-warning" style={{ marginBottom: 16 }}>
            <AlertTriangle size={16} />
            {error}
          </div>
        )}

        {entries.length === 0 ? (
          <div className="empty-state">
            <BarChart3 size={48} style={{ opacity: 0.2 }} />
            <p>No proposals submitted yet</p>
            <p style={{ fontSize: 13 }}>Be the first to submit a contract for evaluation.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Title</th>
                  <th>Submitter</th>
                  <th>Score</th>
                  <th>Verdict</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="clickable-row"
                    onClick={() => onSelect(entry.id)}
                  >
                    <td className="mono">{entry.id}</td>
                    <td style={{ fontWeight: 500 }}>{entry.title}</td>
                    <td className="mono">{entry.submitter ? `${entry.submitter.slice(0, 6)}...${entry.submitter.slice(-4)}` : '—'}</td>
                    <td><ScoreBar score={entry.overall_score} /></td>
                    <td><VerdictBadge verdict={entry.verdict} /></td>
                    <td>
                      <ExternalLink size={14} style={{ color: 'var(--text-muted)' }} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
