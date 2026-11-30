# Shadow-DOM Auditor

> Pierces shadow DOM to surface **accessibility defects and injection-sink smells that
> conventional scanners walk right past** — because most crawlers never cross a shadow boundary.
>
> Part of the **Technika11y** suite · *Root access for everyone.*

[![ci](https://github.com/technika11y/shadow-dom-auditor/actions/workflows/ci.yml/badge.svg)](https://github.com/technika11y/shadow-dom-auditor/actions/workflows/ci.yml)
![status](https://img.shields.io/badge/status-pre--alpha-orange)
![license](https://img.shields.io/badge/license-Apache--2.0-blue)

---

## Quick start

```bash
git clone https://github.com/technika11y/shadow-dom-auditor && cd shadow-dom-auditor
npm install
npx playwright install chromium
node src/index.js https://example.com
```

## Status — read this first

**Pre-alpha (`v0.2.0-alpha`). Honest state of the code:**

| Capability | State |
|---|---|
| Shadow-DOM traversal (pierces open shadow roots, recursively) | ✅ works |
| ARIA: interactive role missing an accessible name | ✅ works |
| ARIA: `aria-labelledby`/`aria-describedby` → missing id (incl. **cross-root idref** detection) | ✅ works |
| ARIA: positive `tabindex` focus-order smell | ✅ works |
| ARIA: `aria-hidden` on a focusable element (keyboard-reachable but AT-invisible) | ✅ works |
| ARIA: invalid role token, unnamed `role="img"`, duplicate light-DOM `id` | ✅ works |
| Injection smells: inline event handlers, `javascript:` URLs | ✅ works (heuristic) |
| **SARIF 2.1.0 output** (`--sarif`) — findings become GitHub code-scanning alerts | ✅ works, tested |
| **VPAT export** (`--vpat`) — maps findings to WCAG 2.2 criteria for `vpat-generator` | ✅ works, tested |
| **GitHub Action** (`uses: technika11y/shadow-dom-auditor@<sha>`) — scan a URL, write SARIF; inputs passed by env, never interpolated | ✅ works — dogfooded on every push to [technika11y.github.io](https://github.com/technika11y/technika11y.github.io) |
| Claiming "Supports" from a clean automated scan | ❌ refused by design — automation can disprove a criterion, never prove one |
| Real DOM-XSS taint tracking (source→sink dataflow) | ⚠️ **not built** — [roadmap](#roadmap) |
| Closed shadow roots | ❌ out of scope (not reachable by design) |

This table is the project's honesty contract: it says exactly what runs and what doesn't. If a
row here ever overstates the code, that's a bug — file it.

## Why it exists

Two different tools normally have to look at a page — a security scanner and an accessibility
checker — and **both** typically stop at the shadow boundary. Web Components hide real defects in
there:

- an `aria-labelledby` inside a shadow root **can never resolve** to an id in the light DOM (or
  another shadow root) — a whole class of broken names that light-DOM checkers can't even see;
- inline event handlers and `javascript:` URLs injected into a component's shadow template are
  invisible to a crawler that doesn't descend.

Shadow-DOM Auditor descends, and reports both classes from one pass — the thesis of the whole
suite (*security and accessibility are one discipline*) in running code.

## Install

```bash
npm install
npx playwright install chromium   # one-time browser download
```

## Usage

```bash
# human-readable
node src/index.js https://example.com

# machine-readable, and fail CI on any error-severity finding
node src/index.js https://example.com --json --fail-on error
```

Exit codes: `0` clean (per `--fail-on`), `1` threshold exceeded, `2` usage/runtime error — so it
drops straight into a pipeline.

Example output:

```
shadow-dom-auditor — https://example.com
3 finding(s), 2 inside shadow roots
  ERROR aria-idref-broken [shadow]  aria-labelledby="title" points to an id that does not exist (shadow-DOM scope — cross-root idrefs never resolve)
        at body > my-widget > input
  WARN  inline-event-handler [shadow]  inline onclick= handler — blocks a strict CSP and is a classic injection sink
        at body > my-widget > button
```

## Use it as a GitHub Action

Scan a page on every push and land the findings in your repository's **Security** tab:

```yaml
permissions:
  contents: read
  security-events: write   # needed to upload SARIF

jobs:
  a11y:
    runs-on: ubuntu-latest
    steps:
      - uses: technika11y/shadow-dom-auditor@<commit-sha>   # pin to a full SHA
        with:
          url: https://example.com/
          fail-on: error
      - uses: github/codeql-action/upload-sarif@<commit-sha>
        if: always()               # upload findings even when the scan fails the build
        with:
          sarif_file: shadow-dom-auditor.sarif
```

Inputs reach the scanner only through environment variables, never interpolated into a shell
script, so a hostile `url` can't become a command. The `url` must be `http(s)`, `fail-on` must be
`error`, `warn` or `none`, and `sarif-file` must be a relative path ending in `.sarif` (and not a symlink). Dependencies
install from the committed lockfile with install scripts disabled.

**Scan pages you trust.** The scanner drives a real Chromium with Playwright's defaults, which on
Linux runners means the Chromium sandbox is off. Point it at your own site (as
[technika11y.github.io](https://github.com/technika11y/technika11y.github.io) does on every push),
not at arbitrary third-party URLs, from a job that holds write tokens.

## Authorized use only

This tool loads and inspects pages you point it at. **Only scan properties you own or are
explicitly authorized to test.** It is a defensive auditing tool; the injection checks are
smell-flags for a human reviewer, not confirmed exploits, and it performs no exploitation.

## Roadmap

- [ ] DOM-XSS taint tracking (source → sink dataflow), replacing the current heuristic smells
- [ ] Slot-projection analysis (light-DOM content assigned into shadow slots)
- [ ] `axe-core` rule bridge for full WCAG mapping
- [x] SARIF output for GitHub code scanning
- [ ] `--budget` gate for the shared Technika11y CI template

## License

[Apache-2.0](LICENSE). See [`SECURITY.md`](SECURITY.md) for responsible disclosure and
[`CONTRIBUTING.md`](CONTRIBUTING.md) to get started.

---

**Part of the [Technika11y](https://github.com/technika11y) suite** · [technika11y.github.io](https://technika11y.github.io/) · security, compliance, and accessibility as one discipline.
