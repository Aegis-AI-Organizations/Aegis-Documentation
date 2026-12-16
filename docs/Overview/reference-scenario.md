# MVP Reference Scenario (5/5)

The **reference scenario** is the canonical end-to-end proof that Aegis AI works:
a single SQL-injection target is deployed, attacked, proven, reported, and torn
down — and this must succeed **5 times in a row with no manual intervention**.

It is the contract for the MVP demo and the regression guard for the whole
orchestration loop ([Brain](../Brain/workflows.md),
[Worker-Pentest](../Worker-Pentest/architecture.md),
[Worker-Deployer](../Worker-Deployer/architecture.md)).

## The seven steps

1. **War Room creation** — Brain's `GraphDrivenPentestWorkflow` provisions an
   isolated sandbox namespace (`aegis-war-room-<scan_id>`) with its own
   ResourceQuota, LimitRange and NetworkPolicy.
2. **Target deployment** — a small, deliberately vulnerable HTTP service is
   injected into the sandbox (see [Frozen target](#frozen-target)).
3. **Single SQLi attack under gVisor** — the pentest worker runs one `sqlmap`
   SQL-injection attack against the target endpoint, inside the
   [gVisor sandbox](../Infra/gvisor-sandbox.md).
4. **Structured proof** — the finding is emitted against a shared **proof
   contract** (see [Proof contract](#proof-contract)), validated at the worker
   output.
5. **Transmission** — Worker → Brain → Dashboard. Brain re-validates the finding
   schema on input, persists the vulnerability, and forwards it.
6. **Restitution** — the Dashboard shows the finding and a generated **PDF
   report** that references the SQL injection.
7. **Teardown** — the War Room is destroyed, leaving **no orphaned namespace**.

## Frozen target

The target is a stdlib-only Python HTTP server with one intentionally unsafe SQL
query (`GET /search?q=<injection>`), seeded with a secret **flag**
`aegis-flag-1234`. To make the scenario byte-for-byte reproducible across every
run, its base image is **pinned by digest** (not a floating tag):

```
python:3.12-alpine@sha256:cacea6413405af7efdaae645a67f890109dc8a3b5f138162491a2e56e87306a8
```

The authoritative definition lives in Infra, in
`scripts/e2e-local-loop.sh` (`write_topology_artifact`). The topology reference
is `topology:aegis-target-sqli`. Do not change the payload, endpoint, flag or
image digest without updating Infra's `docs/fr/scan-reussi.md` — these are the
invariants of the 5/5 scenario.

## Proof contract

Every finding conforms to one shared schema (JSON Schema Draft 2020-12), defined
once in the Proto repository (`schemas/finding.schema.json`) and **vendored
identically** into the Worker and the Brain. See the
[Proto contracts](../Proto/architecture.md) for the gRPC/proto layer.

The schema is enforced at two points, fail-closed:

- **Worker output** — `finding_schema.validate_report()` raises before a report
  leaves the worker.
- **Brain input** — the `validate_findings_schema` Temporal activity runs the
  validator **outside** the workflow sandbox (so it stays deterministic).
  Violations are logged non-fatally by default, and made fatal in the reference
  mode via `FINDINGS_SCHEMA_STRICT=true`.

This mirrors the gVisor policy: lenient in day-to-day runs, strict in the
reference run so a green 5/5 cannot hide a contract break.

## What counts as a successful scan

A run is successful only if **all** of the following are proven (not just a
`COMPLETED` status):

| # | Step | Proof |
| --- | --- | --- |
| 1 | Pipeline progression | An intermediate phase was observed, then terminal `COMPLETED`. |
| 2 | Exploitation + analysis | `GET /api/scans/{id}/vulnerabilities` returns ≥ 1 record. |
| 3 | SQLi proof | ≥ 1 finding is a SQL injection specifically. |
| 4 | Finding schema | Findings carry the proof-contract core fields. |
| 5 | CrewAI result | `crew_report_json.status = COMPLETED` (when CrewAI is required). |
| 6 | Report / restitution | `GET /api/scans/{id}/report` returns HTTP 200, non-empty; the PDF references the SQLi. |
| 7 | Flag proof | `aegis-flag-1234` appears in the findings, evidence, or report. |

## Running it

A single reference run is driven by Infra's `make e2e-local-loop`. To prove the
**5/5** (or 50/50) guarantee with per-phase timing, orphan checks, and machine +
human reports:

```bash
# in Aegis-AI-Infra
make run-reference-scenario            # 5 runs (default)
make run-reference-scenario RUNS=50    # 50 runs
```

The runner (`scripts/run-reference-scenario.sh`) executes the scenario N times,
times each phase, verifies via `kubectl` that no `aegis-war-room-*` namespace is
left orphaned, and writes a JSON report plus a Markdown summary under
`reports/reference-scenario/<timestamp>/`. It exits non-zero if **any** run
fails or leaves an orphan.

## Related pages

- [End-to-End Lifecycle](./lifecycle.md) — the broader onboarding-to-findings path.
- [Project Status](./project-status.md) — what is wired vs in progress.
- [gVisor Sandbox](../Infra/gvisor-sandbox.md) — the isolation the attack runs in.
- [Brain Workflows](../Brain/workflows.md) — the Temporal orchestration.
- [Proto Contracts](../Proto/architecture.md) — the shared proof schema layer.
