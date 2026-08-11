# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }
"""
AuditForge — AI-powered GenLayer contract evaluation platform.

Builders submit contract proposals (code + description + use case).
AI validators fetch the code live, evaluate across 5 dimensions,
and produce a scored verdict. Results enter a public registry.

Dispute flow: builder can raise dispute → re-evaluate with context →
settle after dispute window closes.

Evaluation dimensions:
  1. Consensus pattern quality (0-20)
  2. Non-determinism usage (0-20)
  3. State design (0-20)
  4. Security posture (0-20)
  5. Innovation & reusability (0-20)
"""
from genlayer import *
from dataclasses import dataclass
import datetime
import json

ERROR_EXPECTED = "[EXPECTED]"
ERROR_LLM = "[LLM_ERROR]"

MAX_CODE_CHARS = 30000
MAX_DESCRIPTION_CHARS = 2000
DISPUTE_WINDOW_SECONDS = 3 * 24 * 60 * 60  # 3 days


class Verdict:
    READY = "ready"
    NEEDS_WORK = "needs_work"
    REJECTED = "rejected"


class Status:
    PENDING = "pending"
    EVALUATED = "evaluated"
    DISPUTED = "disputed"
    SETTLED = "settled"


# Valid lifecycle transitions
VALID_TRANSITIONS = {
    Status.PENDING: (Status.EVALUATED,),
    Status.EVALUATED: (Status.DISPUTED, Status.SETTLED),
    Status.DISPUTED: (Status.EVALUATED, Status.SETTLED),
}


def _valid_transition(current: str, target: str) -> bool:
    allowed = VALID_TRANSITIONS.get(current, ())
    return target in allowed


@allow_storage
@dataclass
class Proposal:
    id: u256
    submitter: Address
    title: str
    description: str
    code_url: str
    use_case: str
    consensus_score: u256
    nondeterminism_score: u256
    state_design_score: u256
    security_score: u256
    innovation_score: u256
    total_score: u256
    verdict: str
    reasoning: str
    improvement_notes: str
    submitted_at: u256
    evaluated_at: u256
    eval_count: u256
    status: str
    dispute_reason: str
    dispute_round: u256
    last_disputed_at: u256


