Over the last few months, at TRC, I have been working on an internal agent-based cybersecurity platform. I will not go into names or product details: what matters in this article is not the platform, but the architecture decisions we had to make when the system stopped being a proof of concept.

The initial goal was concrete: automate EDR policy audits to free analysts from repetitive manual reviews. Over time, the scope grew into other security domains, quality, SLAs and verdicts. And as it grew, the main lesson appeared: connecting a model to a few tools is not enough to build a reliable system.

The first version worked. The problem is that it worked at small scale.

## The problem: an agent with tools is not a system

![From a monolithic agent to an agent-based system.](/images/blog/architecture-of-an-agent-based-soc/01-evolution-en.jpeg)

*From a monolithic agent to an agent-based system.*

The first approach was the most direct one: a model connected through MCP (Model Context Protocol) to the tenants that needed auditing, plus search tools and internal utilities.

The first failure showed up quickly. The model could query policies, but it did not necessarily know how to audit them. Without an official reference or a structured procedure, it filled the gaps with criteria that sounded reasonable but were not necessarily correct.

We added a vector knowledge base with official documentation and reusable procedures in the form of skills. That improved judgement, but it did not solve scale. A real audit can involve up to 40 policies per tenant and dozens of baselines. If a single session has to extract the information, retrieve the reference, evaluate every policy and consolidate the result, the context saturates, runtimes explode and any intermediate failure forces too much work to be repeated.

At that point we evaluated three architectures:

1. A monolithic agent with all the tools and all the context. Simple at first, fragile as soon as the use case grows.
2. Several independent agents with no central coordinator. They split the work, but duplicate queries, lose global traceability and make consistent verdicts hard to consolidate.
3. A hierarchical architecture where an orchestrator decomposes the goal into a graph of bounded tasks, with explicit dependencies and a final consolidation.

We chose the third. Not because it was the most sophisticated, but because it was the only one that tackled context, concurrency, recovery and traceability at the same time.

## The constraint that changed everything: local inference

Working with real security configurations, the first constraint was privacy. Prevention rules, tenant identifiers and internal policies could not be sent to external APIs. AI compute had to run on internal infrastructure.

That decision solves one part of the problem but imposes another: locally there is no infinite elasticity. Every unnecessary call and every oversized prompt competes for the same capacity and creates queues.

That is where we abandoned the idea of using a single large model for everything. We started assigning each phase the minimum model size it needs:

- SLMs handle much of the collection, normalisation and tool calling.
- Reasoning LLMs are reserved for contrasting evidence against baselines, evaluating quality and producing verdicts.
- Known validations are solved with deterministic rules, without spending inference.
- The human analyst steps in when there is ambiguity, impact or a sensitive action.

On top of that, no agent is tied to a single endpoint. It can have several models assigned with a fallback policy. If a local server saturates or returns a typed error — timeout, lack of capacity, invalid JSON or truncated response — the runtime can switch to the next available model without aborting the whole mission.

The idea is not to find the "winning model". It is to build a routing system where every task receives exactly the level of intelligence it needs.

## Layered architecture

![Layered architecture: each layer owns one responsibility.](/images/blog/architecture-of-an-agent-based-soc/02-layered-architecture-en.jpeg)

*Layered architecture: each layer owns one responsibility.*

The platform is built with asynchronous Python and separates responsibilities into five layers. The separation is not aesthetic: it avoids coupling data access, knowledge, tools and orchestration, and lets us apply different controls at each point.

| Layer | Responsibility |
|---|---|
| Access and multi-tenant isolation | Authentication, per-tenant permissions on every request and encrypted credential management. |
| Tools and MCP integration | Client pool, routing to the active tenant, credential rotation detection and MCP server registry. |
| Knowledge and skills | Document ingestion, deduplication, vector search in Qdrant and reusable procedures. |
| Orchestration | Runbook and DAG planning, persistent queue, model specialisation and external artifacts. |
| Observability and security | Traceability, sensitive-data redaction, risk classification and tool policies. |

This structure means an agent never has direct access to everything. It receives a task, a limited set of tools, the context it needs and an authorised tenant scope. If something fails, we also know which layer failed.

## Inside the orchestrator: runbooks and DAG

![Orchestrating a mission as a DAG of bounded tasks.](/images/blog/architecture-of-an-agent-based-soc/03-dag-orchestration-en.jpeg)

*Orchestrating a mission as a DAG of bounded tasks.*

