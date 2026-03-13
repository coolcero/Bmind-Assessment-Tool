// =============================================================================
// OpportunityClassifier — EPIC 8: Inteligencia Comercial
// Analiza el input del usuario para clasificar el tipo de oportunidad
// =============================================================================

export const OPPORTUNITY_TYPES = {
    INFRA_OPTIMIZATION: 'INFRA_OPTIMIZATION',
    SOLUTION_DESIGN: 'SOLUTION_DESIGN',
    POC_DEPLOYMENT: 'POC_DEPLOYMENT',
    MIGRATION: 'MIGRATION',
    LICENSING_STRATEGY: 'LICENSING_STRATEGY',
    UNKNOWN: 'UNKNOWN'
};

const KEYWORDS = {
    [OPPORTUNITY_TYPES.INFRA_OPTIMIZATION]: [
        'servers', 'server', 'nodes', 'vcpu', 'ram', 'storage', 'egress',
        'actual', 'pagamos', 'factura', 'costo actual', 'nuestra infraestructura',
        'optimizaci', 'reducir costo', 'ahorrar'
    ],
    [OPPORTUNITY_TYPES.SOLUTION_DESIGN]: [
        'deploy', 'create', 'build', 'setup', 'install', 'architecture',
        'diseño', 'nueva app', 'construir', 'desplegar', 'crear servidor',
        'necesitamos armar', 'quiero montar', 'desde cero'
    ],
    [OPPORTUNITY_TYPES.POC_DEPLOYMENT]: [
        'poc', 'proof of concept', 'temporary environment', 'lab',
        'prueba de concepto', 'ambiente temporal', 'laboratorio',
        'entorno de prueba', 'test', 'evaluar oracle'
    ],
    [OPPORTUNITY_TYPES.MIGRATION]: [
        'migrate', 'migration', 'move to cloud', 'migrar',
        'migración', 'llevar a la nube', 'cambiar de nube',
        'salir de aws', 'salir de onprem'
    ],
    [OPPORTUNITY_TYPES.LICENSING_STRATEGY]: [
        'license', 'licensing', 'oracle enterprise', 'legal usage',
        'licencia', 'licenciamiento', 'auditoría', 'legal',
        'byol', 'traer licencias'
    ]
};

/**
 * Analiza un mensaje de texto y retorna el tipo de oportunidad detectado.
 * @param {string} text - Mensaje del usuario
 * @returns {string} - OPPORTUNITY_TYPES
 */
export function classifyOpportunity(text) {
    if (!text || typeof text !== 'string') return OPPORTUNITY_TYPES.UNKNOWN;

    const normalizedText = text.toLowerCase();

    // Prioridad 1: POC
    if (KEYWORDS[OPPORTUNITY_TYPES.POC_DEPLOYMENT].some(kw => normalizedText.includes(kw))) {
        return OPPORTUNITY_TYPES.POC_DEPLOYMENT;
    }

    // Prioridad 2: Licenciamiento
    if (KEYWORDS[OPPORTUNITY_TYPES.LICENSING_STRATEGY].some(kw => normalizedText.includes(kw))) {
        return OPPORTUNITY_TYPES.LICENSING_STRATEGY;
    }

    // Prioridad 3: Migración
    if (KEYWORDS[OPPORTUNITY_TYPES.MIGRATION].some(kw => normalizedText.includes(kw))) {
        return OPPORTUNITY_TYPES.MIGRATION;
    }

    // Prioridad 4: Diseño desde cero
    if (KEYWORDS[OPPORTUNITY_TYPES.SOLUTION_DESIGN].some(kw => normalizedText.includes(kw))) {
        return OPPORTUNITY_TYPES.SOLUTION_DESIGN;
    }

    // Prioridad 5: Si menciona nodos o fierros explícitamente, asume optimización
    if (KEYWORDS[OPPORTUNITY_TYPES.INFRA_OPTIMIZATION].some(kw => normalizedText.includes(kw))) {
        return OPPORTUNITY_TYPES.INFRA_OPTIMIZATION;
    }

    return OPPORTUNITY_TYPES.UNKNOWN;
}
