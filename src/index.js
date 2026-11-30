#!/usr/bin/env node
// Technika11y — Shadow-DOM Auditor CLI
// Root access for everyone.
import { crawl } from './crawler.js';
import { checkAria } from './checks/aria.js';
import { checkXss } from './checks/xss.js';
import { toJson, toConsole, worstSeverity } from './report.js';
import { toSarif } from './sarif.js';
import { toVpatResults } from './wcag.js';

function parseArgs(argv) {
  const args = { url: null, json: false, sarif: false, vpat: false, failOn: 'error', bad: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--sarif') args.sarif = true;
    else if (a === '--vpat') args.vpat = true;
    else if (a === '--fail-on') args.failOn = argv[++i];
    else if (a.startsWith('-')) args.bad = `unknown option ${a}`;   // a typo must not be ignored
    else if (!args.url) args.url = a;
    else args.bad = `unexpected argument ${a}`;
  }
  if ([args.json, args.sarif, args.vpat].filter(Boolean).length > 1) args.bad = 'choose one of --json, --sarif, --vpat';
  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const usage = 'usage: shadow-dom-auditor <http(s)-url> [--json|--sarif|--vpat] [--fail-on error|warn|none]';
  if (args.bad || !args.url) {
    console.error(args.bad ? `${args.bad}\n${usage}` : usage);
    process.exit(2);
  }
  // An unknown threshold must not silently mean "never fail" — that turns a CI gate off.
  if (!['error', 'warn', 'none'].includes(args.failOn)) {
    console.error(`--fail-on must be error, warn or none (got ${JSON.stringify(args.failOn ?? null)})\n${usage}`);
    process.exit(2);
  }
  // Only web pages: a file:// URL would let a scan read local files into the report.
  if (!/^https?:\/\//i.test(args.url)) {
    console.error(`url must be http(s) (got ${JSON.stringify(args.url)})\n${usage}`);
    process.exit(2);
  }

  const nodes = await crawl(args.url);
  const ids = new Set(nodes.map((n) => n.id).filter(Boolean));
  const findings = [...checkAria(nodes, ids), ...checkXss(nodes)];
  const meta = {
    url: args.url,
    scanned: nodes.length,
    shadowRoots: nodes.filter((n) => n.inShadow).length,
  };

  if (args.vpat) console.log(JSON.stringify(toVpatResults(findings), null, 2));
  else if (args.sarif) console.log(JSON.stringify(toSarif(findings, meta), null, 2));
  else console.log(args.json ? toJson(findings, meta) : toConsole(findings, meta));

  const worst = worstSeverity(findings);
  const fail =
    (args.failOn === 'error' && worst === 'error') ||
    (args.failOn === 'warn' && worst !== 'none');
  process.exit(fail ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
