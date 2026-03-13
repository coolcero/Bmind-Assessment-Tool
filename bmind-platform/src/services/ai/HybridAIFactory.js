// =============================================================================
// HybridAIFactory.js — EPIC 21.3: OpenRouter Exclusive Factory
// Removing all Gemini dependencies. Now exclusively uses OpenRouterAdapter.
// =============================================================================

import { OpenRouterAdapter } from './OpenRouterAdapter';

export class HybridGenerativeAI {
    /**
     * @param {string} key1 - Legacy primary key slot (used as OpenRouter key)
     * @param {string} key2 - Legacy fallback key slot
     */
    constructor(key1, key2) {
        // Use whichever key looks like an OpenRouter key, or default to the known one
        const keyToUse = key2 || key1 || import.meta.env.VITE_OPENROUTER_API_KEY;
        this.openRouter = new OpenRouterAdapter(keyToUse);
    }

    getGenerativeModel(config) {
        return this.openRouter.getGenerativeModel(config);
    }
}


