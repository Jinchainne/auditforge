import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowLeft, Loader2, CheckCircle, XCircle, AlertTriangle,
  FileCode, Clock, User, Code2, Lightbulb, BarChart3, ExternalLink, Play,
  Scale, Gavel, ShieldAlert, ChevronRight
} from 'lucide-react';
import { getProposal, evaluateProposal, raiseDispute, settleProposal, getDisputeDeadline } from '../lib/auditforge';
import { EXPLORER_TX_URL } from '../lib/config';
import { useToast } from '../lib/toast';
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
  return React.createElement('span', {
    style: {
      background: colors?.bg, color: colors?.text, border: `1px solid ${colors?.border}`,
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 700,
    }
  }, label);
}

function StatusBadge({ status }: { status: string }) {
  const colors = STATUS_COLORS[status];
  const label = STATUS_LABELS[status] || status;
  return React.createElement('span', {
    style: {
      background: colors?.bg, color: colors?.text, border: `1px solid ${colors?.border}`,
      padding: '4px 10px', borderRadius: 6, fontSize: 11, fontWeight: 600,
    }
  }, label);
}

function RadarChart({ proposal }: { proposal: Proposal }) {
  const dims = SCORE_DIMENSIONS;
  const values = dims.map(d => (proposal[d.key as keyof Proposal] as number) / 20);
  const cx = 140, cy = 130, r = 90, n = dims.length;

  const polygonPoints = (f: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      return `${cx + r * f * Math.cos(a)},${cy + r * f * Math.sin(a)}`;
    }).join(' ');

  const dataPoints = values.map((v, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return `${cx + r * v * Math.cos(a)},${cy + r * v * Math.sin(a)}`;
  }).join(' ');

  return React.createElement('div', { className: 'radar-container' },
    React.createElement('svg', { className: 'radar-svg', viewBox: '0 0 280 260' },
      ...[0.25, 0.5, 0.75, 1].map(f =>
        React.createElement('polygon', { key: f, points: polygonPoints(f), fill: 'none', stroke: 'rgba(45,212,191,0.08)', strokeWidth: 1 })
      ),
      ...Array.from({ length: n }, (_, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        return React.createElement('line', { key: i, x1: cx, y1: cy, x2: cx + r * Math.cos(a), y2: cy + r * Math.sin(a), stroke: 'rgba(45,212,191,0.06)', strokeWidth: 1 });
      }),
      React.createElement('polygon', { points: dataPoints, fill: 'rgba(45,212,191,0.12)', stroke: 'var(--teal)', strokeWidth: 2, strokeLinejoin: 'round' }),
      ...values.map((v, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        return React.createElement('circle', { key: i, cx: cx + r * v * Math.cos(a), cy: cy + r * v * Math.sin(a), r: 3.5, fill: 'var(--teal)', stroke: 'var(--bg-card)', strokeWidth: 2 });
      }),
      ...dims.map((d, i) => {
        const a = (Math.PI * 2 * i) / n - Math.PI / 2;
        return React.createElement('text', { key: i, x: cx + (r + 24) * Math.cos(a), y: cy + (r + 24) * Math.sin(a), textAnchor: 'middle', dominantBaseline: 'middle', fontSize: 10, fontWeight: 500, fill: 'var(--text-secondary)' },
          `${d.icon} ${d.label}`
        );
      })
    )
  );
}

function ScoreBarFull({ label, score, max = 20 }: { label: string; score: number; max?: number }) {
  const pct = (score / max) * 100;
  const color = pct >= 70 ? 'var(--green)' : pct >= 40 ? 'var(--amber)' : 'var(--red)';
  return React.createElement('div', { className: 'score-bar-container' },
    React.createElement('div', { className: 'score-bar-label' },
      React.createElement('span', null, label),
      React.createElement('span', { className: 'score-value', style: { color } }, `${score}/${max}`),
    ),
    React.createElement('div', { className: 'score-bar' },
      React.createElement('div', { className: 'score-bar-fill', style: { width: `${pct}%`, background: color } }),
    ),
  );
}

function formatDate(ts: number): string {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleString();
}

