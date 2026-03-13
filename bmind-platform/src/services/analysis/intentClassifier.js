// =============================================================================
// intentClassifier.js — EPIC 21.2: Rule-Based Intent Detection (zero LLM calls)
// Replaces the old LLM-based classification with fast keyword matching.
// This eliminates 1 LLM call per user request.
// =============================================================================

// ─────────────────────────────────────────────────────────────────────────────
// KEYWORD RULES
// Order matters: more specific rules are listed first.
// Each rule resolves to one of the canonical intent strings.
// ─────────────────────────────────────────────────────────────────────────────
const INTENT_RULES = [
    // SaaS / multi-tenant
    { intent: 'saas',             keywords: ['saas', 'multi.?tenant', 'multitenant', 'suscripci', 'white.?label', 'software as a service'] },
    // Microservices / containers
    { intent: 'microservices',    keywords: ['microservicio', 'microservice', 'contenedor', 'container', 'docker', 'kubernetes', 'oke', 'k8s'] },
    // Migration / data center
    { intent: 'migration',        keywords: ['migraci', 'migrar', 'migration', 'migrate', 'on.?prem', 'data.?center', 'datacenter', 'lift.?and.?shift', 'vmware', 'colocaci'] },
    // Cost optimization
    { intent: 'cost',             keywords: ['costo', 'cost', 'ahorro', 'saving', 'optimiz', 'presupuesto', 'budget', 'factura', 'billing', 'reducir gasto', 'barato', 'econom'] },
    // Monitoring / observability
    { intent: 'monitoring',       keywords: ['monitoreo', 'monitor', 'observabilidad', 'observab', 'alerta', 'alert', 'log', 'métrica', 'metric', 'trazab', 'tracing', 'apm'] },
    // Database
    { intent: 'database_strategy',keywords: ['base de datos', 'database', 'db', 'sql', 'nosql', 'oracle db', 'atp', 'autonomous', 'mysql', 'postgresql', 'redis'] },
    // Security
    { intent: 'security_design',  keywords: ['seguridad', 'security', 'waf', 'firewall', 'iam', 'compliance', 'gdpr', 'sox', 'iso 27001', 'vault', 'cifrado', 'encrypt'] },
    // DevOps / CI-CD
    { intent: 'devops_pipeline',  keywords: ['devops', 'ci/cd', 'pipeline', 'deploy', 'despliegue', 'jenkins', 'github actions', 'terraform', 'iac', 'automatiz'] },
    // AI / ML
    { intent: 'ai_solution',      keywords: ['inteligencia artificial', 'machine learning', 'ml', 'ai ', 'ia ', 'modelo', 'gpu', 'entrenamiento', 'inferencia', 'llm', 'gpt'] },
    // Cloud architecture (general)
    { intent: 'cloud_architecture', keywords: ['arquitectura', 'architecture', 'infraestructura', 'infrastructure', 'cloud', 'nube', 'servidor', 'server', 'alta disponibilidad', 'ha ', 'dr ', 'disaster'] },
];

// ─────────────────────────────────────────────────────────────────────────────
// detectIntent — Fast rule-based matcher
// @param {string} message
// @returns {string} — canonical intent string
// ─────────────────────────────────────────────────────────────────────────────
function detectIntent(message) {
    const lower = (message || '').toLowerCase();

    for (const { intent, keywords } of INTENT_RULES) {
        for (const kw of keywords) {
            const pattern = new RegExp(kw, 'i');
            if (pattern.test(lower)) {
                return intent;
            }
        }
    }
    return 'general_consulting';
}

// ─────────────────────────────────────────────────────────────────────────────
// classifyIntent — Exported async function, no LLM call needed
// Kept async for backward compatibility with the orchestrator.
// ─────────────────────────────────────────────────────────────────────────────
export async function classifyIntent(_chatRef, userMessage) {
    const intent = detectIntent(userMessage);
    console.log(`[IntentClassifier] ✅ Rule-based intent detected: ${intent} (0 LLM calls)`);
    return intent;
}