When an audit request comes in, a runbook translates the goal into a DAG: a directed acyclic graph of tasks with clear dependencies.

The simplified flow is:

```text
Request
  -> extraction and normalisation
  -> assignment checks
  -> baseline retrieval
  -> batch auditing
  -> consolidation and verdict
```

In detail:

1. Extraction: tenant policies are queried through MCP and normalised into a manifest.
2. Assignments: members and host groups are verified in bounded batches when the policy requires it.
3. Baseline: the official reference applicable to each policy type is retrieved from Qdrant.
4. Batch auditing: evaluation is split into small batches, currently two policies, with a bounded character budget.
5. Consolidation: findings, scores and quality or SLA metrics are aggregated.

Batch size is not a minor detail. If a batch fails due to a timeout, missing identifiers or truncated output, the engine automatically falls back to one-by-one evaluation. That way a policy is never discarded just because its whole batch failed.

This pattern — fan-out, batch and individual fallback — let us balance speed and reliability. Uncontrolled parallelism saturates local infrastructure; processing everything sequentially makes the system too slow. The architecture has to find the middle ground and, above all, recover well when it gets things wrong.

## Concurrency, leases and failure recovery

![Leases, heartbeat and recovery: ownership expires, work survives.](/images/blog/architecture-of-an-agent-based-soc/04-leases-and-recovery-en.jpeg)

*Leases, heartbeat and recovery: ownership expires, work survives.*

Running agents in parallel on local infrastructure demands a strict scheduler. Our dispatcher coordinates tasks through a persistent queue and renewable leases.

A worker only claims a task when all its dependencies have finished. The claim is atomic and generates a unique execution identifier with an expiry time. While it works, the worker renews the lease with heartbeats before a third of its duration elapses.

If the process crashes or hangs, a recovery loop detects the expired lease and re-queues the task with exponential backoff.

The delicate case is what happens if the lease expires while the original worker is still alive. Every renewal checks the task identifier, the owning worker and that the lease is still valid. If another worker has already claimed the task, the straggler loses ownership and can neither keep renewing it nor overwrite its state.

On top of that, extraction and audit tasks are designed to be idempotent, backed by manifests and checkpoints. The goal is to minimise duplicated executions and inconsistencies.

There are also explicit intermediate states. A task can yield execution while waiting for child subtasks generated by fan-out, or pause if it requests an external action that requires human approval.

At this point, the system stops looking like a chatbot with tools. It looks much more like a distributed system.

One edge case deserves a mention: the stale worker. If a worker loses its lease, another claims the task and the first one finishes late, can its write overwrite the good result? In our case, no — and no fencing token was needed: every closing write is conditional. It only applies if the owning worker, the running state and a still-valid lease all match; if anything does not line up, the update changes nothing. It is the same effect fencing aims for, achieved with a predicate in the write itself.

## Breaking the context window: artifacts and checkpoints

![The prompt carries pointers, not operational truth.](/images/blog/architecture-of-an-agent-based-soc/05-context-vs-artifacts-en.jpeg)

*The prompt carries pointers, not operational truth.*

In complex audits, intermediate artifacts can reach a volume equivalent to a million tokens. Passing all of that through a local model's conversational history is unfeasible. Worse, any interruption would force the whole extraction to be repeated.

The solution was to move heavy data out of the context:

- Every extraction generates an idempotent manifest linked to the normalised query parameters.
- Full JSON payloads are persisted in GridFS, outside the agent's memory.
- Lightweight references circulate between DAG steps; each agent reads only the block it needs to evaluate.
- Progress is recorded through per-mission and per-task checkpoints.

If a connection drops or a lease expires, the system resumes from the last valid checkpoint without repeating MCP calls that already completed.

This decision changed how we think about context. The prompt should not carry the complete operational truth; it should carry pointers, summaries and the minimum information needed to decide the next step. The truth lives in external storage, immutable and recoverable.

## LLMOps, observability and agent security

Operating agents in cybersecurity requires controls over the AI itself, not just over the audited systems.

