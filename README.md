<div align="center">

![AuditForge Banner](https://img.shields.io/badge/AuditForge-AI_Contract_Evaluation-0d9488?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0xMiAyTDMgN3YxMGMwIDUuNTUgMy44NCAxMC43NCA5IDEyIDUuMTYtMS4yNiA5LTYuNDUgOS0xMlY3bC05LTV6Ii8+PHBhdGggZD0iTTkgMTJsMiAyIDQtNCIvPjwvc3ZnPg==)

# AuditForge

**AI-powered GenLayer intelligent contract evaluation platform**
Submit proposals · Get scored verdicts · Dispute & re-evaluate · Browse the public registry

[![GenLayer](https://img.shields.io/badge/GenLayer-Bradury_Testnet-7c3aed?style=for-the-badge)](https://genlayer.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Production-000000?style=for-the-badge&logo=vercel)](https://auditforge-chi.vercel.app)
[![License](https://img.shields.io/badge/License-MIT-2ea043?style=for-the-badge)](LICENSE)
[![Tests](https://img.shields.io/badge/Tests-Passing-22c55e?style=for-the-badge)](#testing)

[Live Demo](https://auditforge-chi.vercel.app) · [Contract Explorer](https://explorer-bradbury.genlayer.com/address/0xDc00dd6bb56889C283d7E39647d9b6090f8947f1)

</div>

---

## Overview

AuditForge evaluates GenLayer intelligent contract proposals using AI consensus. Builders submit a contract proposal with code URL, description, and use case. Two AI validators independently fetch the code, score it across 5 dimensions, and produce a consensus verdict.

If a builder disagrees with the evaluation, they can **raise a dispute** with evidence. The contract re-evaluates with the dispute context, and the builder can dispute up to 3 rounds before settling.

```
Submit proposal → AI evaluates code → Scored verdict
                        ↓
              Builder disagrees → Raise dispute (up to 3 rounds)
                        ↓
              Re-evaluate with context → Updated verdict
                        ↓
              Dispute window closes → Settle (finalized)
```

## Evaluation Dimensions

| Dimension | Max | What It Measures |
|---|---|---|
| Consensus Pattern | 20 | Uses prompt_comparative or run_nondet_unsafe? Leader-validator comparison? |
| Non-determinism | 20 | Uses gl.nondet.web.render/get, exec_prompt? Evidence fetched inside consensus? |
| State Design | 20 | TreeMap/DynArray usage? Clean lifecycle? Proper status management? |
| Security | 20 | Input validation? Fail-closed? Real settlement? No block_number abuse? |
| Innovation | 20 | Unique use case? Reusable primitive? Not a thin LLM wrapper? |

**Total: 0–100 points**

| Verdict | Threshold | Meaning |
|---|---|---|
| `ready` | ≥ 75 | Strong contract, ready for submission |
| `needs_work` | 45–74 | Has potential, needs improvements |
| `rejected` | < 45 | Significant issues, major rework needed |

## Contract

| Field | Value |
|---|---|
| Network | Bradbury Testnet |
| Chain ID | 4221 (`0x107D`) |
| Contract | [`0xDc00dd6bb56889C283d7E39647d9b6090f8947f1`](https://explorer-bradbury.genlayer.com/address/0xDc00dd6bb56889C283d7E39647d9b6090f8947f1) |
| Deploy TX | [`0xc050bb6d...`](https://explorer-bradbury.genlayer.com/tx/0xc050bb6d1fc1c27fc124e223121d8bac81698f055ca7afe5817af2d593540b34) |

### Functions

**Writes:**
- `submit_proposal(title, description, code_url, use_case)` — Submit a contract proposal
- `evaluate(proposal_id)` — Run AI evaluation (works for pending or disputed proposals)
- `raise_dispute(proposal_id, reason)` — Builder disputes the verdict with evidence
- `settle(proposal_id)` — Finalize after dispute window closes

**Views:**
- `get_proposal(proposal_id)` — Full proposal detail with scores, status, dispute info
- `get_dispute_deadline(proposal_id)` — Timestamp when dispute window closes
- `get_registry()` — All evaluated proposals sorted by score
- `get_stats()` — Platform statistics (total, evaluated, ready, needs_work, rejected, disputed, settled)
- `list_proposals_for(submitter)` — Proposals by submitter address
- `list_all_ids()` — All proposal IDs

### Lifecycle

```
pending → evaluated → settled
               ↕
           disputed (up to 3 rounds)
```

| Transition | Who | Condition |
|---|---|---|
| pending → evaluated | Anyone | Run AI evaluation |
| evaluated → disputed | Submitter only | Within 3-day window, provide reason |
| disputed → evaluated | Anyone | Re-evaluate with dispute context |
| evaluated → settled | Anyone | Finalize verdict |
| disputed → settled | Anyone | After dispute window closes |

## Architecture

```
auditforge/
├── intelligent-contracts/
│   └── audit_forge.py              # GenLayer intelligent contract
├── frontend/
│   ├── src/
│   │   ├── lib/
│   │   │   ├── config.ts           # Chain + contract config
│   │   │   ├── genlayer.ts         # Read/write client helpers
│   │   │   ├── auditforge.ts       # Contract API client (all reads + writes)
│   │   │   ├── types.ts            # TypeScript types + color maps
│   │   │   └── useWallet.ts        # Wallet connection hook
│   │   ├── pages/
│   │   │   ├── Submit.tsx          # Proposal submission form
│   │   │   ├── Registry.tsx        # Public registry with stats dashboard
│   │   │   └── ProposalDetail.tsx  # Full detail: radar chart, dispute UI, settle
│   │   ├── App.tsx                 # Main app with nav + wallet
│   │   ├── main.tsx                # React entry
│   │   └── index.css               # Dark navy theme with teal accents
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
└── README.md
```

## Quick Start

```bash
# Deploy contract
genlayer network set testnet-bradbury
genlayer deploy --contract intelligent-contracts/audit_forge.py

# Run frontend
cd frontend
npm install
npm run dev
```

## Key Design Decisions

| Decision | Rationale |
|---|---|
| AI evaluation inside consensus | Both leader and validator fetch code independently, ensuring tamper-proof scoring |
| 5-dimension scoring | Covers consensus pattern, non-determinism, state design, security, and innovation |
| Dispute with re-evaluation | Builder can challenge unfair scores with evidence; AI re-evaluates with context |
| 3-round dispute limit | Prevents infinite dispute loops while giving fair chance to challenge |
| 3-day dispute window | Balance between builder response time and finality |
| Safe fallback on malformed LLM | Returns neutral scores instead of crashing, so evaluation always completes |
| Public registry | All evaluated proposals visible to the community, sorted by score |

## Tech Stack

- **Contract:** Python + py-genlayer (GenLayer intelligent contract)
- **Frontend:** React + TypeScript + Vite + Tailwind CSS
- **Wallet:** MetaMask / OKX via window.ethereum
- **Network:** Bradbury Testnet (Chain ID 4221)
- **Deployment:** Vercel (frontend) + GenLayer CLI (contract)

## License

MIT
