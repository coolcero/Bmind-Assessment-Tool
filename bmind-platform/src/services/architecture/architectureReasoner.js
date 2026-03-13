// =============================================================================
// architectureReasoner.js — EPIC 20: Cloud Architecture Reasoning Engine
// Provides workload-to-component mapping rules and injects architectural
// guidance context into the AI solution generator prompt.
// =============================================================================

import ociServices  from '../../knowledge/cloud/oci_services.json'
import awsServices  from '../../knowledge/cloud/aws_services.json'
import azureServices from '../../knowledge/cloud/azure_services.json'
import gcpServices  from '../../knowledge/cloud/gcp_services.json'

// ─────────────────────────────────────────────────────────────────────────────
// REASONING RULES
// workload characteristic → recommended OCI architecture pattern
// ─────────────────────────────────────────────────────────────────────────────
const ARCHITECTURE_RULES = [
    {
        id: 'microservices',
        trigger: ['microservices', 'kubernetes', 'containers', 'docker', 'k8s', 'pods'],
        pattern: 'Kubernetes (OKE)',
        components: ['OCI WAF', 'OCI Load Balancer', 'OCI Kubernetes Engine (OKE)', 'OCI MySQL HeatWave', 'OCI Cache (Redis)', 'OCI Object Storage', 'OCI Monitoring'],
        reasoning: 'Containerized microservices benefit from OKE. Free control plane (vs EKS $72/month). HPA + Cluster Autoscaler provide dynamic scaling.',
    },
    {
        id: 'small_web_app',
        trigger: ['small', 'startup', 'mvp', 'poc', 'simple web', 'landing page', 'website', 'wordpress'],
        pattern: 'Compute Instance',
        components: ['OCI Load Balancer', 'OCI Compute Flex (E4.Flex)', 'OCI MySQL HeatWave', 'OCI Object Storage'],
        reasoning: 'For small apps, a Flex VM (2-4 OCPU) is more cost-effective than Kubernetes. Instance Pools provide autoscaling when needed.',
    },
    {
        id: 'high_read_traffic',
        trigger: ['read heavy', 'high read', 'cache', 'caching', 'cdn', 'media', 'content delivery'],
        pattern: 'Compute + Cache Layer',
        components: ['OCI WAF', 'OCI Load Balancer', 'OCI Compute Flex (E4.Flex)', 'OCI Cache (Redis)', 'OCI MySQL HeatWave', 'OCI Object Storage'],
        reasoning: 'Redis cache reduces database read load by 80-90% for hot data. Object Storage serves static assets at CDN-like speeds within OCI.',
    },
    {
        id: 'high_concurrency',
        trigger: ['high concurrency', 'peak load', 'traffic spikes', 'auto scale', 'millions of users', '100k users', 'burst'],
        pattern: 'Autoscaling Instance Pools or OKE',
        components: ['OCI WAF', 'OCI Load Balancer', 'OCI Instance Pools', 'OCI Compute Flex (E4.Flex)', 'OCI Cache (Redis)', 'OCI Autonomous Transaction Processing (ATP)', 'OCI Monitoring'],
        reasoning: 'Instance Pools with metric-based scaling (CPU > 70% → scale out) handle traffic spikes without over-provisioning baseline capacity.',
    },
    {
        id: 'saas_multitenant',
        trigger: ['saas', 'multi tenant', 'multitenant', 'platform', 'b2b', 'software as a service'],
        pattern: 'OKE + Namespace Isolation',
        components: ['OCI WAF', 'OCI Load Balancer', 'OCI Kubernetes Engine (OKE)', 'OCI Autonomous Transaction Processing (ATP)', 'OCI Cache (Redis)', 'OCI Object Storage', 'OCI Monitoring', 'OCI Logging Analytics'],
        reasoning: 'Kubernetes namespace isolation per tenant. Autonomous DB with separate schemas or separate DBs per tier. Horizontal scaling via OKE Cluster Autoscaler.',
    },
    {
        id: 'migration',
        trigger: ['migrar', 'migration', 'migrate', 'lift and shift', 'rehost', 'move to cloud', 'from aws', 'from azure', 'from on-premise', 'on-prem'],
        pattern: 'Phased Migration',
        components: ['OCI Compute Flex (E4.Flex)', 'OCI Load Balancer', 'OCI MySQL HeatWave', 'OCI Object Storage', 'OCI Monitoring'],
        reasoning: 'Lift-and-shift phase 1: mirror on-prem workloads on Compute Flex. Phase 2: refactor to managed services (OKE, ATP). Phase 3: optimize with reserved capacity.',
    },
    {
        id: 'cost_optimization',
        trigger: ['reduce cost', 'save money', 'cheaper', 'cost optimization', 'optimizar costos', 'reducir costos', 'barato'],
        pattern: 'Right-sized Compute + Arm A1',
        components: ['OCI Load Balancer', 'OCI Compute Flex (E4.Flex)', 'OCI Compute Flex (A1.Flex)', 'OCI MySQL HeatWave', 'OCI Object Storage'],
        reasoning: 'OCI Arm (A1.Flex) at $0.01/OCPU-hour is 60-70% cheaper than E4. Combined with reserved capacity (1 or 3 year) gives up to 50% additional discount vs on-demand.',
    },
    {
        id: 'ecommerce',
        trigger: ['ecommerce', 'e-commerce', 'tienda online', 'shop', 'store', 'payment', 'cart', 'checkout'],
        pattern: 'HA Compute + Cache + ATP',
        components: ['OCI WAF', 'OCI Load Balancer', 'OCI Compute Flex (E4.Flex)', 'OCI Instance Pools', 'OCI Cache (Redis)', 'OCI Autonomous Transaction Processing (ATP)', 'OCI Object Storage'],
        reasoning: 'E-commerce requires HA with WAF (PCI compliance), Redis for session/cart state, ATP for ACID-compliant transactions, and Object Storage for product images.',
    },
    {
        id: 'monitoring_observability',
        trigger: ['monitoring', 'observability', 'logs', 'alerting', 'metrics', 'dashboards', 'grafana', 'prometheus'],
        pattern: 'OCI Native Observability Stack',
        components: ['OCI Monitoring', 'OCI Logging Analytics', 'OCI Notifications', 'OCI Application Performance Monitoring'],
        reasoning: 'OCI Monitoring (500M data points free) + Logging Analytics ($0.80/GB vs Splunk $150+/GB) provides enterprise observability at a fraction of third-party costs.',
    },
]

