# Why One Model Wasn't Enough: Engineering the Hive Behind SOC Sentinel

This article documents the architectural trade-offs, system design decisions, and real-world bottlenecks we are solving while building the **Hive**, the orchestration engine behind **SOC Sentinel**, an internal platform under development at **TRC**.

One thing is worth stating upfront: **SOC Sentinel is an internal TRC platform and remains under active development**. It is neither a finished product nor a frozen blueprint; we iterate on its architecture every week as we expand coverage and tune local inference concurrency.

The project started with a focused goal: **automating CrowdStrike Falcon EDR policy audits**—especially *Prevention Policies*—to free security analysts from repetitive manual reviews. Today the scope also covers **ITP**, **Cloud**, **Quality** audits, **SLAs**, and **Verdicts**, with plans to keep onboarding new domains.

---

## 1. The Problem: Why a Single Agent Wasn't Enough

The first working prototype was straightforward: a model wired via **MCP (Model Context Protocol)** to Falcon tenants, alongside search and internal platform utilities. It quickly became clear that **wiring up tools is not enough**: without an official reference, the model hallucinated audit criteria. We added a vector knowledge base (**RAG**) with official documentation and structured operational procedures (**Skills**).

Even then, moving to real audits—with **up to 40 policies per tenant and dozens of baselines**—broke the single-agent approach. When evaluating how to scale the system, we considered three architectural options:

1. **A monolithic agent with all tools and full context:** simple at first, but unworkable as policy counts grow; the context window saturates, latency spikes, and any mid-session failure forces starting over.
2. **Multiple independent agents without a central coordinator:** splits work, but loses global traceability, duplicates API queries, and makes consistent verdict consolidation difficult.
3. **A hierarchical architecture built on DAGs and Runbooks:** an orchestrator decomposes each audit into a directed acyclic graph (DAG) of bounded tasks with explicit dependencies, controlled parallelism, and final consolidation.

We chose the third path. That is how the **Hive** was born.

---

## 2. Privacy-First Local Inference

When auditing real customer security configurations, our first rule was non-negotiable: **do not send sensitive data**—prevention rules, tenant identifiers, or internal policies—to external cloud LLM APIs. All AI inference runs on **internal TRC infrastructure**.

That decision satisfies privacy requirements, but enforces a hard engineering constraint: **on-premise hardware has no infinite elasticity**. Every unnecessary call and every oversized prompt competes for the same compute capacity and creates queueing.

That pushed us away from running a single giant model for everything. Across development and testing we have evaluated multiple model families—including **Qwen 3**, **Gemma 4-26B-A4B** (even running on CPU), **Kimi**, **LLaVA**, and **cybersecurity-specialized SLMs**—not to crown one universal winner, but to **match each stage with the smallest model capable of doing the job reliably**.

---

## 3. A Layered Architecture for Autonomous Operations

The backend runs in asynchronous Python and separates responsibilities into five layers so data access, domain knowledge, tool execution, and orchestration stay decoupled:

1. **Access & multi-tenant isolation layer:** authentication, per-request tenant access verification, and encrypted credential management.
2. **Tooling & MCP integration layer:** a Falcon client pool with credential-rotation detection, dynamic runtime routing to the active tenant, and an external MCP server registry.
3. **Knowledge & Skills layer:** document ingestion with deduplication, vector search in **Qdrant** for official baselines, and **Skills** with containerized execution.
4. **Orchestration layer (Hive):** Runbook-driven DAG planning, persistent task queueing, heterogeneous model routing, and external artifact storage.
5. **Cross-cutting observability & security layer:** execution tracing, automatic redaction of sensitive data, and tool-execution guardrails.

![SOC Sentinel global execution flow](/images/blog/engineering-the-hive-soc-sentinel/01-execution-flow-en.jpeg)

![SOC Sentinel layered modular architecture and operational scale](/images/blog/engineering-the-hive-soc-sentinel/02-architecture-stack-en.jpeg)

---

## 4. Inside the Hive: DAG Orchestration and Model Specialization

When an audit request arrives, a *Runbook* translates the objective into a **DAG of bounded tasks** with explicit dependencies:

1. **Extraction (`extract`):** queries tenant policies over MCP and normalizes them into a manifest.
2. **Assignments (`assignments`):** verifies host and group memberships in bounded batches whenever the policy type requires it.
3. **Baseline lookup (`baseline`):** retrieves the official reference from Qdrant for each policy type.
4. **Batched auditing (`fan-out` → `batch` → 1-by-1 fallback):** splits evaluation into small batches of **2 policies** (capped by a strict character budget). If a batch fails due to timeouts, omitted IDs, or truncated output, the engine automatically falls back to **1-by-1 single-policy auditing** so no policy is dropped.
5. **Consolidation & verdicts:** aggregates findings, compliance scores, and quality/SLA metrics.

### SLM vs. LLM Specialization and Multi-Model Failover

As the workflow scaled, we spotted an obvious waste: tying up heavy models on purely mechanical tasks (formatting arguments or firing MCP calls) stalled the local queue for minutes.

We split model routing by role:
- **SLMs (Small Language Models):** handle nearly all data gathering, normalization, and MCP tool execution.
- **Reasoning LLMs:** reserved for judgment-heavy steps—correlating policies against baselines, quality/SLA evaluation, and final verdicts.

