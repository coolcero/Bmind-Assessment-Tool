// =============================================================================
// patternSelector.js — EPIC 21.2: Rule-Based Architecture Pattern Selector
// Selects the best pattern JSON from src/knowledge/patterns/ based on intent.
// Zero LLM calls — pure deterministic matching.
// =============================================================================

import saasTenant    from '../../knowledge/patterns/saas_multi_tenant.json'
import microsvcs     from '../../knowledge/patterns/microservices.json'
import migration     from '../../knowledge/patterns/migration_onprem_to_cloud.json'
import costOpt       from '../../knowledge/patterns/cost_optimized_architecture.json'
import observ        from '../../knowledge/patterns/observability_platform.json'

// ─────────────────────────────────────────────────────────────────────────────
// PATTERN REGISTRY — maps intent strings to their pattern data
// ─────────────────────────────────────────────────────────────────────────────
const PATTERN_REGISTRY = {
    saas:                 saasTenant,
    microservices:        microsvcs,
    migration:            migration,
    cost:                 costOpt,
    monitoring:           observ,
    // Aliases
    cloud_architecture:   null,   // no specific pattern — use generic
    database_strategy:    null,   // no specific pattern — use generic
    security_design:      null,   // no specific pattern — use generic
    devops_pipeline:      microsvcs,   // microservices pattern is close enough for DevOps
    ai_solution:          null,
    general_consulting:   null,
};

// ─────────────────────────────────────────────────────────────────────────────
// formatPatternContext — Converts a pattern JSON into a clear prompt string
// ─────────────────────────────────────────────────────────────────────────────
function formatPatternContext(pattern) {
    if (!pattern) return '';

    const serviceList = (pattern.services || [])
        .map(s => `  • ${s.name}: ${s.role}`)
        .join('\n');

    const advantages = (pattern.advantages || [])
        .map(a => `  - ${a}`)
        .join('\n');

    const useCases = (pattern.use_cases || []).join(', ');

    const costLine = pattern.estimated_cost_usd
        ? `  OCI estimated: $${pattern.estimated_cost_usd.small}–$${pattern.estimated_cost_usd.large}/mes según tamaño`
        : '';

    return `
ARCHITECTURE PATTERN: ${pattern.name}
Pattern ID: ${pattern.id}

Services recommended:
${serviceList}

Scaling model: ${pattern.scaling || 'horizontal'}
${pattern.scaling_policy ? `Scale-out trigger: ${pattern.scaling_policy.scale_out_trigger}` : ''}

Use cases: ${useCases}

Advantages:
${advantages}
${costLine}

Use this pattern as the architectural base for the solution. Reference the service names and roles directly in your response.
`.trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// selectArchitecturePattern
// @param {string} intent       — from intentClassifier (e.g. 'saas', 'migration')
// @param {string} userQuery    — original user message (for keyword fallback)
// @returns {{ patternContext: string, patternName: string, pattern: Object|null }}
// ─────────────────────────────────────────────────────────────────────────────
export async function selectArchitecturePattern(intent, userQuery = '') {
    // 1. Look up by intent
    let pattern = PATTERN_REGISTRY[intent] ?? null;

    // 2. If no match, try keyword fallback on the raw user query
    if (!pattern && userQuery) {
        const q = userQuery.toLowerCase();
        if (/saas|multi.?tenant/.test(q))         pattern = saasTenant;
        else if (/microservicio|kubernetes|oke|k8s/.test(q)) pattern = microsvcs;
        else if (/migrac|on.?prem|datacenter/.test(q))       pattern = migration;
        else if (/costo|cost|ahorro|optimiz/.test(q))        pattern = costOpt;
        else if (/monitor|observab|log|alerta|metric/.test(q)) pattern = observ;
    }

    const patternContext = formatPatternContext(pattern);
    const patternName    = pattern?.name || 'General Dynamic Architecture';

    if (pattern) {
        console.log(`[PatternSelector] 🎯 Pattern selected: ${patternName} (intent: ${intent})`);
    } else {
        console.log(`[PatternSelector] ⚠️ No specific pattern for intent "${intent}" — AI will design dynamically`);
    }

    return { patternContext, patternName, pattern };
}
