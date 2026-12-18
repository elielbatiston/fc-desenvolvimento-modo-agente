import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const HERE = dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = resolve(HERE, "../../prisma/schema.prisma");

describe("Prisma cascade invariant", () => {
  it("every_model_with_user_id_declares_on_delete_cascade", () => {
    const source = readFileSync(SCHEMA_PATH, "utf8");
    const violations = collectViolations(source);

    expect(violations).toEqual([]);
  });
});

type Violation = { model: string; reason: string };

function collectViolations(source: string): Violation[] {
  const violations: Violation[] = [];
  const modelRegex = /model\s+(\w+)\s*{([^}]*)}/g;
  for (const match of source.matchAll(modelRegex)) {
    const name = match[1] ?? "";
    const body = match[2] ?? "";
    if (!hasUserId(body)) continue;
    if (name === "User") continue;
    if (!hasCascadeRelation(body)) {
      violations.push({
        model: name,
        reason: `Expected a relation referencing User with onDelete: Cascade. Body: ${body.trim()}`,
      });
    }
  }
  return violations;
}

function hasUserId(body: string): boolean {
  return /\buserId\b/.test(body) || /@map\("user_id"\)/.test(body);
}

function hasCascadeRelation(body: string): boolean {
  if (!/@relation\([^)]*references:\s*\[id\][^)]*\)/.test(body)) return false;
  return /onDelete:\s*Cascade/.test(body);
}