// ─────────────────────────────────────────────────────────────────────────────
// detectWorkloadType
// Identifies which architecture rule applies to the user's request.
// ─────────────────────────────────────────────────────────────────────────────
export function detectWorkloadType(userMessage) {
    const lower = userMessage.toLowerCase()
    for (const rule of ARCHITECTURE_RULES) {
        if (rule.trigger.some(t => lower.includes(t))) {
            return rule
        }
    }
    // Default: generic web architecture
    return ARCHITECTURE_RULES.find(r => r.id === 'small_web_app')
}

// ─────────────────────────────────────────────────────────────────────────────
// getServiceDetails
// Returns detailed service info from the OCI knowledge base.
// ─────────────────────────────────────────────────────────────────────────────
export function getServiceDetails(serviceName) {
    const lc = serviceName.toLowerCase()
    return ociServices.find(s =>
        s.service.toLowerCase().includes(lc) ||
        lc.includes(s.service.toLowerCase().split(' ').slice(-1)[0].toLowerCase())
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// buildArchitectureContext
// Main export: returns the full architecture reasoning context string
// to inject into the AI prompt.
// ─────────────────────────────────────────────────────────────────────────────
export function buildArchitectureContext(userMessage) {
    const rule = detectWorkloadType(userMessage)

    const componentDetails = rule.components
        .map(name => {
            const detail = getServiceDetails(name)
            if (!detail) return `• ${name}`
            return `• ${detail.service}
    Why: ${detail.description}
    Scaling: ${detail.scaling_model}
    Cost: ${detail.monthly_cost_estimate}
    OCI Advantage: ${detail.oci_advantage || 'Industry-leading price/performance ratio'}`
        })
        .join('\n\n')

    return `
════════════════════════════════════════════════════
ARCHITECTURE REASONING ENGINE — EPIC 20
════════════════════════════════════════════════════

DETECTED WORKLOAD PATTERN: ${rule.pattern}
REASONING: ${rule.reasoning}

RECOMMENDED COMPONENTS FOR THIS SCENARIO:
${componentDetails}

ARCHITECTURE FLOW:
Internet → OCI WAF → OCI Load Balancer → App Tier (${rule.pattern}) → Cache (Redis) → Database → Object Storage
                                                                      ↓
                                                         OCI Monitoring & Logging

AUTOSCALING STRATEGY:
• Daytime peak (08:00-20:00): Scale OUT — add compute nodes when CPU > 70%
• Off-peak (20:00-08:00): Scale IN — reduce to minimum capacity
• Weekend: Minimal footprint — 50% of weekday baseline
• Burst events: Pre-warm Instance Pools before known traffic events

OCI KEY ADVANTAGES FOR THIS SCENARIO:
• No egress charges within OCI region (AWS charges $0.09/GB)
• OKE control plane FREE (EKS = $72/month per cluster)
• Object Storage with 10 GB free + $0.0255/GB (no request charges)
• Always-Free tier: 2 AMD VMs + 4 Arm OCPUs + 1 ATP + 1 ADW + 10 GB Object Storage
• Reserved capacity: up to 50% discount vs on-demand for 1 or 3 year commitment
════════════════════════════════════════════════════
`
}
