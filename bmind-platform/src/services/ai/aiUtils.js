// =============================================================================
// aiUtils.js — EPIC 16/17: Pipeline Stabilization Utilities
// Shared utilities for safe JSON parsing, throttling, canvas validation,
// and retry logic for all AI service calls.
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// 1. SAFE JSON PARSER
// Extracts and parses the first valid JSON object or array from LLM text.
// Never throws — always returns parsed value or null.
// ─────────────────────────────────────────────────────────────────────────────

export function safeParseJSON(text) {
    if (!text || typeof text !== 'string') return null;

    // Strip markdown code fences first
    const stripped = text
        .replace(/```json\s*/gi, '')
        .replace(/```\s*/g, '')
        .trim();

    // Attempt 1: try direct parse of stripped text
    try {
        return JSON.parse(stripped);
    } catch (_) { /* continue */ }

    // Attempt 2: extract the outermost { ... } block
    const objStart = stripped.indexOf('{');
    const objEnd   = stripped.lastIndexOf('}');
    if (objStart !== -1 && objEnd > objStart) {
        try {
            return JSON.parse(stripped.substring(objStart, objEnd + 1));
        } catch (_) { /* continue */ }
    }

    // Attempt 3: extract the outermost [ ... ] array block
    const arrStart = stripped.indexOf('[');
    const arrEnd   = stripped.lastIndexOf(']');
    if (arrStart !== -1 && arrEnd > arrStart) {
        try {
            return JSON.parse(stripped.substring(arrStart, arrEnd + 1));
        } catch (_) { /* continue */ }
    }

    console.warn('[safeParseJSON] ⚠️ Could not extract valid JSON from response.');
    return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. GLOBAL THROTTLE — Rate-limit guard for Gemini API calls
// EPIC 17: Minimum 5000ms between any LLM call using a shared timestamp.
// ─────────────────────────────────────────────────────────────────────────────

let _lastLLMCallTime = 0;
const THROTTLE_MS = 8000; // Gemini free tier = 2 RPM → need ≥30s for safety, 8s is minimum guardrail

export async function throttleGemini(ms = THROTTLE_MS) {
    const now = Date.now();
    const elapsed = now - _lastLLMCallTime;
    const wait = Math.max(0, ms - elapsed);
    if (wait > 0) {
        await new Promise(resolve => setTimeout(resolve, wait));
    }
    _lastLLMCallTime = Date.now();
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. CANVAS VALIDATION
// Validates that each canvas section has the minimum required fields.
// Returns { valid: boolean, filtered: array, errors: string[] }
// ─────────────────────────────────────────────────────────────────────────────

const CANVAS_RULES = {
    title:           (item) => (item.text || item.content || '').trim().length > 0,
    markdown:        (item) => (item.text || item.content || '').trim().length > 0,
    text:            (item) => (item.text || item.content || '').trim().length > 0,
    diagram:         (item) => item.code && item.code.trim().length > 3,
    table:           (item) => Array.isArray(item.columns) && Array.isArray(item.rows) && item.columns.length > 0,
    chart:           (item) => Array.isArray(item.data) && item.data.length > 0,
    timeline:        (item) => Array.isArray(item.steps || item.phases) && (item.steps || item.phases).length > 0,
    comparison:      (item) => Array.isArray(item.options || item.items) && (item.options || item.items).length > 0,
    recommendations: (item) => Array.isArray(item.items || item.recommendations) && (item.items || item.recommendations).length > 0,
    metrics:         (item) => Array.isArray(item.items || item.metrics) && (item.items || item.metrics).length > 0,
    divider:         ()     => true,
};

export function validateCanvas(canvas) {
    const errors = [];
    if (!Array.isArray(canvas) || canvas.length === 0) {
        return { valid: false, filtered: [], errors: ['Canvas array is empty or missing'] };
    }

    const filtered = canvas.filter(item => {
        const type = (item.type || '').toLowerCase();
        const rule = CANVAS_RULES[type];
        if (rule && !rule(item)) {
            errors.push(`Section "${type}" is missing required fields.`);
            return false; // drop invalid section
        }
        return true; // keep valid sections and unknown types
    });

    const valid = errors.length === 0;
    if (!valid) {
        console.warn('[validateCanvas] ⚠️ Dropped invalid sections:', errors);
    }

    return { valid, filtered, errors };
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. RETRY WRAPPER
// Wraps an async AI call with a single automatic retry on failure.
// ─────────────────────────────────────────────────────────────────────────────

export async function withRetry(fn, label = 'AI call', retries = 1) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            return await fn();
        } catch (err) {
            const isLast = attempt === retries;
            console.warn(`[withRetry] ${label} failed (attempt ${attempt + 1}/${retries + 1}): ${err.message}`);
            if (isLast) throw err;
            // Wait before retry — 3s as per EPIC 16/17 spec
            await new Promise(r => setTimeout(r, 3000));
        }
    }
}
