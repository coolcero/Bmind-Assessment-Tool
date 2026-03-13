// =============================================================================
// callAI.js — EPIC 21.1: Unified AI call wrapper
// All LLM calls in the app must go through this function.
// Pipeline: aiRateLimiter → aiModelRouter → (optional) artifactValidator → return
//
// Usage:
//   import { callAI } from '../ai/callAI'
//   const text = await callAI(prompt, { geminiKey, openRouterKey, modelConfig, history })
// =============================================================================

import { withRateLimit }  from './aiRateLimiter';
import { routeAICall }    from './aiModelRouter';
import { validateArtifact } from '../artifact/artifactValidator';

// ─────────────────────────────────────────────────────────────────────────────
// callAI — Unified entry point for all LLM calls
//
// @param {string}  prompt                - Prompt to send to the LLM
// @param {Object}  options
//   .geminiKey       {string}            - Gemini API key
//   .openRouterKey   {string}            - OpenRouter API key (optional)
//   .modelConfig     {Object}            - { model, systemInstruction }
//   .history         {Array}             - Chat history (Gemini format)
//   .label           {string}            - Log label for this call
//   .validateArtifact {boolean}          - If true, validates output as React code
//   .maxArtifactRetries {number}         - How many times to retry if artifact invalid (default 2)
//   .previousArtifactLength {number}      - EPIC 22: If set, ensures new artifact is not shorter
//
// @returns {Promise<string>} — Safe, validated response text
// ─────────────────────────────────────────────────────────────────────────────
export async function callAI(prompt, options = {}) {
    const {
        geminiKey,
        openRouterKey,
        modelConfig   = {},
        history       = [],
        label         = 'callAI',
        validateArtifact: shouldValidate = false,
        maxArtifactRetries = 2,
        previousArtifactLength = 0,
    } = options;

    let fallbackTriggered = false;
    const onFallback = () => { fallbackTriggered = true; };

    // ── Execute call through rate limiter ─────────────────────────────────────
    const callFn = () => routeAICall({
        prompt,
        geminiKey,
        openRouterKey,
        modelConfig,
        history,
    });

    let responseText = await withRateLimit(callFn, onFallback, label);

    // ── Artifact validation loop ──────────────────────────────────────────────
    if (shouldValidate) {
        let attempts = 0;
        let { valid, reasons } = validateArtifact(responseText);
        
        // EPIC 22 Safeguard
        if (valid && previousArtifactLength > 0 && responseText.length < previousArtifactLength * 0.8) {
            valid = false;
            reasons.push(`Artifact length ${responseText.length} is shorter than previous ${previousArtifactLength}.`);
        }
        
        if (valid) {
            console.log('[Artifact Validator] syntax valid');
        }

        while (!valid && attempts < 1) { // EPIC 22.2: exactly 1 retry
            attempts++;
            console.warn(`[AI Validator] unsafe or invalid code detected — attempt ${attempts}/1. Reasons:`, reasons);

            // EPIC 22.2: Stronger instruction for retry
            const retryPrompt = `
Generate a browser-safe React component.
Do NOT use require() or import statements.
Ensure all numeric values provided in the previous context are preserved.
Fix the following issues: ${reasons.join(', ')}
`;

            const retryCallFn = () => routeAICall({
                prompt: retryPrompt,
                openRouterKey,
                modelConfig,
                history: [...history, { role: 'user', content: prompt }, { role: 'assistant', content: responseText }]
            });

            responseText = await withRateLimit(retryCallFn, onFallback, `${label}:artifact-retry-${attempts}`);
            ({ valid, reasons } = validateArtifact(responseText));
        }

        if (!valid) {
            console.error('[AI Validator] ❌ Artifact still invalid after retry. Returning fallback.');
            responseText = `
export default function ArtifactFallback() {
  return (
    <div style={{
      padding: 40,
      background: '#111116',
      border: '1px solid #f80000',
      borderRadius: 12,
      color: "#fff",
      fontFamily: "sans-serif",
      textAlign: 'center'
    }}>
      <h2 style={{ color: '#f80000' }}>Error de Generación</h2>
      <p>No se pudo generar un artefacto seguro. Por favor, intente de nuevo refinando su consulta.</p>
    </div>
  );
}
`;
        }
    }

    console.log("[Artifact Renderer] rendering artifact");
    return responseText;
}
