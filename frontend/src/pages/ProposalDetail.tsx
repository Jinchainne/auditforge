import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Loader2, CheckCircle, XCircle, AlertTriangle,
  FileCode, Clock, User, Code2, Lightbulb, BarChart3, ExternalLink, Play
} from 'lucide-react';
import { getProposal, evaluateProposal } from '../lib/auditforge';
import { EXPLORER_TX_URL } from '../lib/config';
import type { Proposal, Scores, Verdict } from '../lib/types';
import { SCORE_LABELS } from '../lib/types';
import type { WalletState } from '../lib/useWallet';

interface Props {
  proposalId: string;
  wallet: WalletState;
  onBack: () => void;
}

function VerdictBadge({ verdict }: { verdict?: Verdict }) {
  if (!verdict) return null;
  const cls =
    verdict === 'READY' ? 'verdict-ready' :
    verdict === 'NEEDS_WORK' ? 'verdict-needs-work' :
    'verdict-rejected';
  const icon =
    verdict === 'READY' ? <CheckCircle size={14} /> :
    verdict === 'NEEDS_WORK' ? <AlertTriangle size={14} /> :
    <XCircle size={14} />;
  const label =
    verdict === 'READY' ? 'Ready' :
    verdict === 'NEEDS_WORK' ? 'Needs Work' :
    'Rejected';
  return (
    <span className={`verdict-badge ${cls}`} style={{ fontSize: 14, padding: '6px 16px' }}>
      {icon} {label}
    </span>
  );
}

