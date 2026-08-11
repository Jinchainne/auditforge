export interface SampleProposal {
  title: string;
  description: string;
  code_url: string;
  use_case: string;
}

export const SAMPLE_PROPOSALS: SampleProposal[] = [
  {
    title: "Decentralized Escrow with Dispute Resolution",
    description: "A GenLayer intelligent contract that implements a two-party escrow with AI-powered dispute resolution. Buyers deposit funds, sellers deliver goods, and disputes are resolved by AI validators comparing evidence from both parties.",
    code_url: "https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py",
    use_case: "E-commerce marketplace escrow where buyers and sellers need trustless payment protection with AI-mediated dispute resolution."
  },
  {
    title: "Content Moderation Oracle",
    description: "An intelligent contract that evaluates user-submitted content against community guidelines using AI consensus. Posts are scored across toxicity, relevance, originality, and compliance dimensions.",
    code_url: "https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py",
    use_case: "Decentralized social media platforms needing automated, transparent content moderation without centralized control."
  },
  {
    title: "Insurance Claim Validator",
    description: "Smart contract that processes insurance claims by fetching real-world evidence (weather data, flight records, medical records), cross-referencing with policy terms, and producing a settlement recommendation via AI consensus.",
    code_url: "https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py",
    use_case: "Parametric insurance products where claims can be automatically verified against on-chain and off-chain data sources."
  },
  {
    title: "Grant Proposal Evaluator",
    description: "DAO governance contract that evaluates grant proposals by fetching the applicant's GitHub activity, previous deliverables, and proposal quality. AI validators score across feasibility, impact, team capability, and budget reasonableness.",
    code_url: "https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py",
    use_case: "Decentralized grant programs (Gitcoin, Moloch DAOs) that need objective, transparent proposal evaluation."
  },
  {
    title: "Cross-Chain Bridge Verifier",
    description: "Intelligent contract that monitors cross-chain bridge transactions by fetching transaction proofs from source chain, verifying merkle proofs, and confirming destination chain finality using AI consensus for non-deterministic verification.",
    code_url: "https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py",
    use_case: "Bridge protocols needing trustless verification of cross-chain message passing without relying solely on validator signatures."
  },
  {
    title: "Decentralized Review Aggregator",
    description: "Contract that aggregates product/service reviews from multiple sources, detects fake reviews using AI analysis, and produces a trust score. Uses web rendering to fetch reviews and NLP to analyze sentiment and authenticity.",
    code_url: "https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py",
    use_case: "E-commerce platforms and review sites combating fake reviews through decentralized, AI-powered verification."
  },
];
