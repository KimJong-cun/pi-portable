---
name: memory-brain
description: Local-first long-term memory skill for Codex-style hosts. Use when the user says or implies things like remember this, save this context, continue in another thread, continue the same project, recall what we did before, my name is, default to Chinese, this project should follow a stable rule, or shares a durable experience, reflection, lesson, or belief that should influence future answers. Use it to remember stable user information, project constraints, session handoff context, durable decisions, personal experiences, reflections, and to recall prompt-ready context before continuing work.
---

# Memory Brain

Use this skill when the user wants persistent memory that is local, inspectable, and separated into `global`, `project`, and `session` scopes.

## Use It For

- Natural-language requests like “记住这个”, “保存上下文”, “我一会换线程继续”, “继续刚才那个项目”, “我的名字叫…”, “以后默认中文回答”, “这件事让我意识到…”, “我的经历是…”
- Remembering stable user preferences such as language and answer style
- Remembering project rules such as minimal-change constraints
- Persisting session-only instructions that should not become global defaults
- Recalling context before a complex or multi-step task
- Summarizing a completed session into reusable project memory
- Diagnosing memory state with `status`, `doctor`, and `inspect`

## Runtime Contract

Use two physically separate stores:

- Global store: `~/.memory-brain`. Keep only cross-project user preferences, stable identity, durable experiences, reflections, and recurring beliefs here.
- Project store: `<project-root>/.codex/memory-brain`. Keep project and project-session memories here so they move with the project directory.

Resolve `<project-root>` as the nearest parent containing `.git`; when no Git root exists, use the workspace root explicitly selected for the task. Never use a broad parent such as the desktop merely because it is the process working directory. Initialize a missing project store with `memory-brain init --home "<project-root>/.codex/memory-brain" --defaults` before its first read or write. Do not migrate or delete legacy memories automatically.

Core commands:

```bash
# Recall both stores, then merge and deduplicate context blocks.
memory-brain recall --home "~/.memory-brain" --task "<task>" --workspace "<project-root>" --session "<session_id>"
memory-brain recall --home "<project-root>/.codex/memory-brain" --task "<task>" --workspace "<project-root>" --session "<session_id>"

# Route writes explicitly by scope.
memory-brain remember --home "~/.memory-brain" --scope global --text "<global-memory>" --workspace "<project-root>" --session "<session_id>"
memory-brain remember --home "<project-root>/.codex/memory-brain" --scope project --text "<project-memory>" --workspace "<project-root>" --session "<session_id>"
memory-brain remember --home "<project-root>/.codex/memory-brain" --scope session --text "<session-memory>" --workspace "<project-root>" --session "<session_id>"
memory-brain summarize-session --home "<project-root>/.codex/memory-brain" --session "<session_id>" --workspace "<project-root>"
```

Hosts should invoke the `memory-brain` command directly. Do not wrap it as `memory-brain node ...` or prefix it twice.

## Natural Language Triggers

This skill should trigger for both Chinese and English requests such as:

- 记住这个
- 保存一下当前上下文
- 我一会换线程继续
- 继续刚才那个项目
- 我们刚才做到哪了
- 我的名字叫…
- 以后默认中文回答
- 这个项目不要引入新依赖
- 这件事让我意识到…
- 我的经历是…
- 我长期认为…
- remember this
- save this context
- continue this later
- continue the same project
- what did we do before
- my name is ...
- default to Chinese
- this taught me ...
- my experience is ...
- I believe ...

## Host Workflow

1. Resolve the actual project root and its project memory home. Initialize the project store if absent.
2. Before substantial project work, recall from both the global store and the project store. Merge and deduplicate the returned `context_blocks`, with session context taking priority over project context and project context over global context.
3. Route every write explicitly: global facts to the global store with `--scope global`; project facts to the project store with `--scope project`; temporary project-session facts to the project store with `--scope session`.
4. Never write repository-specific rules, architecture, decisions, progress, paths, or handoff state into the global store.
5. Do not write casual chat, temporary emotions, or low-confidence guesses into long-term memory.
6. At topic or session end, summarize the session into the project store.

## Memory Rules

- Scope priority: `session > project > global`
- Layer preference for recall: `L0`, then `L1`, then `L2`, and `L3` only when needed
- Prefer `project` scope for repo-specific rules
- Prefer `global` scope for cross-project user preferences
- Prefer `session` scope for temporary boundaries like “this round only give a plan”
- Project and session scopes must use `<project-root>/.codex/memory-brain`; global scope must use `~/.memory-brain`
- A project-local `global` record is invalid routing; a repository-specific record in the user-global store is also invalid routing

## When To Skip Writes

Do not persist:

- Small talk
- One-off phrasing
- Unconfirmed facts
- Tool noise
- Information useful for only a single immediate answer

## Initialization

If the runtime is not initialized yet:

```bash
memory-brain init --home "~/.memory-brain" --defaults
memory-brain init --home "<project-root>/.codex/memory-brain" --defaults
```

If the skill bundle is not installed in Codex:

```bash
memory-brain install-skill --host codex
```

If the user is on Claude instead:

```bash
memory-brain install-skill --host claude
```