class AuditForgeContract(gl.Contract):
    next_id: u256
    proposals: TreeMap[u256, Proposal]
    all_ids: DynArray[u256]
    submitter_ids: TreeMap[Address, DynArray[u256]]
    dispute_window: u256

    def __init__(self):
        self.next_id = u256(1)
        self.dispute_window = u256(DISPUTE_WINDOW_SECONDS)

    # ---- internal ----

    def _get(self, pid: u256) -> Proposal:
        if pid not in self.proposals:
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Proposal {pid} not found")
        return self.proposals[pid]

    def _save(self, p: Proposal) -> None:
        self.proposals[p.id] = p

    def _now(self) -> u256:
        raw = gl.message_raw["datetime"]
        dt = datetime.datetime.fromisoformat(raw.replace("Z", "+00:00"))
        return u256(int(dt.timestamp()))

    def _transition(self, p: Proposal, new_status: str) -> None:
        if not _valid_transition(p.status, new_status):
            raise gl.vm.UserError(
                f"{ERROR_EXPECTED} Invalid transition: {p.status} -> {new_status}"
            )
        p.status = new_status

    def _run_evaluation(self, p: Proposal, extra_context: str = "") -> None:
        """Core evaluation logic shared by evaluate() and re_evaluate()."""
        code_url = p.code_url
        title = p.title
        description = p.description
        use_case = p.use_case

        def assess() -> dict:
            try:
                code_content = gl.nondet.web.render(code_url, mode="text")
            except Exception as e:
                code_content = f"[fetch failed: {e}]"

            code_text = str(code_content)[:MAX_CODE_CHARS]

            dispute_context = ""
            if extra_context:
                dispute_context = f"""

DISPUTE CONTEXT (builder's challenge to previous evaluation):
{extra_context}
Consider this context when re-evaluating. The builder believes the previous score was unfair.
"""

            prompt = f"""You are a GenLayer intelligent contract auditor.
Evaluate the following contract proposal across 5 dimensions (each 0-20 points).

CONTRACT TITLE: {title}
DESCRIPTION: {description}
USE CASE: {use_case}

CODE:
{code_text}
{dispute_context}
Score each dimension strictly:
1. consensus_pattern (0-20): Uses gl.eq_principle.prompt_comparative or gl.vm.run_nondet_unsafe? Leader-validator comparison?
2. nondeterminism (0-20): Uses gl.nondet.web.render/get, gl.nondet.exec_prompt? Evidence fetched inside consensus?
3. state_design (0-20): TreeMap/DynArray usage? Clean lifecycle? Proper status management?
4. security (0-20): Input validation? Fail-closed behavior? Emit_transfer for real settlement? No gl.vm.block_number abuse?
5. innovation (0-20): Unique use case? Reusable primitive? Not a thin LLM wrapper?

Respond with strict JSON only:
{{"consensus_pattern": N, "nondeterminism": N, "state_design": N, "security": N, "innovation": N, "reasoning": "...", "improvements": "..."}}
"""
            raw = gl.nondet.exec_prompt(prompt, response_format="json")
            return _parse_eval(raw)

        result = gl.eq_principle.prompt_comparative(
            assess,
            principle=(
                "All 5 numeric scores must be identical between leader and validator. "
                "The reasoning must reach the same substantive conclusion about contract quality."
            ),
        )

        c = u256(min(20, max(0, int(result.get("consensus_pattern", 0)))))
        n = u256(min(20, max(0, int(result.get("nondeterminism", 0)))))
        s = u256(min(20, max(0, int(result.get("state_design", 0)))))
        sec = u256(min(20, max(0, int(result.get("security", 0)))))
        inn = u256(min(20, max(0, int(result.get("innovation", 0)))))
        total = c + n + s + sec + inn

        p.consensus_score = c
        p.nondeterminism_score = n
        p.state_design_score = s
        p.security_score = sec
        p.innovation_score = inn
        p.total_score = total
        p.reasoning = str(result.get("reasoning", ""))[:2000]
        p.improvement_notes = str(result.get("improvements", ""))[:2000]
        p.evaluated_at = self._now()
        p.eval_count = u256(p.eval_count + 1)

        if total >= u256(75):
            p.verdict = Verdict.READY
        elif total >= u256(45):
            p.verdict = Verdict.NEEDS_WORK
        else:
            p.verdict = Verdict.REJECTED

    # ---- writes ----

    @gl.public.write
    def submit_proposal(self, title: str, description: str, code_url: str, use_case: str) -> int:
        if not title.strip():
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Title required")
        if not description.strip():
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Description required")
        if not code_url.strip():
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Code URL required")
        if len(description) > MAX_DESCRIPTION_CHARS:
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Description too long (max {MAX_DESCRIPTION_CHARS})")

        now = self._now()
        pid = self.next_id
        self.next_id = u256(self.next_id + 1)

        p = Proposal(
            id=pid, submitter=gl.message.sender_address,
            title=title.strip(), description=description.strip(),
            code_url=code_url.strip(), use_case=use_case.strip(),
            consensus_score=u256(0), nondeterminism_score=u256(0),
            state_design_score=u256(0), security_score=u256(0),
            innovation_score=u256(0), total_score=u256(0),
            verdict="", reasoning="", improvement_notes="",
            submitted_at=now, evaluated_at=u256(0), eval_count=u256(0),
            status=Status.PENDING, dispute_reason="", dispute_round=u256(0),
            last_disputed_at=u256(0),
        )
        self.proposals[pid] = p
        self.all_ids.append(pid)

        submitter = gl.message.sender_address
        if submitter not in self.submitter_ids:
            self.submitter_ids[submitter] = DynArray[u256]()
        self.submitter_ids[submitter].append(pid)

        return int(pid)

    @gl.public.write
    def evaluate(self, proposal_id: int) -> None:
        p = self._get(u256(proposal_id))
        if p.status not in (Status.PENDING, Status.DISPUTED):
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Cannot evaluate in status '{p.status}'")

        extra_context = p.dispute_reason if p.status == Status.DISPUTED else ""
        self._run_evaluation(p, extra_context)
        self._transition(p, Status.EVALUATED)
        self._save(p)

    @gl.public.write
    def raise_dispute(self, proposal_id: int, reason: str) -> None:
        """Builder disputes the evaluation verdict with a reason."""
        p = self._get(u256(proposal_id))
        sender = gl.message.sender_address
        if sender != p.submitter:
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Only submitter can dispute")
        if p.status != Status.EVALUATED:
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Can only dispute evaluated proposals")
        if not reason.strip():
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Dispute reason required")

        # Check dispute window
        if p.evaluated_at > 0 and self._now() > p.evaluated_at + self.dispute_window:
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Dispute window closed (3 days after evaluation)")

        # Limit dispute rounds
        if p.dispute_round >= u256(3):
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Maximum dispute rounds reached (3)")

        p.dispute_reason = reason.strip()
        p.dispute_round = u256(p.dispute_round + 1)
        p.last_disputed_at = self._now()
        self._transition(p, Status.DISPUTED)
        self._save(p)

    @gl.public.write
    def settle(self, proposal_id: int) -> None:
        """Finalize a proposal after evaluation. Can be called by anyone."""
        p = self._get(u256(proposal_id))
        if p.status not in (Status.EVALUATED, Status.DISPUTED):
            raise gl.vm.UserError(f"{ERROR_EXPECTED} Cannot settle in status '{p.status}'")

        # If disputed, must wait for dispute window to close
        if p.status == Status.DISPUTED:
            if p.last_disputed_at > 0 and self._now() <= p.last_disputed_at + self.dispute_window:
                raise gl.vm.UserError(f"{ERROR_EXPECTED} Dispute window still open")

        self._transition(p, Status.SETTLED)
        self._save(p)

    # ---- views ----

    @gl.public.view
    def get_proposal(self, proposal_id: int) -> dict:
        p = self._get(u256(proposal_id))
        return {
            "id": int(p.id),
            "submitter": p.submitter,
            "title": p.title,
            "description": p.description,
            "code_url": p.code_url,
            "use_case": p.use_case,
            "consensus_score": int(p.consensus_score),
            "nondeterminism_score": int(p.nondeterminism_score),
            "state_design_score": int(p.state_design_score),
            "security_score": int(p.security_score),
            "innovation_score": int(p.innovation_score),
            "total_score": int(p.total_score),
            "verdict": p.verdict,
            "reasoning": p.reasoning,
            "improvement_notes": p.improvement_notes,
            "submitted_at": int(p.submitted_at),
            "evaluated_at": int(p.evaluated_at),
            "eval_count": int(p.eval_count),
            "status": p.status,
            "dispute_reason": p.dispute_reason,
            "dispute_round": int(p.dispute_round),
            "last_disputed_at": int(p.last_disputed_at),
        }

    @gl.public.view
    def get_dispute_deadline(self, proposal_id: int) -> int:
        """Return timestamp when dispute window closes, or 0 if not applicable."""
        p = self._get(u256(proposal_id))
        if p.status == Status.EVALUATED and p.evaluated_at > 0:
            return int(p.evaluated_at + self.dispute_window)
        if p.status == Status.DISPUTED and p.last_disputed_at > 0:
            return int(p.last_disputed_at + self.dispute_window)
        return 0

    @gl.public.view
    def get_registry(self) -> list[dict]:
        """Return all evaluated proposals sorted by score descending."""
        items = []
        for pid in self.all_ids:
            p = self.proposals[pid]
            if p.verdict:
                items.append({
                    "id": int(p.id),
                    "title": p.title,
                    "submitter": p.submitter,
                    "total_score": int(p.total_score),
                    "verdict": p.verdict,
                    "status": p.status,
                    "evaluated_at": int(p.evaluated_at),
                    "dispute_round": int(p.dispute_round),
                })
        items.sort(key=lambda x: x["total_score"], reverse=True)
        return items

    @gl.public.view
    def get_stats(self) -> dict:
        total = len(self.all_ids)
        evaluated = 0
        ready = 0
        needs_work = 0
        rejected = 0
        disputed = 0
        settled = 0
        for pid in self.all_ids:
            p = self.proposals[pid]
            if p.verdict:
                evaluated += 1
                if p.verdict == Verdict.READY:
                    ready += 1
                elif p.verdict == Verdict.NEEDS_WORK:
                    needs_work += 1
                elif p.verdict == Verdict.REJECTED:
                    rejected += 1
                if p.status == Status.DISPUTED:
                    disputed += 1
                elif p.status == Status.SETTLED:
                    settled += 1
        return {
            "total_proposals": total,
            "evaluated": evaluated,
            "ready": ready,
            "needs_work": needs_work,
            "rejected": rejected,
            "disputed": disputed,
            "settled": settled,
        }

    @gl.public.view
    def list_proposals_for(self, submitter: Address) -> list[int]:
        submitter = Address(submitter)
        if submitter not in self.submitter_ids:
            return []
        return [int(i) for i in self.submitter_ids[submitter]]

    @gl.public.view
    def list_all_ids(self) -> list[int]:
        return [int(i) for i in self.all_ids]


