import React, { useState } from 'react';
import { Send, FileCode, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { submitProposal } from '../lib/auditforge';
import { EXPLORER_TX_URL } from '../lib/config';
import type { WalletState } from '../lib/useWallet';

interface Props {
  wallet: WalletState;
  onSubmitted: () => void;
}

export function Submit({ wallet, onSubmitted }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [codeUrl, setCodeUrl] = useState('');
  const [useCase, setUseCase] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');

  const canSubmit = title.trim() && description.trim() && codeUrl.trim() && wallet.connected;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || !wallet.account) return;

    setSubmitting(true);
    setError('');
    setTxHash('');

    try {
      const hash = await submitProposal(
        wallet.account,
        title.trim(),
        description.trim(),
        codeUrl.trim(),
        useCase.trim()
      );
      setTxHash(hash);
      // Clear form
      setTitle('');
      setDescription('');
      setCodeUrl('');
      setUseCase('');
    } catch (e: any) {
      setError(e?.message || 'Transaction failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="card">
        <div className="card-header">
          <div className="icon-box">
            <FileCode size={18} />
          </div>
          <h2>Submit Contract for Evaluation</h2>
        </div>

        <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: 14, lineHeight: 1.6 }}>
          Submit your GenLayer intelligent contract for AI-powered evaluation.
          The contract will be analyzed across 5 dimensions: correctness, security,
          gas efficiency, code quality, and documentation.
        </p>

        {!wallet.connected && (
          <div className="chain-warning" style={{ marginBottom: 20 }}>
            <AlertCircle size={16} />
            Connect your wallet to submit proposals.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Contract Title</label>
            <input
              className="form-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Decentralized Escrow Contract"
              maxLength={120}
            />
            <div className="form-hint">A descriptive name for your intelligent contract</div>
          </div>

          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="form-textarea"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what your contract does, its main features, and design decisions..."
              rows={4}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Code URL</label>
            <input
              className="form-input"
              type="url"
              value={codeUrl}
              onChange={(e) => setCodeUrl(e.target.value)}
              placeholder="https://github.com/user/repo/blob/main/contract.py"
            />
            <div className="form-hint">
              Link to the contract source code (GitHub, Arweave, IPFS, etc.)
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Use Case (optional)</label>
            <textarea
              className="form-textarea"
              value={useCase}
              onChange={(e) => setUseCase(e.target.value)}
              placeholder="Describe the intended use case and business logic..."
              rows={3}
            />
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={!canSubmit || submitting}
          >
            {submitting ? (
              <>
                <Loader2 size={16} style={{ animation: 'spin 0.8s linear infinite' }} />
                Submitting...
              </>
            ) : (
              <>
                <Send size={16} />
                Submit for Evaluation
              </>
            )}
          </button>
        </form>

        {/* TX Status */}
        {txHash && (
          <div className="tx-status tx-success" style={{ marginTop: 20 }}>
            <CheckCircle size={16} />
            Submitted!{' '}
            <a
              href={EXPLORER_TX_URL(txHash)}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--teal)', textDecoration: 'underline' }}
            >
              View on Explorer
            </a>
            <button
              className="btn-secondary btn-sm"
              onClick={onSubmitted}
              style={{ marginLeft: 'auto' }}
            >
              View Registry →
            </button>
          </div>
        )}

        {error && (
          <div className="tx-status tx-error" style={{ marginTop: 20 }}>
            <AlertCircle size={16} />
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
