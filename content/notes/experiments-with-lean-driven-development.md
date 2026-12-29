---
title: "Experiments with Lean Driven Development"
date: "2026-12-29"
summary: "Testing Lean 4 specs (lean-driven-development) and Quint concurrency checks (quint-verify) with coding agents on four real tickets: what worked and didn't."
tags: [lean4, formal-verification, coding-agents, quint, testing]
---

Lately I've been thinking about a problem I keep running into with coding agents: getting them to stop making subtle business-logic mistakes.

Syntax errors aren't really the issue anymore. The harder bugs are off-by-one quota checks, pricing edge cases, routing precedence rules, or state transitions that can leave something stuck. Regular unit tests don't always catch these either, because if the same LLM writes both the code and the tests, it usually carries the same misunderstanding into both.

So I ran an experiment. I wanted to see if I could use Lean 4, a theorem prover, in a spec-first workflow for coding agents, similar to TDD. I built a cross-agent plugin called [lean-driven-development](https://github.com/nimeetshah0/lean-driven-development), paired it with a companion plugin called [quint-verify](https://github.com/nimeetshah0/quint-verify) (built on [Quint](https://quint-lang.org/)) for async and concurrency bugs, and had a colleague pilot both on four real production tickets.

Here's what I built, what worked, and what didn't.

## My motivation and goal

My main goal was pretty straightforward: I wanted coding agents to stop making mistakes in business logic, with as little extra code and friction as possible.

A few practical constraints shaped what I built:

- **Rules have to come first.** I don't think most engineers (or agents) will have the discipline to add formal specs after the code is already written. The workflow needed to start by clarifying the rules in Lean before writing production code.
- **No manual test harnesses.** I didn't want anyone maintaining giant files of handwritten JSON test cases just to prove the Lean spec and the production code match.
- **Works with existing languages.** I wanted it to work on normal TypeScript and Elixir repos (or any other language via a custom command) without requiring people to know Lean deeply.

## What the plugin looks like

The plugin ships a skill, a set of agent rules, and a three-command CLI (`ldd init`, `ldd sample`, and `ldd verify`) that works with Claude Code, Codex, Antigravity, and `npx skills add`.

To use it on a flow, you only maintain three things: a pure Lean 4 spec (`formal/<Namespace>/<Flow>.lean`), a pure host function in your codebase, and a one-line binding in `ldd.json`. If a repo doesn't want `formal/` or `ldd.json` committed, it also supports an out-of-repo config via `--config` or `LDD_CONFIG`.

The workflow has four steps:

1. **Triage and clarify.** LDD is opt-in, not something to run on every ticket. First the agent checks whether the ticket actually has pure, discrete, high-consequence rules (like billing, quotas, permissions, routing, or state transitions). UI, CRUD, floats, and I/O skip LDD, and async or multi-tab flows go to `quint-verify` instead. If LDD fits, the agent asks clarifying questions about edge cases and invariants upfront.
2. **Write the Lean spec and review concrete examples (`ldd sample`).** The agent writes the Lean types, decision function, and safety theorems, builds them, and runs compiled Lean against boundary inputs. Instead of asking a human to sign off on Lean code or a summary of the theorems, the agent turns the outputs into a plain-English scenario walkthrough (`input -> expected decision`) that even a non-engineer can read and validate. No host code gets written until someone approves those scenarios.
3. **Audit proofs and run auto-fuzzing (`ldd verify`).** Once the scenarios are approved, the agent implements the pure function in TypeScript (`node`), Elixir (`mix run --no-start`), or any language via `hostCommand`, and binds it in `ldd.json`. Running `ldd verify` does two things:
   - **Proof and shortcut checks:** A Lean kernel auditor checks for `sorry`, `native_decide`, custom axioms, `@[implemented_by]`, `@[extern]`, `unsafe`, `partial`, `opaque`, `Nat` subtraction pitfalls (since `(3 : Nat) - 5 = 0` in Lean), and makes sure every bound function actually has non-trivial theorems. It also maintains a lockfile (`theorems.lock.json`) with theorem AST hashes so an agent can't quietly weaken a theorem or tweak the Lean spec to match buggy host code.
   - **Type-driven differential fuzzing:** `ldd` inspects the Lean types along with integer and string literal constants, then runs output-guided evolutionary fuzzing across 2,000+ inputs against both compiled Lean and the host function. It also warns on thin branch coverage, flags unbound exports in bound files, and prints external call sites so you remember to check the wiring around the function.
4. **Mutation check (`ldd verify --mutate`).** `ldd` mutates the bound host functions (and their same-file callees) to confirm the fuzz corpus actually catches broken code instead of passing by accident.

For async flows, caches, retries, and multi-tab state, the companion `quint-verify` plugin writes temporary Quint models under `/tmp/quint-verify/` (keeping the repo clean), asks the agent to check the real backend write path instead of local fakes, requires reproducing counterexamples live against real code before calling anything a bug, and labels results explicitly as `EXHAUSTIVE PASS`, `SAMPLED PASS`, or `UNPROVED` along with any `@assumes` exclusions.

## Testing it on real tickets

After trying LDD on a Chrome extension's subscription/quota rules and an Elixir routing module, I asked a colleague to run a pilot on four real production tickets:

- **LDD** on two rule-heavy tickets: one covering pricing, tax, and minimum quantities, and another covering import-status rules.
- **Quint** on two async/multi-tab tickets, plus a third ticket where the agent decided to run Quint alongside LDD.

Here is how the four tickets broke down:

| Tool                        | Tickets | What it found                                                                                                                                                                                                          | Time and friction                                                                                   |
| --------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| **LDD (Lean 4)**            | 2       | 0 code bugs. Caught 4 edge-case decisions on one ticket (1 changed by the reviewer) and 3 design gaps on the other (including a permanent-lock path that was also in an earlier prototype).                            | ~4 to 9 min writing the spec, ~15s per `--mutate` run, plus 10 to 57 min waiting on human sign-off. |
| **Quint (`quint-verify`)**  | 3       | Real concurrency bugs on 3 out of 3 tickets that tests and reviewers missed: a multi-tab overwrite during an in-flight retry, an A-B-A lost edit (reproduced live), and a platform lost-update race.                   | ~5 to 50 min modeling; 5 to 25s per check.                                                          |
| **Code review and reading** | 4       | ~21+ bugs, almost all outside the verified cores: wrong arguments at call sites, unbound parsers, UI gating, cache invalidation, and a cross-service unit bug (`8.25%` stored as `0.0825` and divided by `100` again). | Regular PR review rounds.                                                                           |

## What worked

### Catching product and design gaps early

LDD found zero implementation bugs in the host code. Every proof held across commits, and differential fuzzing plus mutation testing stayed green.

That wasn't what I expected, but LDD still ended up being useful in a different way. On both LDD tickets, going through concrete scenarios before coding caught real product and design gaps. On one ticket, seeing the concrete output made the reviewer change the rule for a stale typed rate so it gets refused instead of silently dropped. On the other, formalizing the transitions caught a permanent-lock state that had already made it into a prototype.

Once the rules were clear, the LLM wrote the pure host code cleanly. The main value of LDD wasn't catching typos in TypeScript or Elixir. It was catching missing edge cases before any code got written.

### Auto-fuzzing instead of manual test cases

Reflecting Lean types and literals directly into an evolutionary fuzzer worked really well. Differential fuzzing and `--mutate` ran in about 15 seconds on both TypeScript and Elixir, and nobody had to write or maintain manual test fixtures.

### Quint for concurrency bugs (with live reproduction)

Quint was the real bug catcher in this pilot. On 3 out of 3 tickets, it found genuine concurrency issues that existing tests and reviewers missed. For example, on one ticket, retrying after a failed refresh re-enabled the UI controls while the retry was still in flight, which let a second tab overwrite state it never saw.

Making the agent replay counterexamples against the real code was important too. Across those three tickets, the initial violations included three model mistakes, one harmless guard violation, and three actual bugs. Live reproduction filtered out the noise before anyone wasted time on false positives.

## What didn't work

### Most real bugs were in the wiring, not the pure core

This was the biggest surprise from the pilot.

Across the four tickets, code reviewers still found more than 20 bugs, and almost all of them were around the verified core. On one ticket, a rate-conversion function was proved right in Lean, but a call site passed an already-normalized rate into it instead of the raw typed rate. On the same ticket, the parser feeding the proved function wasn't bound, and that's where a three-decimal-place bug slipped through.

The worst bug of the whole run wasn't caught by Lean or Quint at all. An upstream service stored `"8.25%"` as `0.0825`, and checkout divided by `100` a second time. Someone caught it just by reading the other repo.

Proving a pure function doesn't protect you if the caller passes the wrong input, if an unbound parser mangles the data first, or if a late requirement change gets patched in the surrounding code instead of updating the spec.

### Running LDD by default is too heavy

Even with minimal boilerplate, LDD adds roughly 3x to 5x extra spec and proof code for the verified slice, plus a human sign-off round-trip. In interactive work, answering the scenario questions took about 10 minutes. In a supervised headless run, waiting in a decision queue held up a ticket for 57 minutes.

That cost isn't worth it for normal tickets. LDD really only makes sense as an opt-in tool when a ticket has tricky business rules and open edge cases.

### Calling sampled simulation "proved"

Every Quint run in the pilot used randomized simulation (3,000 to 20,000 samples), not exhaustive checking. When an exhaustive backend was tried later on one model, an invariant that passed 20,000 samples came back as `VIOLATED` with no counterexample, which most likely meant the solver just couldn't prove it.

If a tool reports simulation as "proved", people will trust it for the wrong reasons. It has to be clear about `EXHAUSTIVE PASS` vs. `SAMPLED PASS` vs. `UNPROVED`, and list any assumptions or exclusions right in the summary.

### Modeling local fakes instead of the real backend

On one Quint ticket, the agent built its model from an in-memory fake provider in the frontend repo instead of reading the real backend write path. Because the fake left out a real side effect, the model missed the exact same thing, and code review had to catch it later.

## Takeaways

- **Use Lean to clarify requirements before coding, not to catch LLM typos.** Coding agents are already pretty good at turning a clear pure spec into TypeScript or Elixir. They struggle much more with ambiguous rules and the wiring around the pure code.
- **Try Quint before Lean if you work on web or backend apps.** Async retries, stale caches, and multi-tab races are much harder for humans and unit tests to catch than pure conditional logic.
- **Keep LDD opt-in.** Save it for high-consequence pure rules with real edge cases, and keep sign-off based on concrete input/output scenarios rather than prose.
- **Pay attention to the seams.** Bind parsers and unit conversions on the data path, add integration tests at caller seams, read real upstream code instead of local mocks, and keep normal code review in place.

## Try it out

Both plugins are open source on GitHub:

- [nimeetshah0/lean-driven-development](https://github.com/nimeetshah0/lean-driven-development)
- [nimeetshah0/quint-verify](https://github.com/nimeetshah0/quint-verify)

Contributions are welcome! If you give it a shot or have any questions or comments, please [open a GitHub issue](https://github.com/nimeetshah0/lean-driven-development/issues) and let me know how it goes.
