// =============================================================================
// workloadSimulator.js — EPIC 21: Workload Simulation Engine
// Estimates infrastructure sizing from user-count/workload parameters.
// Results are injected into the AI artifact prompt as grounded simulation data.
// =============================================================================

import { calculateOCIComputeCost } from '../pricing/pricingEngine.js'

// ─────────────────────────────────────────────────────────────────────────────
// COMPUTE BASELINES
// ─────────────────────────────────────────────────────────────────────────────
const NODE_PROFILES = {
    'E4.Flex.4OCPU':  { ocpu: 4,  ramGB: 32,  rpsCapacity: 300, cost: 79.20 },
    'E4.Flex.8OCPU':  { ocpu: 8,  ramGB: 64,  rpsCapacity: 600, cost: 158.40 },
    'A1.Flex.4OCPU':  { ocpu: 4,  ramGB: 24,  rpsCapacity: 280, cost: 39.00 },
    'E4.Flex.16OCPU': { ocpu: 16, ramGB: 128, rpsCapacity: 1200, cost: 316.80 },
}

const DEFAULT_NODE = NODE_PROFILES['E4.Flex.4OCPU']

// ─────────────────────────────────────────────────────────────────────────────
// simulateWorkload
// Core sizing function — returns RPS, CPU, node recommendations.
// ─────────────────────────────────────────────────────────────────────────────
export function simulateWorkload({
    concurrentUsers     = 1000,
    avgRequestsPerUser  = 0.5,    // requests/sec per user (surfing pattern)
    cpuPerRequest       = 0.002,  // fractional OCPU per request
    memoryPerRequestMB  = 2,      // MB per in-flight request
    nodeProfile         = 'E4.Flex.4OCPU',
} = {}) {
    const node = NODE_PROFILES[nodeProfile] || DEFAULT_NODE

    const estimatedRPS     = Math.round(concurrentUsers * avgRequestsPerUser)
    const cpuRequired      = estimatedRPS * cpuPerRequest              // total OCPU
    const memoryRequiredGB = (estimatedRPS * memoryPerRequestMB) / 1024 // total GB
    const nodesRequired    = Math.ceil(estimatedRPS / node.rpsCapacity)
    const minNodes         = Math.max(2, Math.ceil(nodesRequired * 0.5))
    const maxNodes         = Math.ceil(nodesRequired * 2.5)

    return {
        concurrentUsers,
        estimatedRPS,
        cpuRequired:         Math.round(cpuRequired * 10) / 10,
        memoryRequiredGB:    Math.round(memoryRequiredGB * 10) / 10,
        recommendedNodes:    nodesRequired,
        minNodes,
        maxNodes,
        autoscalingRange:    `${minNodes}–${maxNodes} nodos`,
        nodeProfile:         nodeProfile,
        nodeSpec:            `${node.ocpu} OCPU / ${node.ramGB} GB RAM`,
        rpsPerNode:          node.rpsCapacity,
        utilizationPct:      Math.round((estimatedRPS / (nodesRequired * node.rpsCapacity)) * 100),
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// simulateKubernetes
// OKE-specific simulation: node pools, pods, HPA.
// ─────────────────────────────────────────────────────────────────────────────
export function simulateKubernetes({ concurrentUsers = 1000, rpsPerPod = 50 } = {}) {
    const workload     = simulateWorkload({ concurrentUsers })
    const podReplicas  = Math.ceil(workload.estimatedRPS / rpsPerPod)
    const minPods      = Math.max(3, Math.ceil(podReplicas * 0.5))
    const maxPods      = Math.ceil(podReplicas * 3)

    return {
        ...workload,
        nodePoolSize:  workload.recommendedNodes,
        podReplicas,
        minPods,
        maxPods,
        hpaRange:      `${minPods}–${maxPods} pods`,
        hpaMetric:     'CPU > 70% → scale out | CPU < 30% → scale in',
        clusterType:   'OKE (Oracle Kubernetes Engine)',
        controlPlane:  'FREE (AWS EKS equivalent: $72/mes)',
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// simulateTrafficScenarios
// Models peak / off-peak / weekend traffic and node requirements.
// ─────────────────────────────────────────────────────────────────────────────
export function simulateTrafficScenarios({
    peakUsers    = 50000,
    offpeakUsers = 10000,
    weekendUsers = 5000,
} = {}) {
    const peak    = simulateWorkload({ concurrentUsers: peakUsers })
    const offpeak = simulateWorkload({ concurrentUsers: offpeakUsers })
    const weekend = simulateWorkload({ concurrentUsers: weekendUsers })

    return {
        peak:    { users: peakUsers,    ...peak    },
        offpeak: { users: offpeakUsers, ...offpeak },
        weekend: { users: weekendUsers, ...weekend },
        summary: {
            peakNodes:    peak.recommendedNodes,
            offpeakNodes: offpeak.recommendedNodes,
            weekendNodes: weekend.recommendedNodes,
            maxAutoscale: peak.maxNodes,
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// simulateCostImpact
// Estimates weighted monthly cost across traffic scenarios.
// Peak = 8h/day weekdays, Offpeak = 16h/day weekdays, Weekend = 48h
// ─────────────────────────────────────────────────────────────────────────────
export function simulateCostImpact(scenarios, nodeProfile = 'E4.Flex.4OCPU') {
    const node = NODE_PROFILES[nodeProfile] || DEFAULT_NODE
    const nodeCost = node.cost // monthly cost per node

    // Hours per month by bucket
    const peakHours    = 8  * 22   // 8h × 22 weekdays
    const offpeakHours = 16 * 22   // 16h × 22 weekdays
    const weekendHours = 24 * 8    // 24h × 8 weekend days

    const peakCost    = scenarios.peak.recommendedNodes    * nodeCost * (peakHours / 720)
    const offpeakCost = scenarios.offpeak.recommendedNodes * nodeCost * (offpeakHours / 720)
    const weekendCost = scenarios.weekend.recommendedNodes * nodeCost * (weekendHours / 720)

    const totalMonthly = Math.round((peakCost + offpeakCost + weekendCost) * 100) / 100
    const peakOnlyCost = Math.round(scenarios.peak.recommendedNodes * nodeCost * 100) / 100

    return {
        peakOnlyCost,
        totalMonthly,
        savingsVsAlwaysPeak: Math.round(peakOnlyCost - totalMonthly),
        breakdown: {
            peak:    Math.round(peakCost    * 100) / 100,
            offpeak: Math.round(offpeakCost * 100) / 100,
            weekend: Math.round(weekendCost * 100) / 100,
        }
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// detectWorkloadParamsFromMessage
// Lightweight NLP: extracts user-count and workload type from the user message.
// ─────────────────────────────────────────────────────────────────────────────
export function detectWorkloadParamsFromMessage(message) {
    const lower = message.toLowerCase()

    // Extract user count — supports patterns like:
    // "100k users", "100,000 usuarios", "50 mil usuarios", "10000 concurrentes"
    let concurrentUsers = 1000 // default

    const patterns = [
        /(\d+(?:[.,]\d+)?)\s*k\s*(?:users?|usuarios?|concurrentes?)/i,
        /(\d+(?:[.,]\d+)*)\s*(?:mil|miles|thousand)\s*(?:users?|usuarios?|concurrentes?)?/i,
        /(\d{4,})\s*(?:users?|usuarios?|concurrentes?)/i,
        /(\d+)\s*(?:users?|usuarios?) concurrentes?/i,
        /simula(?:r|te)?\s+(\d+(?:\.\d+)?)\s*k?\s*(?:users?|usuarios?)/i,
    ]

    for (const pattern of patterns) {
        const match = message.match(pattern)
        if (match) {
            let num = parseFloat(match[1].replace(',', ''))
            // Handle "100k" → multiply by 1000
            if (lower.includes('k ') || /\d+k\s/i.test(message)) {
                if (num < 1000) num *= 1000
            }
            // Handle "50 mil" → multiply by 1000
            if (/mil|thousand/i.test(message)) {
                if (num < 1000) num *= 1000
            }
            concurrentUsers = Math.round(num)
            break
        }
    }

    // Detect workload type
    const isKubernetes = /kubernetes|k8s|oke|container|microservice|saas/i.test(lower)
    const isHighTraffic = concurrentUsers > 20000

    return {
        concurrentUsers,
        isKubernetes,
        isHighTraffic,
        nodeProfile: isHighTraffic ? 'E4.Flex.8OCPU' : 'E4.Flex.4OCPU',
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// buildSimulationContext
// Master export: runs the full simulation pipeline and returns
// a formatted context string for injection into the AI prompt.
// ─────────────────────────────────────────────────────────────────────────────
export function buildSimulationContext(userMessage) {
    const params = detectWorkloadParamsFromMessage(userMessage)

    // Core simulation
    const workload = params.isKubernetes
        ? simulateKubernetes({ concurrentUsers: params.concurrentUsers })
        : simulateWorkload({
            concurrentUsers: params.concurrentUsers,
            nodeProfile:     params.nodeProfile,
        })

    // Traffic scenarios (peak = detected users, offpeak = 20%, weekend = 10%)
    const scenarios = simulateTrafficScenarios({
        peakUsers:    params.concurrentUsers,
        offpeakUsers: Math.round(params.concurrentUsers * 0.2),
        weekendUsers: Math.round(params.concurrentUsers * 0.1),
    })

    // Cost impact
    const costImpact = simulateCostImpact(scenarios, params.nodeProfile)

    const kubeExtra = params.isKubernetes ? `
KUBERNETES (OKE) SIZING:
  • Node Pool:     ${workload.nodePoolSize || workload.recommendedNodes} nodos
  • Pod Replicas:  ${workload.podReplicas || workload.recommendedNodes * 3} pods
  • HPA Range:     ${workload.hpaRange || `${workload.minNodes * 3}–${workload.maxNodes * 3} pods`}
  • HPA Trigger:   CPU > 70% → scale out | CPU < 30% → scale in
  • Control Plane: GRATIS (OKE) vs $72/mes (EKS)
` : ''

    return `
════════════════════════════════════════════════════
WORKLOAD SIMULATION ENGINE — EPIC 21
════════════════════════════════════════════════════

INPUT PARAMETERS:
  Usuarios concurrentes:  ${params.concurrentUsers.toLocaleString()}
  Tipo de nodo:           ${params.nodeProfile} (${workload.nodeSpec})
  RPS por nodo:           ${workload.rpsPerNode} req/s

CORE SIZING RESULTS:
  Estimated RPS:          ${workload.estimatedRPS.toLocaleString()} req/s
  CPU Requerido:          ${workload.cpuRequired} OCPU
  Memoria Requerida:      ${workload.memoryRequiredGB} GB
  Nodos Recomendados:     ${workload.recommendedNodes}
  Rango Autoscaling:      ${workload.autoscalingRange}
  Utilización objetivo:   ${workload.utilizationPct}%
${kubeExtra}
TRAFFIC SCENARIOS:
  Horario Pico     (${scenarios.peak.users.toLocaleString()} usuarios):    ${scenarios.summary.peakNodes} nodos, ${scenarios.peak.estimatedRPS} RPS
  Horario Normal   (${scenarios.offpeak.users.toLocaleString()} usuarios): ${scenarios.summary.offpeakNodes} nodos, ${scenarios.offpeak.estimatedRPS} RPS
  Fin de Semana    (${scenarios.weekend.users.toLocaleString()} usuarios): ${scenarios.summary.weekendNodes} nodos, ${scenarios.weekend.estimatedRPS} RPS
  Autoscaling Max: ${scenarios.summary.maxAutoscale} nodos

COST IMPACT (con autoscaling vs. capacidad fija):
  Siempre encendido (${workload.recommendedNodes} nodos): $${costImpact.peakOnlyCost}/mes
  Con autoscaling inteligente:               $${costImpact.totalMonthly}/mes
  Ahorro mensual estimado:                   $${costImpact.savingsVsAlwaysPeak}
  
  Desglose:
    Pico    (${params.nodeProfile} × ${scenarios.summary.peakNodes}):     $${costImpact.breakdown.peak}/mes
    Normal  (${params.nodeProfile} × ${scenarios.summary.offpeakNodes}):  $${costImpact.breakdown.offpeak}/mes
    Weekend (${params.nodeProfile} × ${scenarios.summary.weekendNodes}):  $${costImpact.breakdown.weekend}/mes

AUTOSCALING RULES (inject into artifact):
  Scale OUT: cuando CPU > 70% durante 2 minutos → agrega 1 nodo
  Scale IN:  cuando CPU < 30% durante 5 minutos → elimina 1 nodo
  Cooldown:  300 segundos entre cambios de escala
  Pre-warming: programar +2 nodos antes de eventos conocidos de tráfico

THE AI ARTIFACT MUST INCLUDE A "WORKLOAD SIMULATION" SECTION WITH:
  - Metric cards: RPS estimado, Nodos recomendados, Rango autoscaling, Utilización %
  - Bar chart: Comparación de nodos por escenario (Pico / Normal / Fin de semana)
  - Tabla: Costo por escenario de tráfico
  - Explanation of the autoscaling logic in Spanish
════════════════════════════════════════════════════
`
}
