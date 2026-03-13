// =============================================================================
// pricingEngine.js — EPIC 20: Cloud Pricing Context Builder
// Loads local knowledge JSON files and builds cost-context strings
// to inject into the AI artifact prompt.
// =============================================================================

import ociCompute   from '../../knowledge/pricing/oci_compute_pricing.json'
import ociLB        from '../../knowledge/pricing/oci_lb_pricing.json'
import ociADB       from '../../knowledge/pricing/oci_adb_pricing.json'
import ociServices  from '../../knowledge/cloud/oci_services.json'

// ─────────────────────────────────────────────────────────────────────────────
// Quick lookup: find a service entry by keyword
// ─────────────────────────────────────────────────────────────────────────────
function findService(name) {
    const lc = name.toLowerCase()
    return ociServices.find(s => s.service.toLowerCase().includes(lc) || s.category.toLowerCase().includes(lc))
}

// ─────────────────────────────────────────────────────────────────────────────
// calculateComputeCost
// Returns the estimated monthly cost for an OCI Compute Flex instance.
// ─────────────────────────────────────────────────────────────────────────────
export function calculateOCIComputeCost({ ocpu = 4, ramGB = 32, shape = 'E4.Flex', hours = 720 } = {}) {
    const shapeData = ociCompute.shapes.find(s => s.name.includes(shape)) || ociCompute.shapes[0]
    const cost = (ocpu * shapeData.ocpu_price_hour + ramGB * shapeData.ram_gb_price_hour) * hours
    return { monthly: Math.round(cost * 100) / 100, shape: shapeData.name, ocpu, ramGB }
}

// ─────────────────────────────────────────────────────────────────────────────
// buildPricingContext
// Returns a text block with known pricing to inject into the AI prompt.
// ─────────────────────────────────────────────────────────────────────────────
export function buildPricingContext() {
    const compute4 = calculateOCIComputeCost({ ocpu: 4, ramGB: 32 })
    const compute8 = calculateOCIComputeCost({ ocpu: 8, ramGB: 64 })
    const armCompute = calculateOCIComputeCost({ ocpu: 4, ramGB: 24, shape: 'A1.Flex' })

    return `
════════════════════════════════════════════════════
OCI PRICING CONTEXT (use these in cost estimates)
════════════════════════════════════════════════════

COMPUTE (OCI Flex E4 — most common):
  Formula: monthly = (OCPU × $${ociCompute.shapes[0].ocpu_price_hour}/hr + RAM_GB × $${ociCompute.shapes[0].ram_gb_price_hour}/hr) × 720h
  Examples:
    • 4 OCPU + 32 GB  → $${compute4.monthly}/month
    • 8 OCPU + 64 GB  → $${compute8.monthly}/month
    • 4 OCPU A1 Arm   → $${armCompute.monthly}/month (cheapest, 70% cost reduction)
  Free tier: 4 A1 Arm OCPUs + 24 GB RAM forever free

LOAD BALANCER:
${ociLB.shapes.map(s => `  • ${s.name}: $${s.monthly}/month — ${s.description}`).join('\n')}
  AWS ALB comparison: ${ociLB.comparison.AWS_ALB}

AUTONOMOUS DATABASE (ATP):
${ociADB.examples.slice(0, 4).map(e => `  • ${e.config}: $${e.monthly}/month`).join('\n')}
  Free tier: 1 ATP + 1 ADW (20GB each) always free
  AWS comparison: ${ociADB.comparison.AWS_RDS_MySQL_db_m6g_large}

OCI OBJECT STORAGE:
  • Standard:  $0.0255/GB/month
  • Infrequent: $0.0085/GB/month
  • Archive:   $0.0026/GB/month
  • Egress: $0.0085/GB (vs AWS S3 egress: $0.09/GB — 10x cheaper)

OCI KUBERNETES (OKE):
  • Control plane: FREE (AWS EKS = $72/month)
  • Workers: standard compute pricing

OCI MYSQL HEATWAVE:
  • 1 OCPU (MySQL.HeatWave.VM.Standard E3.1): ~$70/month
  • Includes in-memory analytics — eliminates need for separate analytics DB

OCI CACHE (Redis):
  • 30 GB: ~$90/month

OCI MONITORING:
  • 500M data points + 10M API calls FREE/month
  • AWS CloudWatch: $0.30/metric/month after 10 metrics

AWS COMPARATIVE PRICING:
  • EC2 t3.large (2 vCPU, 8GB): ~$60/month
  • EKS control plane: $72/month per cluster
  • RDS MySQL db.m6g.large: ~$120/month
  • S3 + egress: $0.023/GB + $0.09/GB transfer

AZURE COMPARATIVE PRICING:
  • VM D2s_v5 (2 vCPU, 8GB): ~$70/month
  • App Gateway V2: ~$178-320/month
  • Azure DB MySQL 2 vCore: ~$90/month

GCP COMPARATIVE PRICING:
  • n2-standard-4 (4 vCPU, 16GB): ~$155/month
  • GKE control plane: ~$72/month
  • Cloud SQL MySQL 2 vCPU: ~$100/month
════════════════════════════════════════════════════
`
}

// ─────────────────────────────────────────────────────────────────────────────
// buildMultiCloudCostEstimate
// Generates realistic monthly cost estimates for all 4 providers
// given a workload type.
// ─────────────────────────────────────────────────────────────────────────────
export function buildMultiCloudCostEstimate(workloadType = 'web_medium') {
    const estimates = {
        web_small:  { OCI: 180,  AWS: 420,  Azure: 390,  GCP: 370  },
        web_medium: { OCI: 490,  AWS: 920,  Azure: 880,  GCP: 760  },
        web_large:  { OCI: 1200, AWS: 2800, Azure: 2600, GCP: 2300 },
        kubernetes: { OCI: 680,  AWS: 1400, Azure: 1200, GCP: 1100 },
        database:   { OCI: 400,  AWS: 900,  Azure: 850,  GCP: 800  },
    }
    const estimate = estimates[workloadType] || estimates['web_medium']
    const savings = Math.round(((estimate.AWS - estimate.OCI) / estimate.AWS) * 100)
    return {
        ...estimate,
        savings_vs_aws_pct: savings,
        recommended: 'OCI',
        note: `OCI is ~${savings}% cheaper than AWS for equivalent workload`
    }
}
