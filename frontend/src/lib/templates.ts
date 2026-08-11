export interface ProposalTemplate {
  id: string;
  name: string;
  category: string;
  icon: string;
  description: string;
  title: string;
  desc: string;
  code_url: string;
  use_case: string;
  healthHints: string[];
}

export const PROPOSAL_TEMPLATES: ProposalTemplate[] = [
  {
    id: 'escrow',
    name: 'Escrow Contract',
    category: 'Finance',
    icon: '🔒',
    description: 'Two-party escrow with AI-powered dispute resolution',
    title: 'Decentralized Escrow with Dispute Resolution',
    desc: 'A GenLayer intelligent contract implementing a two-party escrow with AI-powered dispute resolution. Buyers deposit funds, sellers deliver goods. Disputes are resolved by AI validators comparing evidence from both parties using web rendering and consensus scoring.',
    code_url: 'https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py',
    use_case: 'E-commerce marketplace escrow where buyers and sellers need trustless payment protection with AI-mediated dispute resolution.',
    healthHints: ['Uses gl.eq_principle.prompt_comparative', 'Evidence fetched via gl.nondet.web.render', 'Real settlement with emit_transfer'],
  },
  {
    id: 'oracle',
    name: 'Price Oracle',
    category: 'DeFi',
    icon: '📊',
    description: 'Multi-source price feed with outlier detection',
    title: 'Decentralized Price Oracle with Consensus Validation',
    desc: 'Fetches price data from multiple web sources, validates consistency across providers, detects outliers using statistical analysis, and produces a consensus-validated price feed. Uses leader-validator pattern for tamper-proof price aggregation.',
    code_url: 'https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py',
    use_case: 'DeFi protocols needing reliable, manipulation-resistant price feeds from multiple off-chain sources.',
    healthHints: ['Multiple web sources fetched', 'Outlier detection algorithm', 'Consensus between leader and validator'],
  },
  {
    id: 'governance',
    name: 'DAO Governance',
    category: 'Governance',
    icon: '🏛️',
    description: 'Proposal evaluation with weighted voting',
    title: 'AI-Powered DAO Proposal Evaluator',
    desc: 'Evaluates DAO governance proposals by fetching on-chain voting history, analyzing proposal text for feasibility and impact, and producing a weighted recommendation. Uses non-deterministic AI analysis within consensus for objective evaluation.',
    code_url: 'https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py',
    use_case: 'DAOs needing objective, transparent proposal evaluation without centralized governance.',
    healthHints: ['TreeMap for voter weights', 'DynArray for proposal history', 'Lifecycle management with status transitions'],
  },
  {
    id: 'insurance',
    name: 'Insurance Claims',
    category: 'Insurance',
    icon: '🛡️',
    description: 'Parametric insurance with automated claim verification',
    title: 'Parametric Insurance Claim Validator',
    desc: 'Processes insurance claims by fetching real-world evidence (weather data, flight records), cross-referencing with policy terms stored on-chain, and producing automated settlement recommendations. AI consensus verifies evidence authenticity.',
    code_url: 'https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py',
    use_case: 'Parametric insurance products where claims can be automatically verified against on-chain and off-chain data.',
    healthHints: ['Web evidence fetching', 'Policy term validation', 'Automated settlement with escrow'],
  },
  {
    id: 'content',
    name: 'Content Moderation',
    category: 'Social',
    icon: '📝',
    description: 'AI-powered content scoring and moderation',
    title: 'Decentralized Content Moderation Oracle',
    desc: 'Evaluates user-submitted content against community guidelines using AI consensus. Posts are scored across toxicity, relevance, originality, and compliance dimensions. Uses multi-validator consensus for fair moderation.',
    code_url: 'https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py',
    use_case: 'Decentralized social platforms needing transparent, AI-powered content moderation.',
    healthHints: ['5-dimension scoring', 'Prompt comparative consensus', 'Safe fallback on malformed content'],
  },
  {
    id: 'review',
    name: 'Review Aggregator',
    category: 'Commerce',
    icon: '⭐',
    description: 'Cross-platform review aggregation with fake detection',
    title: 'Decentralized Review Trust Aggregator',
    desc: 'Aggregates product reviews from multiple sources, detects fake reviews using AI sentiment analysis, and produces a trust score. Uses web rendering to fetch reviews and NLP to analyze authenticity across platforms.',
    code_url: 'https://raw.githubusercontent.com/Jinchainne/auditforge/main/intelligent-contracts/audit_forge.py',
    use_case: 'E-commerce platforms combating fake reviews through decentralized verification.',
    healthHints: ['Multi-source web fetching', 'NLP-based fake detection', 'Trust score calculation'],
  },
];

export const TEMPLATE_CATEGORIES = [...new Set(PROPOSAL_TEMPLATES.map(t => t.category))];