Furthermore, no agent is hardwired to a single endpoint: each agent can bind to **multiple models with a fallback policy**. If a local server saturates or raises a typed inference error (timeout, capacity exhaustion, invalid JSON, or truncated output), the runtime fails over to the next configured model to absorb load without aborting the mission.

![Hive audit DAG and heterogeneous SLM vs LLM routing](/images/blog/engineering-the-hive-soc-sentinel/03-hive-dag-models-en.jpeg)

---

## 5. Concurrency, Leases, and Fault Recovery

Running parallel agents against capacity-constrained local servers requires strict scheduling. Our dispatcher coordinates tasks through a **persistent queue and renewable leases**:

- **Atomic claims:** a worker only claims a task once all dependencies are complete, acquiring ownership atomically with a unique worker execution ID and a lease expiration timestamp.
- **Heartbeat renewals:** while executing, the worker renews its lease before one-third of its duration elapses. If a process crashes or hangs, a periodic recovery loop detects expired leases and re-queues the task with exponential backoff.
- **What happens if a lease expires while the original worker is still alive:** every lease renewal verifies not only the task ID, but also the **owning worker ID and that the lease has not yet expired**. If the lease expired and another worker claimed the task, the lagging worker loses ownership and can no longer renew or overwrite state. Combined with **idempotent** task design (backed by manifests and checkpoints), this minimizes the risk of duplicate execution or inconsistent results.
- **Explicit intermediate states:** a task can yield execution while waiting on child tasks it spawned (*fan-out*), or pause when an external MCP action requires human approval.

![Dispatcher concurrency control, leases, and fault recovery](/images/blog/engineering-the-hive-soc-sentinel/04-dispatcher-leases-en.jpeg)

---

## 6. Breaking the Context Window: Artifacts and Checkpoints

In large audits—combining up to 40 policies, host-group assignments, and dozens of baselines—**intermediate artifacts can reach up to 1,000,000 tokens**. Carrying that volume inside a local model's conversation history is unworkable, and any mid-stream disconnect would force re-running the entire Falcon extraction.

We solved this by moving heavy state out of the conversational context:

- **Idempotent manifests:** each extraction generates a deterministic identifier tied to the normalized query parameters.
- **External persistence in GridFS:** full JSON payloads are stored immutably outside agent memory. Across DAG stages, agents pass **lightweight references** and read only the slice they need to evaluate.
- **Checkpoint-based resume:** progress is recorded per mission and task. If a stream drops or a lease expires, the system resumes from the last valid checkpoint without repeating completed MCP calls.

![Context footprint comparison and GridFS + checkpoints persistence flow](/images/blog/engineering-the-hive-soc-sentinel/05-artifacts-context-scale-en.jpeg)

---

## 7. LLMOps, Observability, and Agent Security

Operating autonomous agents in a cybersecurity environment means auditing the AI pipeline itself, not just customer posture. Around the Hive, we maintain two cross-cutting layers:

- **Internal LLMOps:** asynchronous tracing for runs and spans, tool risk classification, **automatic secret and PII redaction** before persisting data, deterministic trace checks, reconciliation between mission state and recorded traces, and single-step **replay** of a model call without re-executing tools.
- **Security and guardrails:** execution policies and checks that constrain which tools each agent can invoke and within which authorized tenant scope.

---

## 8. Design Outcomes, Engineering Lessons, and Current Limitations

We do not yet have formal comparative latency or cost benchmarks to publish; the table below summarizes the **design outcomes** observed when moving from a monolithic approach to the Hive:

| Before (Monolithic approach) | After (Hive architecture) |
| --- | --- |
| Saturated single context | DAG-fragmented execution |
| One monolithic analysis session | Bounded tasks with dependencies & fan-out |
| Single-model dependency | SLM/LLM specialization & multi-model failover |
| Full artifacts stuffed in prompt | Lightweight references + GridFS persistence |
| Manual recovery after disconnects | Renewable leases & idempotent checkpoints |

### Engineering Lessons from Building Autonomous AI Systems

1. **Local inference removes the margin for waste:** in the cloud, it is easy to mask poor architecture by paying for more concurrency or massive context windows. On internal hardware, every bloated prompt stalls the queue. Splitting into 2-policy batches and offloading mechanical work to SLMs came directly from that constraint.
2. **Orchestration is a distributed systems problem, not just prompting:** as soon as you introduce parallelism, you face timeouts, expired leases, retries, and duplicate execution risk. Without atomic claims, worker-verified ownership, and idempotency, a multi-agent system becomes fragile.
3. **Heavy state does not belong in the context window:** once artifacts reach a million tokens, prompts should carry pointers and summaries; operational truth belongs in external storage and checkpoints.
4. **Observability and controls must be built in from day one:** inspecting redacted traces, classifying tool risk, and replaying a single step without side effects is what makes debugging production agents viable.

### Limitations and Current Status

**SOC Sentinel** remains an internal **TRC** platform under active development. We are still tuning optimal SLM concurrency on local hardware, refining retry policies, and expanding audit coverage beyond EDR into quality, SLAs, and new domains.