def _parse_eval(raw) -> dict:
    """Parse LLM evaluation with safe fallback."""
    data = raw
    if isinstance(data, str):
        import re
        text = data.strip()
        first = text.find("{")
        last = text.rfind("}")
        if first == -1 or last == -1:
            return _safe_fallback(f"No JSON in response: {text[:200]}")
        text = text[first:last + 1]
        text = re.sub(r",(?!\s*?[\{\[\"'\w])", "", text)
        try:
            data = json.loads(text)
        except Exception as e:
            return _safe_fallback(f"JSON parse failed: {e}")

    if not isinstance(data, dict):
        return _safe_fallback(f"Expected dict, got {type(data)}")

    def clamp(val, default=10):
        try:
            return max(0, min(20, int(val)))
        except (TypeError, ValueError):
            return default

    return {
        "consensus_pattern": clamp(data.get("consensus_pattern", data.get("consensus", 10))),
        "nondeterminism": clamp(data.get("nondeterminism", 10)),
        "state_design": clamp(data.get("state_design", 10)),
        "security": clamp(data.get("security", 10)),
        "innovation": clamp(data.get("innovation", 10)),
        "reasoning": str(data.get("reasoning", ""))[:2000],
        "improvements": str(data.get("improvements", data.get("improvement", "")))[:2000],
    }


def _safe_fallback(reason: str) -> dict:
    """Safe fallback: return neutral scores on malformed LLM response."""
    return {
        "consensus_pattern": 10,
        "nondeterminism": 10,
        "state_design": 10,
        "security": 10,
        "innovation": 10,
        "reasoning": f"[SAFE FALLBACK] {reason}",
        "improvements": "[SAFE FALLBACK] Unable to parse evaluation. Manual review recommended.",
    }
