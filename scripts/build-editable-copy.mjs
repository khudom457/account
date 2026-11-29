import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const groups = [
  ["components/storefront.tsx", "Storefront"],
  ["components/reference-auth.tsx", "Sign in and registration"],
  ["components/reference-account-forms.tsx", "Deposit and profile"],
  ["components/reference-history.tsx", "Order history and Gmail"],
  ["components/reference-tool-detail.tsx", "Product details"],
  ["components/reference-api.tsx", "API documentation"],
  ["components/store-information.tsx", "Store information"],
  ["components/store-app.tsx", "Orders, support and guide"],
];
const sharedFunctions = new Set(["StoreApp", "PurchaseModal", "SupportPanel", "Guide", "Modal", "EmptyState", "OrdersPanel", "OrdersTable", "Badge"]);
const entries = new Map();
// Technical warnings, authentication requirements, and demo disclosures remain accurate to the actual service.
const protectedText = /demo|demonstration|sample balance|no real|real money|real payment|bank payment|not connected|not available|not-real|administrator access|admin access|password.{0,30}(characters|6|128)|6.{0,12}128|current password.{0,50}(required|incorrect)|try again|failed|error|invalid/i;
for (const [filename, group] of groups) {
  const source = ts.createSourceFile(filename, fs.readFileSync(filename, "utf8"), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node, functionName = "") => {
    const currentFunction = ts.isFunctionDeclaration(node) ? node.name?.text || "" : functionName;
    if (filename.endsWith("store-app.tsx") && currentFunction && !sharedFunctions.has(currentFunction)) return;
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ["t", "tr"].includes(node.expression.text) && node.arguments.length === 2) {
      const [km, en] = node.arguments;
      if (ts.isStringLiteralLike(km) && ts.isStringLiteralLike(en) && en.text.trim() && !protectedText.test(en.text) && en.text.length <= 1800 && !entries.has(en.text)) {
        entries.set(en.text, { key: en.text, km: km.text, en: en.text, group });
      }
    }
    ts.forEachChild(node, child => visit(child, currentFunction));
  };
  visit(source);
}
const result = [...entries.values()].sort((a, b) => a.group.localeCompare(b.group) || a.en.localeCompare(b.en));
const output = `// Generated from explicit public interface translations by scripts/build-editable-copy.mjs.\nexport type EditableCopyEntry = { key: string; km: string; en: string; group: string };\nexport const EDITABLE_COPY: EditableCopyEntry[] = ${JSON.stringify(result, null, 2)};\n`;
fs.writeFileSync(path.resolve("lib/editable-copy.ts"), output);
console.log(`Prepared ${result.length} editable interface labels.`);
