import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Loader2, CheckCircle, XCircle, AlertTriangle,
  FileCode, Clock, User, Code2, Lightbulb, BarChart3, ExternalLink, Play,
  Scale, Gavel, ShieldAlert
} from 'lucide-react';
import { getProposal, evaluateProposal, raiseDispute, settleProposal, getDisputeDeadline } from '../lib/auditforge';
import { EXPLORER_TX_URL } from '../lib/config';
import type { Proposal } from '../lib/types';
import { SCORE_DIMENSIONS, VERDICT_LABELS, VERDICT_COLORS, STATUS_LABELS, STATUS_COLORS } from '../lib/types';
import type { WalletState } from '../lib/useWallet';

interface Props {
  proposalId: string;
  wallet: WalletState;
  onBack: () => void;
}

function VerdictBadge({ verdict }: { verdict: string }) {
  if (!verdict) return null;
  const colors = VERDICT_COLORS[verdict];
  const label = VERDICT_LABELS[verdict] || verdict;
  const icon =
    verdict === 'ready' ? <CheckCircle size={14} /> :
    verdict === 'needs_work' ? <AlertTriangle size={14} /> :
    <XCircle size={14} />;
  return (
    <span
      className="verdict-badge"
      style={{
        background: colors?.bg || '#1e293b',
        color: colors?.text || '#94a3b8',
        border: `1px solid ${colors?.border || '#475569'}`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 14px',
        borderRadius: 6,
        fontSize: 13,
        fontWeight: 600,
      }}
    >
      {icon} {label}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status];
  const label = STATUS_LABELS[status] || status;
  return (
    <span
      style={{
        background: colors?.bg || '#1e293b',
        color: colors?.text || '#94a3b8',
        border: `1px solid ${colors?.border || '#475569'}`,
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 6,
        fontSize: 12,
        fontWeight: 500,
      }}
    >
      {label}
    </span>
  );
}

