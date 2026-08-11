<div align="center">

![AuditForge Banner](https://img.shields.io/badge/AuditForge-AI_Contract_Evaluation-0d9488?style=for-the-badge&logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0xMiAyTDMgN3YxMGMwIDUuNTUgMy44NCAxMC43NCA5IDEyIDUuMTYtMS4yNiA5LTYuNDUgOS0xMlY3bC05LTV6Ii8+PHBhdGggZD0iTTkgMTJsMiAyIDQtNCIvPjwvc3ZnPg==)

# AuditForge

**AI-powered GenLayer intelligent contract evaluation platform**
Submit proposals · Get scored verdicts · Dispute & re-evaluate · Browse the public registry

[![GenLayer](https://img.shields.io/badge/GenLayer-Bradury_Testnet-7c3aed?style=for-the-badge)](https://genlayer.com/)
[![Vercel](https://img.shields.io/badge/Vercel-Production-000000?style=for-the-badge&logo=vercel)](https://auditforge-chi.vercel.app)
[![License](https://img.shields.io/badge/License-MIT-2ea043?style=for-the-badge)](LICENSE)

[Live Demo](https://auditforge-chi.vercel.app) · [Contract Explorer](https://explorer-bradbury.genlayer.com/address/0x63EFF9274929d4664eEAE4e3C2d622F34d4eaD3c)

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

## Features

| Feature | Description |
|---|---|
| **Guided Wizard** | 3-step submit flow: Choose Template → Customize → Preview & Submit |
| **Proposal Templates** | 6 pre-built templates across Finance, DeFi, Governance, Insurance, Social, Commerce |
| **Health Score** | Real-time 0-100% quality score with improvement suggestions |
| **Draft Persistence** | Auto-saves to localStorage, restores on reload |
| **Dispute Lifecycle** | Raise dispute → Re-evaluate → Settle (3 rounds max, 3-day window) |
| **Search & Filter** | Search by title/address, filter by verdict (All/Ready/Needs Work/Rejected) |
| **My Proposals** | View your own submitted proposals with status tracking |
| **Toast Notifications** | Real-time feedback on all actions |
| **Radar Chart** | 5-dimension score visualization |
| **Dispute Timeline** | Visual lifecycle: submitted → evaluated → disputed → settled |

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
| Contract | [`0x63EFF9274929d4664eEAE4e3C2d622F34d4eaD3c`](https://explorer-bradbury.genlayer.com/address/0x63EFF9274929d4664eEAE4e3C2d622F34d4eaD3c) |
| Deploy TX | [`0x8cb24390...`](https://explorer-bradbury.genlayer.com/tx/0x8cb24390648d03edd735ab40cdaa511afed98bc2d42f14f45c3950c4913aa0d7) |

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
│   │   │   ├── templates.ts        # 6 proposal templates (template registry)
│   │   │   ├── persistence.ts      # Draft save/load, export/import
│   │   │   ├── toast.tsx           # Toast notification system
│   │   │   ├── sampleData.ts       # Quick fill sample data
│   │   │   └── useWallet.ts        # Wallet connection hook
│   │   ├── pages/
│   │   │   ├── Submit.tsx          # 3-step guided wizard
│   │   │   ├── Registry.tsx        # Search/filter + stats dashboard
│   │   │   ├── ProposalDetail.tsx  # Radar chart + dispute timeline
│   │   │   └── MyProposals.tsx     # User's proposals
│   │   ├── App.tsx                 # Sidebar layout + navigation
│   │   ├── main.tsx                # React entry
│   │   └── index.css               # Premium dark theme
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

## Tech Stack

- **Contract:** Python + py-genlayer (GenLayer intelligent contract)
- **Frontend:** React + TypeScript + Vite
- **Wallet:** MetaMask / OKX via window.ethereum
- **Network:** Bradbury Testnet (Chain ID 4221)
- **Deployment:** Vercel (frontend) + GenLayer CLI (contract)

## License

MIT
