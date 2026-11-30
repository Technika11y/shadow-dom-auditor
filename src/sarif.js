// SARIF 2.1.0 output, so findings become real GitHub code-scanning alerts instead of
// console text. DOM paths have no line numbers, so the page is the artifact and the
// element path is carried as a logicalLocation — which is exactly what SARIF is for.
// GitHub's alert view doesn't display logicalLocations, so the element path also leads the
// message, and a stable fingerprint keeps two findings on one page as two alerts.
import { createHash } from "node:crypto";

const LEVEL = { error: "error", warn: "warning", info: "note" };

export function toSarif(findings, meta = {}) {
  const ruleIds = [...new Set(findings.map((f) => f.rule))].sort();
  return {
    $schema: "https://json.schemastore.org/sarif-2.1.0.json",
    version: "2.1.0",
    runs: [
      {
        tool: {
          driver: {
            name: "shadow-dom-auditor",
            informationUri: "https://github.com/technika11y/shadow-dom-auditor",
            rules: ruleIds.map((id) => ({
              id,
              shortDescription: { text: id.replace(/-/g, " ") },
            })),
          },
        },
        results: findings.map((f) => {
          const where = f.path || "unknown";
          const text = f.inShadow ? `${f.message} (inside a shadow root)` : f.message;
          const fp = createHash("sha256")
            .update(["shadow-dom-auditor", f.rule, meta.url || "", where, f.message].join("\x1f"))
            .digest("hex");
          return {
            ruleId: f.rule,
            level: LEVEL[f.severity] ?? "note",
            message: { text: `[${where}] ${text}` },
            locations: [
              {
                physicalLocation: { artifactLocation: { uri: meta.url || "unknown" } },
                logicalLocations: [{ fullyQualifiedName: where, kind: "element" }],
              },
            ],
            partialFingerprints: { "technika11yFinding/v1": fp },
          };
        }),
      },
    ],
  };
}