/** SVG Radar chart for 5-dimension scores (each 0-20) */
function RadarChart({ proposal }: { proposal: Proposal }) {
  const dims = SCORE_DIMENSIONS;
  const values = dims.map((d) => proposal[d.key as keyof Proposal] as number / 20);

  const cx = 150, cy = 140, r = 100;
  const n = dims.length;

  const polygonPoints = (factor: number) => {
    return Array.from({ length: n }, (_, i) => {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const x = cx + r * factor * Math.cos(angle);
      const y = cy + r * factor * Math.sin(angle);
      return `${x},${y}`;
    }).join(' ');
  };

  const dataPoints = values.map((v, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const x = cx + r * v * Math.cos(angle);
    const y = cy + r * v * Math.sin(angle);
    return `${x},${y}`;
  }).join(' ');

  const labelPositions = dims.map((_, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return {
      x: cx + (r + 28) * Math.cos(angle),
      y: cy + (r + 28) * Math.sin(angle),
    };
  });

  return (
    <div className="radar-container">
      <svg className="radar-svg" viewBox="0 0 300 280">
        {[0.25, 0.5, 0.75, 1.0].map((f) => (
          <polygon key={f} points={polygonPoints(f)} fill="none" stroke="rgba(45, 212, 191, 0.1)" strokeWidth="1" />
        ))}
        {Array.from({ length: n }, (_, i) => {
          const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
          return (
            <line key={i} x1={cx} y1={cy}
              x2={cx + r * Math.cos(angle)} y2={cy + r * Math.sin(angle)}
              stroke="rgba(45, 212, 191, 0.08)" strokeWidth="1" />
          );
        })}
        <polygon points={dataPoints} fill="rgba(45, 212, 191, 0.15)" stroke="var(--teal)" strokeWidth="2" strokeLinejoin="round" />
        {values.map((v, i) => {
          const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
          return (
            <circle key={i}
              cx={cx + r * v * Math.cos(angle)} cy={cy + r * v * Math.sin(angle)}
              r="4" fill="var(--teal)" stroke="var(--bg-card)" strokeWidth="2" />
          );
        })}
        {dims.map((d, i) => (
          <text key={i} x={labelPositions[i].x} y={labelPositions[i].y}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="11" fontWeight="500" fill="var(--text-secondary)">
            {d.icon} {d.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

function ScoreBarFull({ label, score, max = 20 }: { label: string; score: number; max?: number }) {
  const pct = (score / max) * 100;
  const color = pct >= 70 ? 'var(--green)' : pct >= 40 ? 'var(--amber)' : 'var(--red)';
  return (
    <div className="score-bar-container">
      <div className="score-bar-label">
        <span>{label}</span>
        <span className="score-value" style={{ color }}>{score}/{max}</span>
      </div>
      <div className="score-bar">
        <div className="score-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleString();
}

export function ProposalDetail({ proposalId, wallet, onBack }: Props) {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');
  const [disputeReason, setDisputeReason] = useState('');
  const [showDisputeForm, setShowDisputeForm] = useState(false);
  const [deadline, setDeadline] = useState(0);

  const pid = Number(proposalId);

  const loadProposal = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [data, dl] = await Promise.all([
        getProposal(pid),
        getDisputeDeadline(pid),
      ]);
      setProposal(data);
      setDeadline(dl);
    } catch (e: any) {
      setError(e?.message || 'Failed to load proposal');
    } finally {
      setLoading(false);
    }
  }, [pid]);

  useEffect(() => {
    loadProposal();
  }, [loadProposal]);

  const handleEvaluate = async () => {
    if (!wallet.connected || !wallet.account) return;
    setActing(true);
    setError('');
    setTxHash('');
    try {
      const hash = await evaluateProposal(wallet.account, pid);
      setTxHash(hash);
      setTimeout(loadProposal, 8000);
    } catch (e: any) {
      setError(e?.message || 'Evaluation failed');
    } finally {
      setActing(false);
    }
  };

  const handleDispute = async () => {
    if (!wallet.connected || !wallet.account || !disputeReason.trim()) return;
    setActing(true);
    setError('');
    setTxHash('');
    try {
      const hash = await raiseDispute(wallet.account, pid, disputeReason.trim());
      setTxHash(hash);
      setShowDisputeForm(false);
      setDisputeReason('');
      setTimeout(loadProposal, 8000);
    } catch (e: any) {
      setError(e?.message || 'Dispute failed');
    } finally {
      setActing(false);
    }
  };

  const handleSettle = async () => {
    if (!wallet.connected || !wallet.account) return;
    setActing(true);
    setError('');
    setTxHash('');
    try {
      const hash = await settleProposal(wallet.account, pid);
      setTxHash(hash);
      setTimeout(loadProposal, 8000);
    } catch (e: any) {
      setError(e?.message || 'Settle failed');
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-page">
        <Loader2 size={28} className="spinner" />
        <span>Loading proposal...</span>
      </div>
    );
  }

  if (!proposal) {
    return (
      <div>
        <button className="back-btn" onClick={onBack}>
          <ArrowLeft size={14} /> Back to Registry
        </button>
        <div className="empty-state">
          <FileCode size={48} style={{ opacity: 0.2 }} />
          <p>Proposal not found</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>ID: {proposalId}</p>
        </div>
      </div>
    );
  }

  const isSubmitter = wallet.connected && wallet.account &&
    proposal.submitter.toLowerCase() === wallet.account.toLowerCase();

  const canEvaluate = proposal.status === 'pending' || proposal.status === 'disputed';
  const canDispute = proposal.status === 'evaluated' && isSubmitter;
  const canSettle = (proposal.status === 'evaluated' || proposal.status === 'disputed');

  return (
    <div className="fade-in">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft size={14} /> Back to Registry
      </button>

      {/* Header */}
      <div className="detail-header">
        <div>
          <h1 className="detail-title">{proposal.title}</h1>
          <div className="detail-meta">
            <span className="meta-item">
              <User size={14} className="icon" />
              <span className="mono" style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}>
                {proposal.submitter ? `${proposal.submitter.slice(0, 8)}...${proposal.submitter.slice(-6)}` : 'Unknown'}
              </span>
            </span>
            <span className="meta-item">
              <Clock size={14} className="icon" />
              {formatDate(proposal.submitted_at)}
            </span>
            {proposal.code_url && (
              <a href={proposal.code_url} target="_blank" rel="noopener noreferrer"
                className="meta-item" style={{ color: 'var(--teal)', textDecoration: 'none' }}>
                <Code2 size={14} /> View Source <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <StatusBadge status={proposal.status} />
          <VerdictBadge verdict={proposal.verdict} />
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        {canEvaluate && wallet.connected && (
          <button className="btn-primary btn-sm" onClick={handleEvaluate} disabled={acting}>
            {acting ? <Loader2 size={14} className="spinner" /> : <Play size={14} />}
            {proposal.status === 'disputed' ? 'Re-evaluate' : 'Run Evaluation'}
          </button>
        )}
        {canDispute && (
          <button className="btn-secondary btn-sm" onClick={() => setShowDisputeForm(!showDisputeForm)} disabled={acting}>
            <Gavel size={14} /> Dispute
          </button>
        )}
        {canSettle && wallet.connected && (
          <button className="btn-secondary btn-sm" onClick={handleSettle} disabled={acting}>
            <Scale size={14} /> Settle
          </button>
        )}
      </div>

      {/* Dispute form */}
      {showDisputeForm && (
        <div className="card" style={{ marginBottom: 20, borderColor: 'rgba(251, 191, 36, 0.3)' }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--amber)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={16} /> Raise Dispute
          </h3>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
            Explain why you believe the evaluation was unfair. Dispute round: {proposal.dispute_round}/3
            {deadline > 0 && <> · Window closes: {formatDate(deadline)}</>}
          </p>
          <textarea
            className="form-textarea"
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Describe why the score is unfair and what the AI missed..."
            rows={3}
            style={{ marginBottom: 12 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn-primary btn-sm" onClick={handleDispute} disabled={acting || !disputeReason.trim()}>
              {acting ? <Loader2 size={14} className="spinner" /> : <Gavel size={14} />}
              Submit Dispute
            </button>
            <button className="btn-secondary btn-sm" onClick={() => setShowDisputeForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Dispute info */}
      {proposal.dispute_reason && (
        <div className="reasoning-box" style={{ borderColor: 'rgba(251, 191, 36, 0.2)', marginBottom: 20 }}>
          <h3 style={{ color: 'var(--amber)' }}>
            <Gavel size={16} /> Dispute (Round {proposal.dispute_round})
          </h3>
          <p>{proposal.dispute_reason}</p>
        </div>
      )}

      {/* Description */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-accent)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileCode size={16} /> Description
        </h3>
        <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
          {proposal.description}
        </p>
        {proposal.use_case && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <h4 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Use Case
            </h4>
            <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' }}>
              {proposal.use_case}
            </p>
          </div>
        )}
      </div>

      {/* Evaluation Results */}
      {proposal.verdict && (
        <>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <div className="icon-box"><BarChart3 size={18} /></div>
              <h2>Evaluation Results</h2>
              {proposal.eval_count > 1 && (
                <span style={{ fontSize: 12, color: 'var(--text-muted)', marginLeft: 8 }}>
                  (Eval #{proposal.eval_count})
                </span>
              )}
            </div>

            <div className="scores-grid">
              <div>
                <RadarChart proposal={proposal} />
                <div className="overall-score">
                  <div className="big-number">{proposal.total_score}</div>
                  <div className="label">Total Score / 100</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                {SCORE_DIMENSIONS.map((d) => (
                  <ScoreBarFull
                    key={d.key}
                    label={`${d.icon} ${d.label}`}
                    score={proposal[d.key as keyof Proposal] as number}
                    max={20}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Reasoning */}
          {proposal.reasoning && (
            <div className="reasoning-box">
              <h3><Lightbulb size={16} /> AI Reasoning</h3>
              <p>{proposal.reasoning}</p>
            </div>
          )}

          {/* Improvements */}
          {proposal.improvement_notes && (
            <div className="reasoning-box" style={{ borderColor: 'rgba(45, 212, 191, 0.15)' }}>
              <h3 style={{ color: 'var(--cyan)' }}><Code2 size={16} /> Suggested Improvements</h3>
              <p>{proposal.improvement_notes}</p>
            </div>
          )}
        </>
      )}

      {/* Not evaluated yet */}
      {!proposal.verdict && proposal.status === 'pending' && (
        <div className="card" style={{ textAlign: 'center', padding: '40px 24px' }}>
          <BarChart3 size={40} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: 16 }} />
          <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>
            This proposal hasn't been evaluated yet.
          </p>
          {wallet.connected ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 8 }}>
              Click "Run Evaluation" above to trigger AI analysis.
            </p>
          ) : (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 8 }}>
              Connect your wallet to trigger an evaluation.
            </p>
          )}
        </div>
      )}

      {/* TX Status */}
      {txHash && (
        <div className="tx-status tx-success" style={{ marginTop: 16 }}>
          <CheckCircle size={16} />
          Transaction submitted!{' '}
          <a href={EXPLORER_TX_URL(txHash)} target="_blank" rel="noopener noreferrer"
            style={{ color: 'var(--teal)', textDecoration: 'underline' }}>
            View on Explorer
          </a>
        </div>
      )}

      {error && (
        <div className="tx-status tx-error" style={{ marginTop: 16 }}>
          <XCircle size={16} /> {error}
        </div>
      )}
    </div>
  );
}
