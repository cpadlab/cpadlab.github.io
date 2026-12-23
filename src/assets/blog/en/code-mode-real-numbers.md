# Code Mode with real numbers: the same model, eight times fewer tokens

An agent has to tell me which hosts have not reported for more than 48 hours and also have an open detection. That is two queries and a join. Calling tools one by one, it took 17 minutes and 31 seconds, consumed 506,900 tokens and never delivered the list. Writing a program, 2 minutes and 3 seconds, 35,200 tokens and the answer.

The model was the same. What changed was where the logic coordinating the tools lived.

I recently wrote about how I built [CodeModePy](https://cpadlab.github.io/posts/py-code-mode), a library that brings Code Mode to Python. Since then I have applied that idea in an internal TRC project: an automation platform with a Hive system of AI agents, small local models and a lot of context per task. To be precise: in the platform I applied the concept, not the library runtime. The execution image is Python 3.14 with no third-party dependencies; the proxy and transport are implemented in the runner.

---

## The problem: the model as plumber

With tool calls, every result returns to the context. The model reads it, reasons, asks for the next call and starts again. Pagination, aggregation, joining and counting happen by reasoning over text, sometimes truncated text.

In one mission, a single extraction returned 551,000 characters to the context. With a 256k window, we are asking the model to be a paginator, a spreadsheet and a database, on top of reasoning.

The platform already had ways to contain this, such as specialized agents and artifacts to keep results outside the context. Even so, everything still passed through the model, call by call.

![With tool calls every result returns to the model; with Code Mode only the calculated result returns](/images/blog/code-mode-real-numbers/03-tool-calls-vs-code-mode-en.jpeg)


Code Mode changes the split. The model writes a Python program against a typed API generated from the tool catalog. The program paginates, filters, joins and counts; the calculated result returns to the model. Simplified and with fictional names, the join above looks like this:

```python
stale = search_hosts(last_seen_before=cutoff(hours=48))
open_by_host = count_open_detections(group_by="hostname")

result = [
    {"host": h.name, "open": open_by_host[h.name.lower()]}
    for h in stale
    if h.name.lower() in open_by_host
]
```

---

## How I measured it

Five real missions against the same tenant, with the same local model (a quantized 27B Qwen), the same exact wording and a fresh chat per mission:

1. Tenant overview: hosts, open detections by severity and the most recent ones.
2. Open medium and high detections by host, crossed with the software inventory.
3. Seven days of detections by day and severity, with the trend.
4. Hosts that have not reported and have open detections.
5. This week compared with last week by severity.

Before the numbers, three caveats that change how to read them:

- **This is not a laboratory.** Between one pass and the other, system fixes that the benchmark itself exposed went in. This compares the platform before and after, not the isolated mechanism.
- **The Code Mode pass is the final one.** Development runs, where I found and fixed failures, are not in the totals.
- **The data was live.** Time windows and some state definitions differ between passes, so I compare cost and answer quality, not the absolute detection figures.

---

## Before and after

![Time, tokens and tasks with tool calls and with Code Mode](/images/blog/code-mode-real-numbers/01-totals-en.jpeg)


| Mission | Tool calls | Code Mode |
|---|---|---|
| Tenant overview | 7 min 39 s · 485.5 k · 6 tasks | 1 min 36 s · 32.1 k · 1 task |
| Detections by host | 21 min 7 s · 861.7 k · 7 tasks · partial | 7 min 56 s · 85.2 k · 2 tasks · partial |
| Seven-day series | 7 min 10 s · 143.7 k · 2 tasks · frozen | 5 min 2 s · 66.6 k · 2 tasks |
| Stale hosts | 17 min 31 s · 506.9 k · 6 tasks · no answer | 2 min 3 s · 35.2 k · 1 task |
| Weekly comparison | 5 min 14 s · 198.1 k · 3 tasks | 3 min 14 s · 47.9 k · 1 task |
| **Total** | **~59 min · 2.20 M · 24 tasks** | **19 min 51 s · 267 k · 7 tasks** |

About three times less time and about eight times fewer tokens. With tool calls, two missions ended with a complete useful answer; with Code Mode, four, plus one partial.

![Tokens consumed in each of the five missions](/images/blog/code-mode-real-numbers/02-tokens-by-mission-en.jpeg)


### What happened with tool calls

The tenant overview, the simplest mission, needed 6 tasks. An agent without permission for the hosts tool, three misleading totals from search filter precedence and the same count repeated. The three tasks that tried to count by severity added up to 68 % of the tokens.

The host join asked for three human approvals for **read** operations. The seven-day series sat waiting for manual reconciliation over a call that had not even passed parameter validation. And in the stale hosts mission, the join never had valid data from both sides.

The weekly comparison was the cleanest run, and it still cost 198,100 tokens for twelve counts.

### What changed with Code Mode

In the tenant overview, a single program in a single round obtained hosts, severities and recent detections. The task itself cost 5,300 tokens; the rest of the 32,100 was, by difference, planning and synthesis.

The host join was resolved in one task: 89 stale hosts, 10 with open detections and 4 in the intersection.

The seven-day series finished with the window verified against the data and the current day excluded. The weekly comparison declared that the week was incomplete and normalized by day.

---

## What I had to get right: an error that looked like a zero

Code Mode did not work first time, and the most interesting failures were silent.

In the host join, the first programs used a date filter with invalid syntax. The API returned an error, the program turned it into **zero hosts** and carried on. The incoherence detector fired, but the correction repeated the same filter because the error never reached the model. That run ended up delivering the result, with three failed tasks along the way: 12 minutes and 15 seconds and 141,900 tokens. After injecting a deterministic time reference and fixing the date contract, the same mission took one task, with the identical result.

The seven-day series failed differently. A first version confidently answered a total of 6,652 detections. Checking the timestamps, the series spanned about a hundred days, not seven. The program had asked for a window and nobody had checked that it applied.

From that came the rule that now guides the design: **the model proposes, the system verifies, and when it cannot verify, it must say so**.

- The time window is checked against the dates the data returns.
- A tool error cannot disguise itself as an empty result.
- Artifacts are stored complete and read in bounded pages.
- A synthesis made over a truncated view cannot be presented as authoritative.

A program running without exceptions says nothing about whether it answers the question.

![The model proposes and the system verifies](/images/blog/code-mode-real-numbers/05-model-proposes-system-verifies.jpeg)


---

## Running generated code without trusting it

CodeModePy offers three executors (in-process, Monty and CPython subprocess), each with different guarantees. In the platform the choice was different: every program runs in an **ephemeral Docker container**, with no network, no credentials and no environment variables, a read-only filesystem, an unprivileged user, dropped capabilities and memory, CPU and process limits. If Docker is unavailable, nothing runs on the host.

![The program runs isolated and every call passes through a backend gateway](/images/blog/code-mode-real-numbers/04-sandbox-en.jpeg)


The program only sees the operations the agent is allowed. Before running it, a validator blocks imports outside a short list, dangerous builtins and unauthorized operations. Then every call passes through a backend gateway that checks budget, tenant and whether it reads or writes. Unknown operations are treated as writes, and writing always requires human confirmation, bound to the program hash and expiring after ten minutes.

The limit has to be stated plainly: **the validator is not a strong security boundary on its own**. The real boundary is the hardened container and a gateway that does not trust the program. Credentials stay in the backend. The program asks; the platform decides.

---

## What still does not work

The detections-by-host mission is **partial in both passes**. With Code Mode the total of 185 open medium and high detections is declared, but aggregation by host returns empty and there is no breakdown or cross-check against installed software. The synthesis says so, at 45 % confidence, instead of inventing hosts. The incoherence detector, however, did not fire on 185 detections and zero hosts.

My main hypothesis is that much of those detections have no hostname, but it is unverified. In an earlier development run, the system repeated the same task four times against that empty result, for 23 minutes. What is missing is a retry limit and a different strategy: extract records in batches, see which fields they carry and group locally.

Not everything is resolved in the missions that do finish either:

- In the seven-day series, only 66 of 435 detections had a classified severity on the scale used. The severity trend describes that subset.
- The analysis of that series queried the source again instead of reading the extraction artifact.
- In the weekly comparison, the synthesis claimed a proportion was 92.6 % in both weeks. In the previous week it was 83.1 %.

The program calculated the figures correctly. Interpretation still passes through the model and can still be wrong.

---

## When I would use Code Mode and when I would not

I would use it when the task combines several tools with logic in between: paginating, filtering, joining sources or aggregating. For a single simple call, the program is ceremony. And I would not run it without real isolation, least privilege and approval for writes: the sandbox protects the host from the code, but it does not protect your data from an overly powerful tool.

---

## Conclusions

Code Mode does not make the model smarter. It takes away work it should not be doing by reasoning and gives it to code that can be read, run and verified. In this benchmark, that meant going from 2.20 million tokens to 267,000 and from frozen missions to missions that finish.

It also changed the class of problem. What remains is a field that does not aggregate, a severity scale to close and a misinterpreted percentage: data and interpretation errors I can now see. Running is not verifying. The model proposes, the system verifies, and when it cannot verify, it must say so. The next step is the mission that is still half done.
