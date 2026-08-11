<div align="center">

# AuditForge

**AI-powered GenLayer contract evaluation platform. Submit proposals, get scored verdicts, browse the public registry.**

[![GenLayer](https://img.shields.io/badge/GenLayer-Bradbury-7c3aed)](https://genlayer.com/)
[![Deploy](https://img.shields.io/badge/Vercel-production-000000?logo=vercel)](https://auditforge.vercel.app)
[![License](https://img.shields.io/badge/License-MIT-2ea043)](LICENSE)

[Live App](https://auditforge-chi.vercel.app) · [Explorer](https://explorer-bradbury.genlayer.com/address/0xb3A1ab82A7549A87F8305F31E262589696c3CeF7)

</div>

---

## Overview

AuditForge evaluates GenLayer intelligent contract proposals using AI consensus. Builders submit a contract proposal with code URL, description, and use case. Two AI validators independently fetch the code, score it across 5 dimensions, and produce a consensus verdict.

```
Submit proposal → AI evaluates code → Scored verdict → Public registry
```

## Evaluation Dimensions

| Dimension | Max | What It Measures |
|---|---|---|
| Consensus Pattern | 20 | Uses prompt_comparative or run_nondet_unsafe? Leader-validator comparison? |
| Non-determinism | 20 | Uses gl.nondet.web.render/get, exec_prompt? Evidence fetched inside consensus? |
| State Design | 20 | TreeMap/DynArray usage? Clean lifecycle? Proper status management? |
| Security | 20 | Input validation? Fail-closed? Real settlement? No block_number abuse? |
| Innovation | 20 | Unique use case? Reusable primitive? Not a thin LLM wrapper? |

**Total: 0-100 points**

| Verdict | Threshold | Meaning |
|---|---|---|
| READY | ≥ 75 | Strong contract, ready for submission |
| NEEDS_WORK | 45-74 | Has potential, needs improvements |
| REJECTED | < 45 | Significant issues, major rework needed |

## Contract

| Field | Value |
|---|---|
| Network | Bradbury Testnet |
| Chain ID | 4221 (0x107D) |
| Contract | `0xb3A1ab82A7549A87F8305F31E262589696c3CeF7` |

### Functions

**Writes:**
- `submit_proposal(title, description, code_url, use_case)` — Submit a contract proposal
- `evaluate(proposal_id)` — Run AI evaluation on a proposal

**Views:**
- `get_proposal(proposal_id)` — Get full proposal detail with scores
- `get_registry()` — Get all evaluated proposals sorted by score
- `get_stats()` — Get platform statistics
- `list_proposals_for(submitter)` — Get proposals by submitter address
- `list_all_ids()` — Get all proposal IDs

## Architecture

```
auditforge/
├── intelligent-contracts/
│   └── audit_forge.py          # GenLayer intelligent contract
├── frontend/
│   ├── src/
│   │   ├── lib/
│   │   │   ├── config.ts       # Chain + contract config
│   │   │   ├── genlayer.ts     # Read/write client helpers
│   │   │   ├── auditforge.ts   # Contract API client
│   │   │   ├── types.ts        # TypeScript types
│   │   │   └── useWallet.ts    # Wallet connection hook
│   │   ├── pages/
│   │   │   ├── Submit.tsx      # Proposal submission form
│   │   │   ├── Registry.tsx    # Public registry table
│   │   │   └── ProposalDetail.tsx  # Full detail with scores
│   │   ├── App.tsx             # Main app with routing
│   │   ├── main.tsx            # React entry
│   │   └── index.css           # Dark theme styles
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
| Safe fallback on malformed LLM | Returns neutral scores instead of crashing, so evaluation always completes |
| Public registry | All evaluated proposals visible to the community, sorted by score |
| Bradbury Testnet | Reliable network with good explorer support |

## License

MIT