function DisputeTimeline({ proposal }: { proposal: Proposal }) {
  const events = [];
  events.push({ label: 'Submitted', time: proposal.submitted_at, done: true, icon: FileCode });
  if (proposal.evaluated_at) events.push({ label: `Evaluated (Score: ${proposal.total_score}/100)`, time: proposal.evaluated_at, done: true, icon: BarChart3 });
  if (proposal.dispute_round > 0) events.push({ label: `Disputed (Round ${proposal.dispute_round})`, time: proposal.last_disputed_at, done: true, icon: Gavel, detail: proposal.dispute_reason });
  if (proposal.status === 'settled') events.push({ label: 'Settled (Final)', time: 0, done: true, icon: Scale });
  else if (proposal.status === 'evaluated') events.push({ label: 'Pending Settlement', time: 0, done: false, icon: Clock });

  return React.createElement('div', { className: 'timeline' },
    ...events.map((ev, i) =>
      React.createElement('div', { key: i, className: 'timeline-item' },
        React.createElement('div', { className: `timeline-dot ${ev.done ? 'completed' : 'active'}` }),
        React.createElement('div', { className: 'timeline-content' },
          React.createElement('h4', null,
            React.createElement(ev.icon, { size: 12, style: { display: 'inline', verticalAlign: -1, marginRight: 6 } }),
            ev.label
          ),
          ev.detail && React.createElement('p', { style: { fontStyle: 'italic', marginTop: 4 } }, `"${ev.detail}"`),
          ev.time > 0 && React.createElement('div', { className: 'time' }, formatDate(ev.time)),
        )
      )
    )
  );
}

