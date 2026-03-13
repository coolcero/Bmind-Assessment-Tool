// =============================================================================
// aiModelRouter.js — EPIC 21.3: Stable Free LLM Router
// MODEL_CHAIN: OpenRouter only models.
// On 429 / timeout / quota / malformed output: automatically switches to next.
// =============================================================================

import { OpenRouterAdapter } from './OpenRouterAdapter';

// MODEL PRIORITY CHAIN — EPIC 22.2 (Stabilized Free Router)
export const MODEL_CHAIN = [
    { provider: 'openrouter',  model: 'openrouter/free' },
];

// ─────────────────────────────────────────────────────────────────────────────
// isRecoverableError — Returns true if we should try the next model
// ─────────────────────────────────────────────────────────────────────────────
function isRecoverableError(err) {
    const msg = (err?.message || '').toLowerCase();
    return (
        msg.includes('429')            ||
        msg.includes('quota')          ||
        msg.includes('too many')       ||
        msg.includes('rate limit')     ||
        msg.includes('timeout')        ||
        msg.includes('network error')  ||
        msg.includes('fetch failed')   ||
        err?.status === 429            ||
        err?.status === 503            ||
        err?.status === 504
    );
}

// ─────────────────────────────────────────────────────────────────────────────
// isMalformedOutput — Returns true if LLM response looks broken/empty
// ─────────────────────────────────────────────────────────────────────────────
function isMalformedOutput(text) {
    if (!text || typeof text !== 'string') return true;
    if (text.trim().length < 10)           return true;
    return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// routeAICall
// Iterates MODEL_CHAIN in order. First successful response wins.
//
// @param {Object} params
//   .prompt        {string}  — Raw prompt text to send
//   .openRouterKey {string}  — OpenRouter API key
//   .modelConfig   {Object}  — { systemInstruction }
//   .history       {Array}   — Chat history
//
// @returns {Promise<string>} — Response text from whichever model succeeded
// ─────────────────────────────────────────────────────────────────────────────
export async function routeAICall({ prompt, openRouterKey, modelConfig = {}, history = [] }) {
    const errors = [];

    // Assuming openRouterKey is always present now, but we can check
    // If we only have geminiKey due to legacy code passing it as geminiKey, we might need to fallback to reading it if not passed as openRouterKey. 
    // We'll trust openRouterKey is passed correctly as we will refactor callers.
    const VITE_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
    if (!VITE_KEY && !openRouterKey) {
        throw new Error("OpenRouter API key missing");
    }
    // Priority: 1. Passed openRouterKey (if it looks like one), 2. Env variable
    const keyToUse = (openRouterKey && openRouterKey.startsWith('sk-')) ? openRouterKey : VITE_KEY;

    for (const entry of MODEL_CHAIN) {
        const { model } = entry;

        try {
            console.log("[AI Router] model:", "openrouter/free");
            console.log(`[AI Router] selecting model: ${model}`);

            const adapter  = new OpenRouterAdapter(keyToUse, model);
            const orModel  = adapter.getGenerativeModel({
                model,
                systemInstruction: modelConfig.systemInstruction,
            });
            const chat     = orModel.startChat({ history });

            console.log(
                "[OpenRouter] Sending request with key:",
                keyToUse?.slice(0, 8)
            );
            console.log("[OpenRouter] request sent");

            const response = await chat.sendMessage(prompt);
            const text     = response.response.text();

            if (isMalformedOutput(text)) {
                throw new Error(`${model} returned malformed/empty output`);
            }

            return text;

        } catch (err) {
            if (err.message.includes('401') || err.status === 401) {
                console.error("[AI Router] Authentication failure detected");
                throw new Error("OpenRouter Authentication failed.");
            }
            console.warn(`[AI Router] fallback model — ${model} failed: ${err.message}`);
            errors.push({ model, err });
        }
    }

    // All models in chain exhausted
    const summary = errors.map(e => `${e.model}: ${e.err.message}`).join(' | ');
    console.error(`[AI Router] ❌ ALL models failed: ${summary}`);
    throw new Error(`All AI models failed: ${summary}`);
}
