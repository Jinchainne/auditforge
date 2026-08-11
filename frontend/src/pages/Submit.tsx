import React, { useState } from 'react';
import { Send, FileCode, Loader2, CheckCircle, AlertCircle, Zap, ChevronDown } from 'lucide-react';
import { submitProposal } from '../lib/auditforge';
import { EXPLORER_TX_URL } from '../lib/config';
import { useToast } from '../lib/toast';
import { SAMPLE_PROPOSALS } from '../lib/sampleData';
import type { WalletState } from '../lib/useWallet';

interface Props {
  wallet: WalletState;
  onSubmitted: () => void;
}

export function Submit({ wallet, onSubmitted }: Props) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [codeUrl, setCodeUrl] = useState('');
  const [useCase, setUseCase] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [submittedTitle, setSubmittedTitle] = useState('');
  const [error, setError] = useState('');

  const canSubmit = title.trim() && description.trim() && codeUrl.trim() && wallet.connected;

  const fillSample = (idx: number) => {
    const s = SAMPLE_PROPOSALS[idx];
    if (!s) return;
    setTitle(s.title);
    setDescription(s.description);
    setCodeUrl(s.code_url);
    setUseCase(s.use_case);
    toast('info', `Loaded: ${s.title}`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !wallet.account) return;
    setSubmitting(true);
    setError('');
    setTxHash('');
    try {
      const hash = await submitProposal(wallet.account, title.trim(), description.trim(), codeUrl.trim(), useCase.trim());
      setTxHash(hash);
      setSubmittedTitle(title.trim());
      toast('success', `Proposal submitted! TX: ${hash.slice(0, 16)}...`);
      // Auto-navigate to registry after 3 seconds
      setTimeout(() => onSubmitted(), 3000);
    } catch (e: any) {
      setError(e?.message || 'Transaction failed');
      toast('error', e?.message || 'Transaction failed');
    } finally {
      setSubmitting(false);
    }
  };

  return React.createElement('div', { className: 'fade-in' },
    /* Quick Fill */
    React.createElement('div', { className: 'quick-fill' },
      React.createElement(Zap, { size: 14, style: { color: 'var(--amber)' } }),
      React.createElement('select', {
        onChange: (e: React.ChangeEvent<HTMLSelectElement>) => { if (e.target.value) fillSample(Number(e.target.value)); e.target.value = ''; },
        defaultValue: '',
      },
        React.createElement('option', { value: '', disabled: true }, 'Quick Fill — Load sample proposal...'),
        ...SAMPLE_PROPOSALS.map((s, i) =>
          React.createElement('option', { key: i, value: i }, s.title)
        )
      ),
    ),

    React.createElement('div', { className: 'card' },
      React.createElement('div', { className: 'card-header' },
        React.createElement('div', { className: 'icon-box' }, React.createElement(FileCode, { size: 16 })),
        React.createElement('h2', null, 'Submit Contract for Evaluation'),
      ),

      React.createElement('p', { style: { color: 'var(--text-secondary)', marginBottom: 20, fontSize: 13, lineHeight: 1.6 } },
        'Submit your GenLayer intelligent contract for AI-powered evaluation. Scored across 5 dimensions: consensus pattern, non-determinism, state design, security, and innovation.'
      ),

      !wallet.connected && React.createElement('div', { className: 'chain-warning', style: { marginBottom: 16 } },
        React.createElement(AlertCircle, { size: 14 }), 'Connect your wallet to submit proposals.'
      ),

      React.createElement('form', { onSubmit: handleSubmit },
        React.createElement('div', { className: 'form-group' },
          React.createElement('label', { className: 'form-label' }, 'Contract Title'),
          React.createElement('input', { className: 'form-input', type: 'text', value: title, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value), placeholder: 'e.g., Decentralized Escrow Contract', maxLength: 120 }),
          React.createElement('div', { className: 'form-hint' }, 'A descriptive name for your intelligent contract'),
        ),
        React.createElement('div', { className: 'form-group' },
          React.createElement('label', { className: 'form-label' }, 'Description'),
          React.createElement('textarea', { className: 'form-textarea', value: description, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value), placeholder: 'Describe what your contract does, its main features, and design decisions...', rows: 4 }),
        ),
        React.createElement('div', { className: 'form-group' },
          React.createElement('label', { className: 'form-label' }, 'Code URL'),
          React.createElement('input', { className: 'form-input', type: 'url', value: codeUrl, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCodeUrl(e.target.value), placeholder: 'https://github.com/user/repo/blob/main/contract.py' }),
          React.createElement('div', { className: 'form-hint' }, 'Link to the contract source code (GitHub, Arweave, IPFS, etc.)'),
        ),
        React.createElement('div', { className: 'form-group' },
          React.createElement('label', { className: 'form-label' }, 'Use Case (optional)'),
          React.createElement('textarea', { className: 'form-textarea', value: useCase, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setUseCase(e.target.value), placeholder: 'Describe the intended use case and business logic...', rows: 3 }),
        ),

        React.createElement('button', { type: 'submit', className: 'btn-primary', disabled: !canSubmit || submitting },
          submitting
            ? React.createElement(React.Fragment, null, React.createElement(Loader2, { size: 14, className: 'spinner' }), ' Submitting...')
            : React.createElement(React.Fragment, null, React.createElement(Send, { size: 14 }), ' Submit for Evaluation')
        ),
      ),

      txHash && React.createElement('div', { className: 'card', style: { marginTop: 20, borderColor: 'rgba(52,211,153,0.3)', background: 'rgba(13,51,32,0.5)' } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 } },
          React.createElement(CheckCircle, { size: 20, style: { color: 'var(--green)' } }),
          React.createElement('span', { style: { fontSize: 16, fontWeight: 700, color: 'var(--green)' } }, 'Proposal Submitted Successfully!'),
        ),
        React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 } },
          React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between' } },
            React.createElement('span', { style: { color: 'var(--text-muted)' } }, 'Title'),
            React.createElement('span', { style: { color: 'var(--text-primary)', fontWeight: 500, maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, submittedTitle),
          ),
          React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between' } },
            React.createElement('span', { style: { color: 'var(--text-muted)' } }, 'Transaction'),
            React.createElement('a', { href: EXPLORER_TX_URL(txHash), target: '_blank', rel: 'noopener noreferrer', style: { color: 'var(--teal)', fontFamily: 'var(--font-mono)', fontSize: 12 } }, `${txHash.slice(0, 20)}...`),
          ),
          React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between' } },
            React.createElement('span', { style: { color: 'var(--text-muted)' } }, 'Status'),
            React.createElement('span', { style: { color: 'var(--amber)' } }, 'Pending evaluation'),
          ),
        ),
        React.createElement('div', { style: { display: 'flex', gap: 8, marginTop: 16 } },
          React.createElement('button', { className: 'btn-primary btn-sm', onClick: onSubmitted }, 'View Registry →'),
          React.createElement('a', { href: EXPLORER_TX_URL(txHash), target: '_blank', className: 'btn-ghost btn-sm', style: { textDecoration: 'none' } }, 'View on Explorer ↗'),
        ),
        React.createElement('p', { style: { fontSize: 11, color: 'var(--text-muted)', marginTop: 10 } }, 'Navigating to Registry in 3 seconds...'),
      ),

      error && React.createElement('div', { className: 'tx-status tx-error', style: { marginTop: 16 } },
        React.createElement(AlertCircle, { size: 14 }), error
      ),
    )
  );
}
