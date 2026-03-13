// =============================================================================
// OpenRouterAdapter.js — EPIC 21.1: Wrapper for OpenRouter to mimic GoogleGenerativeAI
// Accepts an optional specificModel to route to deepseek, llama3, mistral etc.
// Defaults to 'openrouter/auto' for backward compatibility.
// =============================================================================

export class OpenRouterAdapter {
    /**
     * @param {string} apiKey       - OpenRouter API key
     * @param {string} [specificModel] - Specific model ID (e.g. 'deepseek/deepseek-chat').
     *                                   Defaults to 'openrouter/auto'.
     */
    constructor(apiKey, specificModel = null) {
        this.apiKey         = apiKey;
        this.specificModel  = specificModel || 'openrouter/auto';
    }

    getGenerativeModel({ model, systemInstruction }) {
        // Prefer the constructor-injected model (used by aiModelRouter).
        // If caller passes a model override, use that; otherwise use constructor value.
        const targetModel = model || this.specificModel;
        return new OpenRouterModel(this.apiKey, targetModel, systemInstruction);
    }
}

class OpenRouterModel {
    constructor(apiKey, model, systemInstruction) {
        this.apiKey = apiKey;
        this.model = model;
        this.systemInstruction = systemInstruction;
    }

    startChat({ history }) {
        return new OpenRouterChat(this.apiKey, this.model, this.systemInstruction, history);
    }
}

class OpenRouterChat {
    constructor(apiKey, model, systemInstruction, history) {
        this.apiKey = apiKey;
        this.model = model;
        this.history = [];
        
        if (systemInstruction) {
            this.history.push({ role: 'system', content: systemInstruction });
        }
        
        if (history && history.length > 0) {
            // Translate Gemini format to OpenRouter / OpenAI format
            const mapped = history.map(h => ({
                role: h.role === 'model' ? 'assistant' : h.role,
                content: h.parts ? h.parts[0].text : (h.content || '')
            }));
            this.history.push(...mapped);
        }
    }

    async sendMessage(message) {
        this.history.push({ role: 'user', content: message });
        
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${this.apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "http://localhost:5173",
                "X-Title": "Bmind AI Architect"
            },
            body: JSON.stringify({
                model: this.model,
                messages: this.history,
                max_tokens: 1200,
                temperature: 0.3
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`OpenRouter Error: ${response.status} - ${errText}`);
        }

        const data = await response.json();
        
        if (!data.choices || data.choices.length === 0) {
            console.error("[OpenRouter] Empty choices in response:", data);
            throw new Error(`OpenRouter returned no choices. Possible model error or filtering.`);
        }

        const textRes = data.choices[0].message.content || "";
        
        this.history.push({ role: 'assistant', content: textRes });
        
        return {
            response: {
                text: () => textRes
            }
        };
    }
}
