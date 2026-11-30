# Changelog

All notable changes to this project are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning follows
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0-alpha] — 2026-11-30

### Added
- ARIA checks: `aria-hidden` on a focusable element, invalid role tokens, unnamed `role="img"`,
  duplicate light-DOM ids.
- `--sarif` (SARIF 2.1.0) output for GitHub code scanning.
- `--vpat`: maps findings to WCAG 2.2 criteria for `vpat-generator`. A criterion the scan found
  clean is left *Not Evaluated*, never *Supports* — automation can disprove, not prove.
- Composite **GitHub Action** (`action.yml`): `url`, `sarif-file`, `fail-on` inputs. Inputs reach the scanner only through environment variables and are validated (`http(s)` URLs, known `fail-on` values), so a hostile input cannot become a shell command.
- README section on using the Action with `github/codeql-action/upload-sarif`.

### Changed
- `package-lock.json` committed; the Action and CI install with `npm ci` (playwright 1.65.1, integrity-checked) instead of resolving `^1.44` at run time.
- All workflow actions pinned to full commit SHAs; Dependabot groups action updates weekly.

### Security
- The CLI exits 2 on an unknown or missing `--fail-on` value (it used to mean "never fail",
  silently switching a CI gate off) and on a non-`http(s)` URL (a `file://` URL could pull local
  files into a report).
- The CLI rejects unknown options (a typo like `--sarf` was silently ignored), extra arguments,
  and conflicting output formats (exit 2).
- SARIF results lead with the element path (GitHub doesn't display logical locations) and carry a
  stable fingerprint, so two findings on one page stay two alerts.
- The Action validates `sarif-file` (relative, no `..`, ends in `.sarif`, not a symlink) and installs with
  `--ignore-scripts`. README now says to scan only pages you trust (Chromium sandbox is off on
  Linux runners). Found in the 2026-11-30 two-agent audit.

## [0.1.0-alpha]

### Added
- Initial pre-alpha release. The README status table is the authoritative list of what works,
  what is heuristic, and what is not built.
