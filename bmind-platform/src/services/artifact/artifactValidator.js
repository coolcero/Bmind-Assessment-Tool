// =============================================================================
// artifactValidator.js — EPIC 21.1: React artifact code safety validator
// Prevents broken LLM-generated code from reaching DynamicReactCanvas.
// Checks: export default function, balanced brackets, JSX presence, truncation.
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// countChar — Count occurrences of a character in a string
// ─────────────────────────────────────────────────────────────────────────────
function countChar(str, ch) {
    let count = 0;
    for (let i = 0; i < str.length; i++) {
        if (str[i] === ch) count++;
    }
    return count;
}

// ─────────────────────────────────────────────────────────────────────────────
// validateArtifact
// @param {string} code - LLM-generated React component code
// @returns {{ valid: boolean, reasons: string[] }}
// ─────────────────────────────────────────────────────────────────────────────
export function validateArtifact(code) {
    const reasons = [];

    if (!code || typeof code !== 'string') {
        return { valid: false, reasons: ['Code is empty or not a string'] };
    }

    const trimmed = code.trim();

    // 1. Must contain function declaration (export default function OR just function)
    const hasFunctionDecl =
        /export\s+default\s+function\s+\w+/.test(trimmed) ||
        /^function\s+\w+/m.test(trimmed);

    if (!hasFunctionDecl) {
        reasons.push('Missing "export default function" or function declaration');
    }

    // 2. Balanced curly braces
    const openCurly  = countChar(trimmed, '{');
    const closeCurly = countChar(trimmed, '}');
    if (openCurly !== closeCurly) {
        reasons.push(`Unbalanced curly braces: ${openCurly} opening vs ${closeCurly} closing`);
    }

    // 3. Balanced parentheses
    const openParen  = countChar(trimmed, '(');
    const closeParen = countChar(trimmed, ')');
    if (openParen !== closeParen) {
        reasons.push(`Unbalanced parentheses: ${openParen} opening vs ${closeParen} closing`);
    }

    // 4. Must contain at least one JSX element (return with <)
    const hasJSX = /return\s*\(?\s*</.test(trimmed);
    if (!hasJSX) {
        reasons.push('No JSX return statement found (missing "return (<...")');
    }

    // 5. Truncation check — code must not end mid-expression
    // A valid component ends with a closing brace or semicolon
    const lastNonWhitespace = trimmed.slice(-20).trimEnd();
    const truncationPattern = /[({,=+\-*/&|?:>]$/.test(lastNonWhitespace);
    if (truncationPattern) {
        reasons.push(`Code appears truncated (ends with: "${lastNonWhitespace.slice(-5)}")`);
    }

    // 6. Must define at least one recognizable component name (SolutionArtifact or similar)
    const hasComponentName = /function\s+[A-Z][A-Za-z0-9]+/.test(trimmed);
    if (!hasComponentName) {
        reasons.push('No React component name found (function must start with uppercase letter)');
    }

    // EPIC 22.2 — Hardened Safe Mode
    const unsafeTokens = ['require(', 'import ', 'fs.', 'process.', 'child_process'];
    for (const token of unsafeTokens) {
        if (code.includes(token)) {
            reasons.push(`Unsafe code detected: contains "${token}"`);
        }
    }

    const valid = reasons.length === 0;

    console.log("[Artifact Validator] validating code");
    if (valid) {
        console.log('[AI Validator] artifact valid ✅');
    } else {
        console.warn('[AI Validator] artifact invalid ❌:', reasons);
    }

    return { valid, reasons };
}

// ─────────────────────────────────────────────────────────────────────────────
// extractSummaryLine
// Extracts the // SUMMARY: ... line that the AI prepends before the component.
// Returns { summary: string | null, codeWithoutSummary: string }
// ─────────────────────────────────────────────────────────────────────────────
export function extractSummaryLine(rawText) {
    if (!rawText || typeof rawText !== 'string') {
        return { summary: null, codeWithoutSummary: rawText || '' };
    }

    const lines = rawText.split('\n');
    const summaryLine = lines[0]?.trim();

    if (summaryLine?.startsWith('// SUMMARY:')) {
        const summary = summaryLine.replace('// SUMMARY:', '').trim();
        const codeWithoutSummary = lines.slice(1).join('\n').trim();
        return { summary, codeWithoutSummary };
    }

    return { summary: null, codeWithoutSummary: rawText };
}
