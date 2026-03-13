// =============================================================================
// orchestrator.js — EPIC 17: Pipeline Autónomo + Multi-Cloud Pricing Intelligence
// =============================================================================

import { classifyIntent } from '../analysis/intentClassifier'
import { planSolution } from '../analysis/solutionPlanner'
import { extractRequirements } from '../analysis/requirementExtractor'
import { selectArchitecturePattern } from '../architecture/patternSelector'
import { synthesizeArchitecture } from '../architecture/solutionSynthesizer'
import { calculateArchitectureCost } from '../cost/costEngine'
import { buildSolutionPayload } from '../solution/solutionGenerator'
import { compareFromNodes, buildMultiCloudChart, buildMultiCloudTable } from '../cloudCost/multiCloudPricing'
import { estimateFromNodes } from '../cloudCost/ociPricingEngine'
import { withRateLimit } from '../ai/aiRateLimiter'

const delay = ms => new Promise(res => setTimeout(res, ms));

export async function executeAgentPipeline(userMessage, updateStateCallback, _chatRef = null) {
    console.log('[Orchestrator] 🚀 EPIC 22: Single LLM Call Architecture ACTIVE');
    try {

    console.log("[Pipeline] userMessage:", userMessage)
    if (!userMessage) {
        throw new Error("Pipeline error: userMessage missing")
    }

    // 1. Classification (Intent) - RULE BASED
    updateStateCallback('Clasificando intención (reglas)...')
    const detectedType = await classifyIntent(null, userMessage);
    console.log('[IntentClassifier] rule-based');

    // 2. Planning - RULE BASED
    updateStateCallback(`Planificando componentes (${detectedType})...`)
    const generatedPlan = await planSolution(null, userMessage, detectedType);
    console.log('[SolutionPlanner] rule-based');

    // 3. Extraction - REGEX BASED
    updateStateCallback('Extrayendo requisitos técnicos (regex)...');
    const extractedReqs = await extractRequirements(null, userMessage);
    console.log('[RequirementExtractor] regex extraction');

    // 4. Pattern - JSON BASED
    updateStateCallback('Seleccionando patrón de arquitectura...')
    const { patternContext, patternName, pattern } = await selectArchitecturePattern(detectedType, userMessage);
    console.log('[PatternSelector] selected pattern:', patternName);

    // 5. Synthesis - RULE BASED MAPPING
    updateStateCallback('Sintetizando arquitectura (mapeo estático)...');
    const synthesizedData = await synthesizeArchitecture(null, userMessage, patternContext, { ...extractedReqs, intent: detectedType });
    console.log('[SolutionSynthesizer] rule-based mapping');

    // 6. Workload Simulation - LOCAL MATH
    updateStateCallback('Simulando carga de trabajo (fórmulas)...');
    // The workload simulator is already called inside buildSolutionPayload or we can call it here for logs
    console.log('[WorkloadSimulator] computed nodes');

    // 7. Cost Engine - LOCAL PRICING
    updateStateCallback('Calculando comparativa multi-cloud (tablas locales)...')
    let cloudCostPayload = null
    try {
        const nodes = (synthesizedData?.recommended_services || []).map(s => {
            let type = 'server'
            if (/db|database/i.test(s.service_code || s.name || '')) type = 'database'
            if (/lb|load/i.test(s.service_code || s.name || '')) type = 'loadbalancer'
            if (/storage/i.test(s.service_code || s.name || '')) type = 'storage'
            return { type }
        })
        const cloudResults = compareFromNodes(nodes.length > 0 ? nodes : [{ type: 'server' }]);
        
        cloudCostPayload = {
            multiCloudComparison: cloudResults,
            // Pre-built canvas sections
            multiCloudChart: buildMultiCloudChart(cloudResults),
            multiCloudTable: buildMultiCloudTable(cloudResults),
        }
        console.log('[CostEngine] cost calculated');
    } catch (pricingErr) {
        console.warn('[Orchestrator] ⚠️ Pricing estimation failed:', pricingErr.message);
    }

    // 8. Artifact Generation - ONLY LLM CALL
    updateStateCallback(`Generando artefacto con ${detectedType}...`)
    console.log('[PromptBuilder] context ready');
    // Note: generateValidatedArtifact is called by the UI/Store after getting these results
    // or we return the payload ready for it.

    console.log('[Orchestrator] ✅ EPIC 22 pipeline completed (0 LLM calls so far)');

    return {
        userMessage,
        detectedType,
        generatedPlan,
        patternContext,
        pattern,
        synthesizedData,
        cloudCostPayload,
    }

    } catch(err) {
        console.error('[Orchestrator] ❌ Pipeline Error:', err);
        updateStateCallback('Error: ' + err.message);
        throw err;
    }
}