export function ProposalDetail({ proposalId, wallet, onBack }: Props) {
  const { toast } = useToast();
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
    try {
      const [data, dl] = await Promise.all([getProposal(pid), getDisputeDeadline(pid)]);
      setProposal(data);
      setDeadline(dl);
    } catch (e: any) {
      setError(e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [pid]);

  useEffect(() => { loadProposal(); }, [loadProposal]);

  const doAction = async (fn: () => Promise<string>, label: string) => {
    if (!wallet.connected || !wallet.account) return;
    setActing(true); setError(''); setTxHash('');
    try {
      const hash = await fn();
      setTxHash(hash);
      toast('success', `${label} submitted!`);
      setTimeout(loadProposal, 8000);
    } catch (e: any) {
      setError(e?.message || `${label} failed`);
      toast('error', e?.message || `${label} failed`);
    } finally {
      setActing(false);
    }
  };

  if (loading) return React.createElement('div', { className: 'loading-page' },
    React.createElement(Loader2, { size: 24, className: 'spinner' }),
    React.createElement('span', null, 'Loading proposal...'),
  );

  if (!proposal) return React.createElement('div', null,
    React.createElement('button', { className: 'back-btn', onClick: onBack }, React.createElement(ArrowLeft, { size: 12 }), ' Back'),
    React.createElement('div', { className: 'empty-state' },
      React.createElement(FileCode, { size: 40, style: { opacity: 0.2 } }),
      React.createElement('p', null, 'Proposal not found'),
    ),
  );

  const isSubmitter = wallet.connected && wallet.account && proposal.submitter.toLowerCase() === wallet.account.toLowerCase();
  const canEvaluate = proposal.status === 'pending' || proposal.status === 'disputed';
  const canDispute = proposal.status === 'evaluated' && isSubmitter;
  const canSettle = proposal.status === 'evaluated' || proposal.status === 'disputed';

  return React.createElement('div', { className: 'fade-in' },
    React.createElement('button', { className: 'back-btn', onClick: onBack },
      React.createElement(ArrowLeft, { size: 12 }), ' Back to Registry'
    ),

    /* Header */
    React.createElement('div', { className: 'detail-header' },
      React.createElement('div', null,
        React.createElement('h1', { className: 'detail-title' }, proposal.title),
        React.createElement('div', { className: 'detail-meta' },
          React.createElement('span', { className: 'meta-item' },
            React.createElement(User, { size: 12, className: 'icon' }),
            React.createElement('span', { className: 'mono', style: { fontFamily: 'var(--font-mono)', fontSize: 12 } },
              proposal.submitter ? `${proposal.submitter.slice(0, 8)}...${proposal.submitter.slice(-6)}` : 'Unknown'
            ),
          ),
          React.createElement('span', { className: 'meta-item' },
            React.createElement(Clock, { size: 12, className: 'icon' }),
            formatDate(proposal.submitted_at),
          ),
          proposal.code_url && React.createElement('a', { href: proposal.code_url, target: '_blank', rel: 'noopener noreferrer', className: 'meta-item', style: { color: 'var(--teal)', textDecoration: 'none' } },
            React.createElement(Code2, { size: 12 }), ' Source', React.createElement(ExternalLink, { size: 10 }),
          ),
        ),
      ),
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
        React.createElement(StatusBadge, { status: proposal.status }),
        React.createElement(VerdictBadge, { verdict: proposal.verdict }),
      ),
    ),

    /* Action buttons */
    React.createElement('div', { style: { display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' } },
      canEvaluate && wallet.connected && React.createElement('button', {
        className: 'btn-primary btn-sm', disabled: acting,
        onClick: () => doAction(() => evaluateProposal(wallet.account!, pid), 'Evaluation'),
      }, acting ? React.createElement(Loader2, { size: 12, className: 'spinner' }) : React.createElement(Play, { size: 12 }),
        proposal.status === 'disputed' ? 'Re-evaluate' : 'Run Evaluation'
      ),
      canDispute && React.createElement('button', {
        className: 'btn-secondary btn-sm',
        onClick: () => setShowDisputeForm(!showDisputeForm),
      }, React.createElement(Gavel, { size: 12 }), ' Dispute'),
      canSettle && wallet.connected && React.createElement('button', {
        className: 'btn-ghost btn-sm', disabled: acting,
        onClick: () => doAction(() => settleProposal(wallet.account!, pid), 'Settle'),
      }, React.createElement(Scale, { size: 12 }), ' Settle'),
    ),

    /* Dispute form */
    showDisputeForm && React.createElement('div', { className: 'card', style: { marginBottom: 16, borderColor: 'rgba(251,191,36,0.2)' } },
      React.createElement('h3', { style: { fontSize: 13, fontWeight: 600, color: 'var(--amber)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 } },
        React.createElement(ShieldAlert, { size: 14 }), 'Raise Dispute'
      ),
      React.createElement('p', { style: { fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 } },
        `Round ${proposal.dispute_round}/3 · Window closes: ${formatDate(deadline)}`
      ),
      React.createElement('textarea', { className: 'form-textarea', value: disputeReason, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setDisputeReason(e.target.value), placeholder: 'Explain why the evaluation was unfair...', rows: 3, style: { marginBottom: 10 } }),
      React.createElement('div', { style: { display: 'flex', gap: 8 } },
        React.createElement('button', {
          className: 'btn-primary btn-sm', disabled: acting || !disputeReason.trim(),
          onClick: () => doAction(() => raiseDispute(wallet.account!, pid, disputeReason.trim()), 'Dispute').then(() => { setShowDisputeForm(false); setDisputeReason(''); }),
        }, React.createElement(Gavel, { size: 12 }), ' Submit Dispute'),
        React.createElement('button', { className: 'btn-ghost btn-sm', onClick: () => setShowDisputeForm(false) }, 'Cancel'),
      ),
    ),

    /* Dispute reason */
    proposal.dispute_reason && React.createElement('div', { className: 'reasoning-box', style: { borderColor: 'rgba(251,191,36,0.15)', marginBottom: 16 } },
      React.createElement('h3', { style: { color: 'var(--amber)' } },
        React.createElement(Gavel, { size: 14 }), ` Dispute (Round ${proposal.dispute_round})`
      ),
      React.createElement('p', null, proposal.dispute_reason),
    ),

    /* Two-column: Description + Timeline */
    React.createElement('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 } },
      /* Description */
      React.createElement('div', { className: 'card' },
        React.createElement('h3', { style: { fontSize: 13, fontWeight: 600, color: 'var(--text-accent)', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 } },
          React.createElement(FileCode, { size: 14 }), ' Description'
        ),
        React.createElement('p', { style: { fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' } }, proposal.description),
        proposal.use_case && React.createElement('div', { style: { marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' } },
          React.createElement('h4', { style: { fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.05em' } }, 'Use Case'),
          React.createElement('p', { style: { fontSize: 13, lineHeight: 1.7, color: 'var(--text-secondary)', whiteSpace: 'pre-wrap' } }, proposal.use_case),
        ),
      ),

      /* Timeline */
      React.createElement('div', { className: 'card' },
        React.createElement('h3', { style: { fontSize: 13, fontWeight: 600, color: 'var(--text-accent)', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 } },
          React.createElement(Clock, { size: 14 }), ' Lifecycle'
        ),
        React.createElement(DisputeTimeline, { proposal }),
      ),
    ),

    /* Evaluation Results */
    proposal.verdict && React.createElement(React.Fragment, null,
      React.createElement('div', { className: 'card', style: { marginBottom: 16 } },
        React.createElement('div', { className: 'card-header' },
          React.createElement('div', { className: 'icon-box' }, React.createElement(BarChart3, { size: 16 })),
          React.createElement('h2', null, 'Evaluation Results'),
          proposal.eval_count > 1 && React.createElement('span', { style: { fontSize: 11, color: 'var(--text-muted)', marginLeft: 6 } }, `#${proposal.eval_count}`),
        ),
        React.createElement('div', { className: 'scores-grid' },
          React.createElement('div', null,
            React.createElement(RadarChart, { proposal }),
            React.createElement('div', { className: 'overall-score' },
              React.createElement('div', { className: 'big-number' }, proposal.total_score),
              React.createElement('div', { className: 'label' }, 'Total / 100'),
            ),
          ),
          React.createElement('div', { style: { display: 'flex', flexDirection: 'column', justifyContent: 'center' } },
            ...SCORE_DIMENSIONS.map(d =>
              React.createElement(ScoreBarFull, { key: d.key, label: `${d.icon} ${d.label}`, score: proposal[d.key as keyof Proposal] as number })
            ),
          ),
        ),
      ),

      proposal.reasoning && React.createElement('div', { className: 'reasoning-box' },
        React.createElement('h3', null, React.createElement(Lightbulb, { size: 14 }), ' AI Reasoning'),
        React.createElement('p', null, proposal.reasoning),
      ),

      proposal.improvement_notes && React.createElement('div', { className: 'reasoning-box', style: { borderColor: 'rgba(45,212,191,0.1)' } },
        React.createElement('h3', { style: { color: 'var(--cyan)' } }, React.createElement(Code2, { size: 14 }), ' Suggested Improvements'),
        React.createElement('p', null, proposal.improvement_notes),
      ),
    ),

    /* Not evaluated */
    !proposal.verdict && proposal.status === 'pending' && React.createElement('div', { className: 'card', style: { textAlign: 'center', padding: '36px 20px' } },
      React.createElement(BarChart3, { size: 36, style: { color: 'var(--text-muted)', opacity: 0.2, marginBottom: 12 } }),
      React.createElement('p', { style: { color: 'var(--text-secondary)', fontSize: 14 } }, 'Awaiting evaluation'),
      React.createElement('p', { style: { color: 'var(--text-muted)', fontSize: 12, marginTop: 4 } }, wallet.connected ? 'Click "Run Evaluation" above.' : 'Connect wallet to trigger evaluation.'),
    ),

    /* TX / Error */
    txHash && React.createElement('div', { className: 'tx-status tx-success', style: { marginTop: 12 } },
      React.createElement(CheckCircle, { size: 14 }), ' TX: ',
      React.createElement('a', { href: EXPLORER_TX_URL(txHash), target: '_blank', style: { color: 'var(--teal)' } }, txHash.slice(0, 16) + '...'),
    ),
    error && React.createElement('div', { className: 'tx-status tx-error', style: { marginTop: 12 } },
      React.createElement(XCircle, { size: 14 }), ' ', error
    ),
  );
}
