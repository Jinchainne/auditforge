import React, { useState, useEffect } from 'react';
import {
  Send, FileCode, Loader2, CheckCircle, AlertCircle, Zap,
  ChevronRight, ChevronLeft, Eye, Save, Download, Upload, Sparkles, Clock
} from 'lucide-react';
import { submitProposal } from '../lib/auditforge';
import { EXPLORER_TX_URL } from '../lib/config';
import { useToast } from '../lib/toast';
import { PROPOSAL_TEMPLATES, TEMPLATE_CATEGORIES } from '../lib/templates';
import { saveDraft, loadDraft, clearDraft, downloadJSON, exportProposals } from '../lib/persistence';
import type { WalletState } from '../lib/useWallet';

interface Props {
  wallet: WalletState;
  onSubmitted: () => void;
}

type WizardStep = 'template' | 'details' | 'preview';

export function Submit({ wallet, onSubmitted }: Props) {
  const { toast } = useToast();
  const [step, setStep] = useState<WizardStep>('template');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [codeUrl, setCodeUrl] = useState('');
  const [useCase, setUseCase] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [submittedTitle, setSubmittedTitle] = useState('');
  const [error, setError] = useState('');
  const [draftSaved, setDraftSaved] = useState(false);
  const [filterCategory, setFilterCategory] = useState('all');

  // Load draft on mount
  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setTitle(draft.title || '');
      setDescription(draft.description || '');
      setCodeUrl(draft.code_url || '');
      setUseCase(draft.use_case || '');
      setSelectedTemplate(draft.selectedTemplate || '');
      if (draft.title) setStep('details');
      toast('info', 'Draft restored from previous session');
    }
  }, []);

  // Auto-save draft
  useEffect(() => {
    if (title || description) {
      const timer = setTimeout(() => {
        saveDraft({ title, description, code_url: codeUrl, use_case: useCase, selectedTemplate, currentStep: step === 'template' ? 0 : step === 'details' ? 1 : 2 });
        setDraftSaved(true);
        setTimeout(() => setDraftSaved(false), 2000);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [title, description, codeUrl, useCase, selectedTemplate, step]);

  const selectTemplate = (id: string) => {
    const t = PROPOSAL_TEMPLATES.find(t => t.id === id);
    if (!t) return;
    setSelectedTemplate(id);
    setTitle(t.title);
    setDescription(t.desc);
    setCodeUrl(t.code_url);
    setUseCase(t.use_case);
    setStep('details');
    toast('info', `Template loaded: ${t.name}`);
  };

  const startBlank = () => {
    setSelectedTemplate('');
    setTitle(''); setDescription(''); setCodeUrl(''); setUseCase('');
    setStep('details');
  };

  const canProceedPreview = title.trim() && description.trim() && codeUrl.trim();
  const canSubmit = canProceedPreview && wallet.connected;

  const handleSubmit = async () => {
    if (!canSubmit || !wallet.account) return;
    setSubmitting(true); setError(''); setTxHash('');
    try {
      const hash = await submitProposal(wallet.account, title.trim(), description.trim(), codeUrl.trim(), useCase.trim());
      setTxHash(hash);
      setSubmittedTitle(title.trim());
      clearDraft();
      toast('success', `Proposal submitted! TX: ${hash.slice(0, 16)}...`);
      setTimeout(() => onSubmitted(), 4000);
    } catch (e: any) {
      const msg = e?.message || 'Transaction failed';
      setError(msg);
      toast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Health score (like GenFlow's flowHealth)
  const healthScore = (() => {
    let score = 0;
    if (title.trim().length > 5) score += 20;
    if (description.trim().length > 50) score += 25;
    if (description.trim().length > 200) score += 10;
    if (codeUrl.trim().startsWith('https://')) score += 20;
    if (useCase.trim().length > 20) score += 15;
    if (selectedTemplate) score += 10;
    return Math.min(100, score);
  })();
  const healthColor = healthScore >= 80 ? 'var(--green)' : healthScore >= 50 ? 'var(--amber)' : 'var(--red)';

  const stepNum = step === 'template' ? 0 : step === 'details' ? 1 : 2;

  // ---- STEP 1: Template Selection ----
  if (step === 'template') {
    const filtered = filterCategory === 'all' ? PROPOSAL_TEMPLATES : PROPOSAL_TEMPLATES.filter(t => t.category === filterCategory);
    return React.createElement('div', { className: 'fade-in' },
      /* Stepper */
      React.createElement('div', { className: 'stepper' },
        React.createElement('div', { className: 'stepper-step active' },
          React.createElement('span', { className: 'step-num' }, '1'),
          React.createElement('span', null, 'Choose Template'),
        ),
        React.createElement('div', { className: 'stepper-line' }),
        React.createElement('div', { className: 'stepper-step' },
          React.createElement('span', { className: 'step-num' }, '2'),
          React.createElement('span', null, 'Customize'),
        ),
        React.createElement('div', { className: 'stepper-line' }),
        React.createElement('div', { className: 'stepper-step' },
          React.createElement('span', { className: 'step-num' }, '3'),
          React.createElement('span', null, 'Preview & Submit'),
        ),
      ),

      React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
        React.createElement('h2', { style: { fontSize: 18, fontWeight: 700 } }, 'Choose a Template'),
        React.createElement('button', { className: 'btn-ghost', onClick: startBlank },
          React.createElement(Sparkles, { size: 14 }), ' Start Blank',
        ),
      ),

      /* Category filters */
      React.createElement('div', { className: 'filter-pills', style: { marginBottom: 16 } },
        React.createElement('button', { className: `filter-pill ${filterCategory === 'all' ? 'active' : ''}`, onClick: () => setFilterCategory('all') }, 'All'),
        ...TEMPLATE_CATEGORIES.map(c =>
          React.createElement('button', { key: c, className: `filter-pill ${filterCategory === c ? 'active' : ''}`, onClick: () => setFilterCategory(c) }, c)
        ),
      ),

      /* Template grid */
      React.createElement('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 } },
        ...filtered.map(t =>
          React.createElement('div', {
            key: t.id,
            className: 'card',
            style: { cursor: 'pointer', padding: 18 },
            onClick: () => selectTemplate(t.id),
          },
            React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 } },
              React.createElement('span', { style: { fontSize: 24 } }, t.icon),
              React.createElement('div', null,
                React.createElement('div', { style: { fontWeight: 700, fontSize: 14 } }, t.name),
                React.createElement('div', { style: { fontSize: 11, color: 'var(--text-muted)' } }, t.category),
              ),
            ),
            React.createElement('p', { style: { fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 10 } }, t.description),
            React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 4 } },
              ...t.healthHints.map((h, i) =>
                React.createElement('span', { key: i, style: { fontSize: 10, color: 'var(--teal)', background: 'var(--teal-50)', padding: '2px 6px', borderRadius: 4 } }, h)
              )
            ),
          )
        ),
      ),
    );
  }

  // ---- STEP 3: Preview ----
  if (step === 'preview') {
    const template = PROPOSAL_TEMPLATES.find(t => t.id === selectedTemplate);
    return React.createElement('div', { className: 'fade-in' },
      /* Stepper */
      React.createElement('div', { className: 'stepper' },
        React.createElement('div', { className: 'stepper-step done' },
          React.createElement('span', { className: 'step-num' }, '✓'),
          React.createElement('span', null, 'Template'),
        ),
        React.createElement('div', { className: 'stepper-line' }),
        React.createElement('div', { className: 'stepper-step done' },
          React.createElement('span', { className: 'step-num' }, '✓'),
          React.createElement('span', null, 'Customize'),
        ),
        React.createElement('div', { className: 'stepper-line' }),
        React.createElement('div', { className: 'stepper-step active' },
          React.createElement('span', { className: 'step-num' }, '3'),
          React.createElement('span', null, 'Preview'),
        ),
      ),

      React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 } },
        React.createElement('h2', { style: { fontSize: 18, fontWeight: 700 } }, 'Preview Proposal'),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
          React.createElement('span', { style: { fontSize: 12, color: 'var(--text-muted)' } }, 'Health'),
          React.createElement('div', { style: { width: 60, height: 6, background: 'var(--bg-input)', borderRadius: 3, overflow: 'hidden' } },
            React.createElement('div', { style: { width: `${healthScore}%`, height: '100%', borderRadius: 3, background: healthColor, transition: 'width 0.5s' } }),
          ),
          React.createElement('span', { style: { fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: healthColor } }, `${healthScore}%`),
        ),
      ),

      /* Preview card */
      React.createElement('div', { className: 'card', style: { marginBottom: 16 } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 } },
          template && React.createElement('span', { style: { fontSize: 20 } }, template.icon),
          React.createElement('h3', { style: { fontSize: 16, fontWeight: 700 } }, title),
        ),
        React.createElement('div', { style: { display: 'grid', gap: 12 } },
          React.createElement('div', null,
            React.createElement('div', { style: { fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 } }, 'Description'),
            React.createElement('p', { style: { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' } }, description),
          ),
          React.createElement('div', null,
            React.createElement('div', { style: { fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 } }, 'Code URL'),
            React.createElement('a', { href: codeUrl, target: '_blank', style: { fontSize: 12, color: 'var(--teal)', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' } }, codeUrl),
          ),
          useCase && React.createElement('div', null,
            React.createElement('div', { style: { fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 } }, 'Use Case'),
            React.createElement('p', { style: { fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 } }, useCase),
          ),
        ),
      ),

      /* Health hints */
      healthScore < 80 && React.createElement('div', { className: 'card', style: { marginBottom: 16, borderColor: 'rgba(251,191,36,0.2)', padding: 14 } },
        React.createElement('div', { style: { fontSize: 12, fontWeight: 600, color: 'var(--amber)', marginBottom: 8 } }, '💡 Suggestions to improve health score:'),
        !title.trim() && React.createElement('p', { style: { fontSize: 12, color: 'var(--text-secondary)' } }, '• Add a descriptive title'),
        description.trim().length < 50 && React.createElement('p', { style: { fontSize: 12, color: 'var(--text-secondary)' } }, '• Add a detailed description (50+ chars)'),
        !useCase.trim() && React.createElement('p', { style: { fontSize: 12, color: 'var(--text-secondary)' } }, '• Describe the use case'),
        !codeUrl.startsWith('https://') && React.createElement('p', { style: { fontSize: 12, color: 'var(--text-secondary)' } }, '• Use an HTTPS URL for code'),
      ),

      /* Actions */
      React.createElement('div', { style: { display: 'flex', gap: 10 } },
        React.createElement('button', { className: 'btn-ghost', onClick: () => setStep('details') },
          React.createElement(ChevronLeft, { size: 14 }), ' Back',
        ),
        React.createElement('button', { className: 'btn-primary', onClick: handleSubmit, disabled: !canSubmit || submitting },
          submitting
            ? React.createElement(React.Fragment, null, React.createElement(Loader2, { size: 14, className: 'spinner' }), ' Submitting...')
            : React.createElement(React.Fragment, null, React.createElement(Send, { size: 14 }), ' Submit for Evaluation'),
        ),
      ),

      /* Success card */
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
            React.createElement('a', { href: EXPLORER_TX_URL(txHash), target: '_blank', style: { color: 'var(--teal)', fontFamily: 'var(--font-mono)', fontSize: 12 } }, `${txHash.slice(0, 20)}...`),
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
        React.createElement('p', { style: { fontSize: 11, color: 'var(--text-muted)', marginTop: 10 } }, 'Navigating to Registry in 4 seconds...'),
      ),

      error && React.createElement('div', { className: 'tx-status tx-error', style: { marginTop: 16 } },
        React.createElement(AlertCircle, { size: 14 }), ' ', error,
        error.includes('rate limit') && React.createElement('button', { className: 'btn-ghost btn-sm', onClick: handleSubmit, style: { marginLeft: 10 } }, 'Retry'),
      ),
    );
  }

  // ---- STEP 2: Details Form ----
  return React.createElement('div', { className: 'fade-in' },
    /* Stepper */
    React.createElement('div', { className: 'stepper' },
      React.createElement('div', { className: 'stepper-step done' },
        React.createElement('span', { className: 'step-num' }, '✓'),
        React.createElement('span', null, 'Template'),
      ),
      React.createElement('div', { className: 'stepper-line' }),
      React.createElement('div', { className: 'stepper-step active' },
        React.createElement('span', { className: 'step-num' }, '2'),
        React.createElement('span', null, 'Customize'),
      ),
      React.createElement('div', { className: 'stepper-line' }),
      React.createElement('div', { className: 'stepper-step' },
        React.createElement('span', { className: 'step-num' }, '3'),
        React.createElement('span', null, 'Preview'),
      ),
    ),

    React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
      React.createElement('h2', { style: { fontSize: 18, fontWeight: 700 } }, 'Customize Proposal'),
      React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
        draftSaved && React.createElement('span', { style: { fontSize: 11, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 4 } },
          React.createElement(Save, { size: 10 }), 'Draft saved',
        ),
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
          React.createElement('span', { style: { fontSize: 11, color: 'var(--text-muted)' } }, 'Health'),
          React.createElement('div', { style: { width: 50, height: 5, background: 'var(--bg-input)', borderRadius: 3, overflow: 'hidden' } },
            React.createElement('div', { style: { width: `${healthScore}%`, height: '100%', borderRadius: 3, background: healthColor, transition: 'width 0.5s' } }),
          ),
          React.createElement('span', { style: { fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: healthColor } }, `${healthScore}%`),
        ),
      ),
    ),

    !wallet.connected && React.createElement('div', { className: 'chain-warning', style: { marginBottom: 16 } },
      React.createElement(AlertCircle, { size: 14 }), 'Connect your wallet to submit proposals.',
    ),

    React.createElement('div', { className: 'card' },
      React.createElement('div', { className: 'form-group' },
        React.createElement('label', { className: 'form-label' }, 'Contract Title'),
        React.createElement('input', { className: 'form-input', type: 'text', value: title, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setTitle(e.target.value), placeholder: 'e.g., Decentralized Escrow Contract', maxLength: 120 }),
      ),
      React.createElement('div', { className: 'form-group' },
        React.createElement('label', { className: 'form-label' }, 'Description'),
        React.createElement('textarea', { className: 'form-textarea', value: description, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value), placeholder: 'Describe what your contract does...', rows: 5 }),
      ),
      React.createElement('div', { className: 'form-group' },
        React.createElement('label', { className: 'form-label' }, 'Code URL'),
        React.createElement('input', { className: 'form-input', type: 'url', value: codeUrl, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setCodeUrl(e.target.value), placeholder: 'https://github.com/user/repo/blob/main/contract.py' }),
      ),
      React.createElement('div', { className: 'form-group' },
        React.createElement('label', { className: 'form-label' }, 'Use Case (optional)'),
        React.createElement('textarea', { className: 'form-textarea', value: useCase, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setUseCase(e.target.value), placeholder: 'Describe the intended use case...', rows: 3 }),
      ),
    ),

    React.createElement('div', { style: { display: 'flex', gap: 10, marginTop: 16 } },
      React.createElement('button', { className: 'btn-ghost', onClick: () => setStep('template') },
        React.createElement(ChevronLeft, { size: 14 }), ' Back',
      ),
      React.createElement('button', { className: 'btn-primary', onClick: () => setStep('preview'), disabled: !canProceedPreview },
        React.createElement(Eye, { size: 14 }), ' Preview', React.createElement(ChevronRight, { size: 14 }),
      ),
    ),
  );
}
