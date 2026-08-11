const DRAFT_KEY = 'auditforge_draft';
const PROPOSALS_KEY = 'auditforge_my_proposals';

export interface DraftData {
  title: string;
  description: string;
  code_url: string;
  use_case: string;
  selectedTemplate: string;
  currentStep: number;
  savedAt?: number;
}

export function saveDraft(draft: DraftData): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...draft, savedAt: Date.now() }));
  } catch {}
}

export function loadDraft(): DraftData | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {}
}

export function exportProposals(proposals: any[]): string {
  const data = {
    version: 1,
    exportedAt: new Date().toISOString(),
    proposals,
  };
  return JSON.stringify(data, null, 2);
}

export function importProposals(json: string): any[] | null {
  try {
    const data = JSON.parse(json);
    if (data.version === 1 && Array.isArray(data.proposals)) {
      return data.proposals;
    }
    return null;
  } catch {
    return null;
  }
}

export function downloadJSON(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
