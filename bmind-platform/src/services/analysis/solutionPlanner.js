// =============================================================================
// solutionPlanner.js — EPIC 21.2: Rule-Based Solution Planner (zero LLM calls)
// Replaces the old LLM-based plan generation with deterministic component lists.
// This eliminates 1 LLM call per user request.
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// INTENT → COMPONENT MAP
// Each intent produces a default list of canvas section types.
// ─────────────────────────────────────────────────────────────────────────────
const INTENT_COMPONENT_MAP = {
    saas: [
        'executive_summary', 'architecture_diagram', 'metrics_collection',
        'cost_breakdown', 'scaling_strategy', 'implementation_plan'
    ],
    microservices: [
        'executive_summary', 'architecture_diagram', 'service_breakdown',
        'deployment_pipeline', 'cost_breakdown', 'implementation_plan'
    ],
    migration: [
        'executive_summary', 'migration_assessment', 'architecture_diagram',
        'implementation_plan', 'risk_analysis', 'cost_breakdown'
    ],
    cost: [
        'executive_summary', 'cost_breakdown', 'savings_analysis',
        'optimization_recommendations', 'architecture_concept', 'implementation_plan'
    ],
    monitoring: [
        'executive_summary', 'architecture_diagram', 'alerting_setup',
        'dashboard_design', 'cost_breakdown', 'implementation_plan'
    ],
    database_strategy: [
        'executive_summary', 'architecture_diagram', 'database_selection',
        'cost_breakdown', 'scaling_strategy', 'implementation_plan'
    ],
    security_design: [
        'executive_summary', 'security_architecture', 'compliance_mapping',
        'implementation_plan', 'cost_breakdown'
    ],
    devops_pipeline: [
        'executive_summary', 'pipeline_design', 'architecture_diagram',
        'cost_breakdown', 'implementation_plan'
    ],
    ai_solution: [
        'executive_summary', 'architecture_diagram', 'model_selection',
        'cost_breakdown', 'implementation_plan'
    ],
    cloud_architecture: [
        'executive_summary', 'architecture_diagram', 'metrics_collection',
        'cost_breakdown', 'best_practices', 'implementation_plan'
    ],
    general_consulting: [
        'executive_summary', 'architecture_concept', 'best_practices',
        'cost_breakdown', 'implementation_plan'
    ],
};

// ─────────────────────────────────────────────────────────────────────────────
// planSolution — Exported async function, no LLM call needed
// Kept async for backward compatibility with the orchestrator.
// ─────────────────────────────────────────────────────────────────────────────
export async function planSolution(_chatRef, _userMessage, intent) {
    const components = INTENT_COMPONENT_MAP[intent] || INTENT_COMPONENT_MAP.general_consulting;

    console.log(`[SolutionPlanner] ✅ Rule-based plan (${intent}): ${components.length} components (0 LLM calls)`);

    return {
        intent,
        components,
    };
}
