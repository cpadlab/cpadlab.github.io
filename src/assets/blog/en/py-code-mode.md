# From MCP Tool Calls to Python Programs: Building CodeModePy

An agent needs to inspect a directory through a filesystem MCP server: list the files, read the interesting ones, count how many contain a marker. With the usual approach, every step is a model call: generate the arguments, wait for the answer, interpret the result, decide what to do next. The logic coordinating the tools lives in the prompt, and every intermediate result comes back into context even though the model only cares about the final answer.

The problem is not MCP. It is where that coordination logic lives.

## From one-off calls to Code Mode

![One-off MCP calls versus one Python program](/images/blog/code-mode-py/01-tool-calls-vs-code-mode-en.jpeg)

Cloudflare gave the alternative a name: Code Mode. Instead of giving the model a list of tools to invoke one by one, you give it a code API. The model writes a short program that calls those tools as functions, with variables, loops and conditionals, and that program runs in an isolated environment. Tool calls cross back to the host, which holds the connection and the credentials.

In Cloudflare's implementation the model writes TypeScript and it runs in a fresh V8 isolate per execution, with no filesystem, no environment variables and no network unless explicitly granted. It is a very clean design, and it is TypeScript because their platform is JavaScript.

Much of the agent ecosystem, however, lives in Python: the SDKs, the frameworks, the people training and evaluating small local models. If your agent is Python, Code Mode in TypeScript forces you to run a second runtime just to execute model-generated code. I wanted to bring the same model to the Python ecosystem, and that is where CodeModePy comes from.

With Code Mode, the task above stops being a conversation and becomes a program:

```python
listing = list_directory(path=".")
entries = listing["content"].splitlines()
result = {"count": len(entries), "sample": entries[:5]}
```

The MCP calls do not disappear. What disappears is the need for the model to intervene at every intermediate step: it expresses the flow once, the program runs it, and only the result comes back.

## Building CodeModePy: three separate responsibilities

The first decision was to separate three things that usually get mixed together: generating the API, binding it to a connection, and executing code. Each has its own layer, and that separation lets you use the library with no model involved, as a typed MCP client generator for conventional Python applications.

### Generation: from JSON Schema to Python interfaces

![From MCP schema to a typed Python API](/images/blog/code-mode-py/02-mcp-to-python-en.jpeg)

CodeModePy connects to MCP servers over stdio or Streamable HTTP, reads their tools and generates a normal Python module: one async function per tool, keyword-only parameters typed from the JSON Schema, docstrings taken from the server's descriptions, and a generated return type when the server publishes an output schema.

Two details turned out to matter more than expected. The first is that most MCP servers define their objects inline, without `$defs`, so without extra work complex parameters degrade to `list[dict[str, Any]]`. The converter synthesizes named TypedDicts for those objects, keeping the server's original keys in the payload even when the Python name is snake_case. The second is determinism: regenerating the module for an unchanged server produces exactly the same file, byte for byte. That lets you version the generated code and review it in diffs like any other file in the repository, instead of treating it as an ephemeral artifact inside the prompt.

Trying it is one command:

```bash
pip install codemodepy
pycodemode generate --command "npx -y @modelcontextprotocol/server-filesystem ." --output filesystem_api.py
```

### Binding: separating definition from connection

![Host process, broker and execution runtime](/images/blog/code-mode-py/03-host-and-runtime-en.jpeg)

Generated functions take the client as their first argument, so they can be used directly in normal Python code. To run model programs, the binding attaches them to a live connection and exposes them as client-free functions, asynchronously or through a synchronous facade that hides the event loop in its own thread. The connection and the credentials stay in the host process: executed code does not need to receive them, because its calls go through that connection.

### Execution: three strategies, different guarantees

![Three executors with different isolation guarantees](/images/blog/code-mode-py/04-executors-en.jpeg)

Python has no lightweight equivalent of V8 isolates, and calling an `exec` with trimmed builtins a sandbox is how incidents happen. That is why there are three executors and the documentation states what each one protects:

- **In-process**, with AST validation, restricted builtins and a timeout. It is containment for cooperative code, not a security boundary against hostile code.
- **Monty**, Pydantic's restricted interpreter written in Rust: it runs a subset of Python, with no direct filesystem, network or environment access, and mandatory time and memory limits. Tool calls are delegated to the host.
- **Disposable CPython subprocess**, full Python confined by the operating system: bubblewrap on Linux, Seatbelt on macOS and Job Objects on Windows, the latter with resource limits but without the filesystem and network isolation of the other environments. A host-side broker validates every call, can ask for human approval per tool, redacts secret patterns on a best-effort basis, and caps the total byte and call budgets.

And what no sandbox solves: if you expose a destructive tool with broad credentials, model code can use it. Isolation protects the host from the code, not the tools from the model. Hence the approval hook and the least-privilege recommendation.

## What I had to get right: the tracer that stepped on coverage

![End-to-end execution of a model-written program](/images/blog/code-mode-py/05-end-to-end-en.jpeg)

The suite passed on my machine with Python 3.14 at 100% coverage, and CI failed on 3.11, 3.12 and 3.13 with thirteen sandbox lines uncovered. Tests were not missing: the in-process executor installs its own tracer with `sys.settrace` to enforce the timeout, and in doing so it stepped on the tracer coverage uses on those versions, blinding the lines executed inside. On 3.14 coverage uses `sys.monitoring` and the problem was invisible.

The fix was to chain the previous tracer instead of replacing it, filtering out the sandbox's synthetic frames so the timeout still cuts tight loops, and formatting errors after restoring the original tracer. It is the kind of bug that only shows up when you run the same suite across four Python versions with a 100% coverage gate, and it is why that gate exists in CI: not as a trophy, as a detector.

## When I would use Code Mode, and when I would not

I would use it when the task combines several tools with logic in between: filtering, joining results, repeating an operation over a list. There the program saves model round trips and keeps intermediate results out of context. I would also use generation alone, without execution, when I want a typed, reviewable MCP client in a normal Python application.

I would not use it for a single simple call, where the program is ceremony with no benefit, and I would not expose destructive tools to model code without an approval hook and scoped credentials, however isolated the executor. Monty when the Python subset is enough and I want strong isolation at low cost; subprocess when I need full CPython and accept the confinement differences between platforms; in-process only for trusted code.

## Status

CodeModePy 0.1.0 is published on [PyPI](https://pypi.org/project/codemodepy/), requires Python 3.11 or later, and the Monty executor ships as an optional extra, `pip install "codemodepy[monty]"`. The [repository](https://github.com/cpadlab/pycodemode) includes runnable examples for generation, binding and executors, the security policy with each executor's exact guarantees, and trusted publishing from GitHub Actions. CI enforces 100% coverage on Python 3.11 to 3.14.

It is a first release, but not a prototype: tested against real MCP servers. Next step is hearing what people who try it miss.