Around the orchestrator we maintain an LLMOps layer — idea and design by my colleague [Daniel Lillo Barrado](https://www.linkedin.com/in/daniellillo/) — with asynchronous trace logging per run and span, tool risk classification, automatic redaction of secrets and personal information before persisting data, and deterministic checks over the traces. Without that observability, debugging agents with local models would have meant working blind.

It is also possible to reconcile a mission's state with its traces and replay a specific call without re-executing tools. That is fundamental for debugging: when an agent produces a strange result, you need to know what data it saw, which skill it applied, which model answered and which tool ran.

The second layer is security and guardrails. Policies bound which tools each agent may invoke and within which authorised tenant. Allowing a read query is not the same as allowing an action that modifies a system. The more autonomy you grant, the more explicit permissions, traceability and human approval must be.

## A mission, end to end

All of the above sounds good in the abstract. Let us see how it behaves together on a concrete mission. The example is illustrative and anonymised, but it follows the real flow of the system: an endpoint policy audit for one tenant.

1. **Request.** An analyst asks to review a tenant's policies. The request does not launch a giant prompt: it creates a persisted mission, with its runbook, its tenant and its traceability from the very first second.
2. **Extraction.** An extraction task, backed by MCP tools, fetches the policies and stores them as immutable, integrity-checked artifacts. What travels to the rest of the mission is not the full records, but a manifest with pointers to those artifacts.
3. **Decomposition.** The orchestrator expands the runbook into a DAG: one evaluation task per policy batch, each with context bounded to its batch and its corresponding baseline. No task sees the whole tenant; each sees exactly what it needs to decide.
4. **Parallel evaluation.** Specialist agents evaluate their batches with local models. Each task claims its lease, renews it with heartbeats and produces its own result artifact. If a task fails — a model timeout, output that does not validate — it retries alone with backoff; the rest of the mission never notices.
5. **Deterministic consolidation.** When the DAG finishes, aggregation is not done by another model opining over summaries: deterministic code reads the evaluation artifacts, matches identifiers, computes scores and detects truncation. The model judges cases; the system does the arithmetic.
6. **Report.** The result is a report with findings, evidence linked to the original artifacts and mission metrics. If an analyst marks a result as incorrect, that feedback stays anchored to the exact row and feeds agent improvement, without rewriting the report.

The difference from the monolithic agent is not that there are now more models. It is that every failure has a blast radius of one task, every decision has linked evidence and every step can resume without repeating the whole mission.

## Before and after

We do not yet have formal comparative latency or cost benchmarks we can publish. What we can describe are the design results observed when migrating away from the monolithic approach:

| Before | After |
|---|---|
| One saturated context | DAG-fragmented execution |
| A single analysis session | Bounded tasks with dependencies and fan-out |
| Dependence on a single model | SLM/LLM specialisation and multi-model fallback |
| Full artifacts inside the prompt | Lightweight references and external persistence |
| Manual recovery after interruptions | Renewable leases and idempotent checkpoints |
| Tools connected without enough judgement | Skills, knowledge and deterministic validations |

The improvement did not come from a specific model. It came from distributing responsibilities.

## Engineering lessons

The first lesson is that local inference removes the margin for waste. In the cloud it is easy to hide a bad design by paying for more concurrency or huge context windows. On internal infrastructure, every oversized prompt blocks the queue.

The second is that orchestrating agents is a distributed-systems problem, not just a prompting one. As soon as there is parallelism, timeouts, expired leases, retries and double-execution risk appear. Without atomic claims, verified ownership and idempotency, the system becomes fragile.

The third is that heavy state does not belong in the context window. Agents should exchange references and summaries; full artifacts should live outside, with checkpoints that allow resuming.

The fourth is that observability and controls are part of the initial design. Being able to inspect redacted traces, classify each tool's risk and replay a step without side effects is what lets you operate agents with confidence.

And the fifth is that the advantage is not only in the model. It is in the skills, connectors, internal knowledge, validation and orchestration capacity around it.

## Limitations and pending work

The platform is still evolving. We are still tuning the optimal concurrency limit with local models, refining retry policies and expanding coverage beyond the initial case.

There is also important measurement work left. Knowing whether the model gets it right is not enough; we need to measure cost per audit or incident, time to verdict, percentage of cases resolved without escalation, retries, consistency across runs and analyst time freed.

That is probably the next frontier: moving from an architecture that works to one that can demonstrate, with data, how much each automated decision costs and how much value it adds.

## Conclusion

When we started, the question seemed to be which model we should use. Over time, the question changed: what architecture lets several models, skills, tools and people work together without losing control?

One model was not enough because the problem was never only about intelligence. It was a problem of scale, context, concurrency, privacy, recovery and governance.

Central intelligence decides. Specialist agents execute. And architecture is what makes all of it operable.