/** SVG Radar chart for 5-dimension scores */
function RadarChart({ scores }: { scores: Scores }) {
  const keys: (keyof Scores)[] = ['correctness', 'security', 'gas_efficiency', 'code_quality', 'documentation'];
  const labels = keys.map((k) => SCORE_LABELS[k]);
  const values = keys.map((k) => scores[k] / 100);

  const cx = 150, cy = 140, r = 100;
  const n = keys.length;

  // Generate polygon points for a given radius factor
  const polygonPoints = (factor: number) => {
    return Array.from({ length: n }, (_, i) => {
      const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
      const x = cx + r * factor * Math.cos(angle);
      const y = cy + r * factor * Math.sin(angle);
      return `${x},${y}`;
    }).join(' ');
  };

  // Data polygon
  const dataPoints = values.map((v, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const x = cx + r * v * Math.cos(angle);
    const y = cy + r * v * Math.sin(angle);
    return `${x},${y}`;
  }).join(' ');

  // Label positions
  const labelPositions = keys.map((_, i) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const x = cx + (r + 24) * Math.cos(angle);
    const y = cy + (r + 24) * Math.sin(angle);
    return { x, y };
  });

  return (
    <div className="radar-container">
      <svg className="radar-svg" viewBox="0 0 300 280">
        {/* Grid rings */}
        {[0.2, 0.4, 0.6, 0.8, 1.0].map((f) => (
          <polygon
            key={f}
            points={polygonPoints(f)}
            fill="none"
            stroke="rgba(45, 212, 191, 0.1)"
            strokeWidth="1"
          />
        ))}

        {/* Axis lines */}
        {Array.from({ length: n }, (_, i) => {
          const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={cx + r * Math.cos(angle)}
              y2={cy + r * Math.sin(angle)}
              stroke="rgba(45, 212, 191, 0.08)"
              strokeWidth="1"
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={dataPoints}
          fill="rgba(45, 212, 191, 0.15)"
          stroke="var(--teal)"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Data points */}
        {values.map((v, i) => {
          const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
          return (
            <circle
              key={i}
              cx={cx + r * v * Math.cos(angle)}
              cy={cy + r * v * Math.sin(angle)}
              r="4"
              fill="var(--teal)"
              stroke="var(--bg-card)"
              strokeWidth="2"
            />
          );
        })}

        {/* Labels */}
        {labels.map((label, i) => (
          <text
            key={i}
            x={labelPositions[i].x}
            y={labelPositions[i].y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize="11"
            fontWeight="500"
            fill="var(--text-secondary)"
          >
            {label}
          </text>
        ))}
      </svg>
    </div>
  );
}

/** Score bar for individual dimension */
function ScoreBarFull({ label, score }: { label: string; score: number }) {
  const color = score >= 70 ? 'var(--green)' : score >= 40 ? 'var(--amber)' : 'var(--red)';
  return (
    <div className="score-bar-container">
      <div className="score-bar-label">
        <span>{label}</span>
        <span className="score-value" style={{ color }}>{score}/100</span>
      </div>
      <div className="score-bar">
        <div className="score-bar-fill" style={{ width: `${score}%`, background: color }} />
      </div>
    </div>
  );
}

export function ProposalDetail({ proposalId, wallet, onBack }: Props) {
  const [proposal, setProposal] = useState<Proposal | null>(null);
  const [loading, setLoading] = useState(true);
  const [evaluating, setEvaluating] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');

  const loadProposal = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getProposal(proposalId);
      setProposal(data);
    } catch (e: any) {
      setError(e?.message || 'Failed to load proposal');
    } finally {
      setLoading(false);
    }
  }, [proposalId]);

  useEffect(() => {
    loadProposal();
  }, [loadProposal]);

  const handleEvaluate = async () => {
    if (!wallet.connected || !wallet.account) return;
    setEvaluating(true);
    setError('');
    setTxHash('');
    try {
      const hash = await evaluateProposal(wallet.account, proposalId);
      setTxHash(hash);
      // Reload after a delay for chain to process
      setTimeout(loadProposal, 6000);
    } catch (e: any) {
      setError(e?.message || 'Evaluation failed');
    } finally {
      setEvaluating(false);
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
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            ID: {proposalId}
          </p>
        </div>
      </div>
    );
  }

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
              {proposal.submitted_at || 'Unknown'}
            </span>
            {proposal.code_url && (
              <a
                href={proposal.code_url}
                target="_blank"
                rel="noopener noreferrer"
                className="meta-item"
                style={{ color: 'var(--teal)', textDecoration: 'none' }}
              >
                <Code2 size={14} />
                View Source
                <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <VerdictBadge verdict={proposal.verdict} />
          {!proposal.evaluated && wallet.connected && (
            <button className="btn-primary btn-sm" onClick={handleEvaluate} disabled={evaluating}>
              {evaluating ? (
                <>
                  <Loader2 size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                  Evaluating...
                </>
              ) : (
                <>
                  <Play size={14} />
                  Run Evaluation
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Description */}
      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-accent)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileCode size={16} />
          Description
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
      {proposal.evaluated && proposal.scores && (
        <>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header">
              <div className="icon-box">
                <BarChart3 size={18} />
              </div>
              <h2>Evaluation Results</h2>
            </div>

            <div className="scores-grid">
              {/* Radar Chart */}
              <div>
                <RadarChart scores={proposal.scores} />
                {proposal.overall_score != null && (
                  <div className="overall-score">
                    <div className="big-number">{proposal.overall_score}</div>
                    <div className="label">Overall Score</div>
                  </div>
                )}
              </div>

              {/* Score Bars */}
              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                {(Object.keys(SCORE_LABELS) as (keyof Scores)[]).map((key) => (
                  <ScoreBarFull
                    key={key}
                    label={SCORE_LABELS[key]}
                    score={proposal.scores![key]}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Reasoning */}
          {proposal.reasoning && (
            <div className="reasoning-box">
              <h3>
                <Lightbulb size={16} />
                AI Reasoning
              </h3>
              <p>{proposal.reasoning}</p>
            </div>
          )}

          {/* Improvements */}
          {proposal.improvements && (
            <div className="reasoning-box" style={{ borderColor: 'rgba(45, 212, 191, 0.15)' }}>
              <h3 style={{ color: 'var(--cyan)' }}>
                <Code2 size={16} />
                Suggested Improvements
              </h3>
              <p>{proposal.improvements}</p>
            </div>
          )}
        </>
      )}

      {/* Not evaluated yet */}
      {!proposal.evaluated && (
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
          Evaluation submitted!{' '}
          <a
            href={EXPLORER_TX_URL(txHash)}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--teal)', textDecoration: 'underline' }}
          >
            View on Explorer
          </a>
        </div>
      )}

      {error && (
        <div className="tx-status tx-error" style={{ marginTop: 16 }}>
          <XCircle size={16} />
          {error}
        </div>
      )}
    </div>
  );
}
