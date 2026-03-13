// =============================================================================
// aiRateLimiter.js — EPIC 21.1: Queue-based AI rate limiter with 429 retry
// Minimum 3000ms between calls. Retries: 5s → 10s → 20s. Max 3 retries.
// If all retries fail, fires onFallback() to trigger model switch.
// =============================================================================

const MIN_DELAY_MS   = 3000;  // OpenRouter free tier limits
const RETRY_DELAYS   = [5000, 10000, 20000]; // Retry wait times on 429
const MAX_RETRIES    = 3;

let _lastCallTime    = 0;
let _queue           = Promise.resolve(); // serial promise chain (queue)

// ─────────────────────────────────────────────────────────────────────────────
// is429 — Detects rate-limit / quota errors from any provider
// ─────────────────────────────────────────────────────────────────────────────
function is429(err) {
    const msg = (err?.message || '').toLowerCase();
    return (
        msg.includes('429') ||
        msg.includes('quota') ||
        msg.includes('too many requests') ||
        msg.includes('rate limit') ||
        err?.status === 429
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// sleep — Simple delay helper
// ─────────────────────────────────────────────────────────────────────────────
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ─────────────────────────────────────────────────────────────────────────────
// enforceMinDelay — Waits until MIN_DELAY_MS has passed since last call
// ─────────────────────────────────────────────────────────────────────────────
async function enforceMinDelay() {
    const now     = Date.now();
    const elapsed = now - _lastCallTime;
    const wait    = Math.max(0, MIN_DELAY_MS - elapsed);
    if (wait > 0) await sleep(wait);
    _lastCallTime = Date.now();
}

// ─────────────────────────────────────────────────────────────────────────────
// withRateLimit
// Wraps a call function (async () => result) inside the queue, enforcing
// min delay and retrying on 429 errors.
//
// @param {() => Promise<any>}  callFn     - The actual LLM call to execute
// @param {() => void}          onFallback - Called when all retries are exhausted
// @param {string}              label      - Log label
// @returns {Promise<any>}
// ─────────────────────────────────────────────────────────────────────────────
export async function withRateLimit(callFn, onFallback = null, label = 'AI call') {
    // Chain onto the queue so calls are always serial
    _queue = _queue.then(() => _executeWithRetry(callFn, onFallback, label));
    return _queue;
}

async function _executeWithRetry(callFn, onFallback, label) {
    await enforceMinDelay();
    console.log(`[AI RateLimiter] queued → ${label}`);

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
            const result = await callFn();
            return result;
        } catch (err) {
            if (is429(err)) {
                if (attempt < MAX_RETRIES) {
                    const waitMs = RETRY_DELAYS[attempt];
                    console.warn(
                        `[AI RateLimiter] retrying after 429 — attempt ${attempt + 1}/${MAX_RETRIES}, waiting ${waitMs / 1000}s...`
                    );
                    await sleep(waitMs);
                    _lastCallTime = Date.now(); // reset delay after sleep
                } else {
                    console.error(`[AI RateLimiter] fallback triggered — all ${MAX_RETRIES} retries exhausted for: ${label}`);
                    if (onFallback) onFallback();
                    throw err;
                }
            } else {
                // Non-429 error: don't retry, just throw
                throw err;
            }
        }
    }
}
