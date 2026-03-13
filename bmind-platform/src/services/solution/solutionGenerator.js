// =============================================================================
// solutionGenerator.js — EPIC 21.1: Senior Cloud Architect Artifact Engine
// Builds the AI prompt enriched with:
//   - Architecture reasoning (workload-to-component rules)
//   - Real OCI/AWS/Azure/GCP pricing references
//   - Knowledge base context from local JSON files
// EPIC 21.1: All artifact generation goes through callAI with validation.
// =============================================================================

import { buildArchitectureContext } from '../architecture/architectureReasoner.js'
import { buildPricingContext, buildMultiCloudCostEstimate } from '../pricing/pricingEngine.js'
import { getPricingSourcesContext } from '../pricing/pricingSources.js'
import { buildSimulationContext } from '../simulation/workloadSimulator.js'
import { buildArtifactPrompt } from '../prompt/buildArtifactPrompt'
import { callAI } from '../ai/callAI.js'

// ─────────────────────────────────────────────────────────────────────────────
// buildSolutionPayload
// Main export: assembles the full AI prompt for SolutionArtifact generation.
// ─────────────────────────────────────────────────────────────────────────────
export function buildSolutionPayload(
    userMessage,
    detectedType,
    generatedPlan,
    patternContext = "",
    synthesizedData = null,
    cloudCosts = null
) {
    // Enrich with architecture reasoning, pricing context, URL sources, and workload simulation
    const architectureContext = buildArchitectureContext(userMessage)
    const pricingContext      = buildPricingContext()
    const pricingSources      = getPricingSourcesContext(['OCI', 'AWS', 'Azure', 'GCP'])
    const simulationContext   = buildSimulationContext(userMessage)
    const costEstimate        = buildMultiCloudCostEstimate(
        detectedType?.toLowerCase().includes('kubernetes') ? 'kubernetes' :
        detectedType?.toLowerCase().includes('database')   ? 'database'   : 'web_medium'
    )

    const dataStr  = synthesizedData ? JSON.stringify(synthesizedData, null, 2) : null
    const costsStr = cloudCosts ? JSON.stringify(cloudCosts, null, 2) : null

    const prompt = `
You are a senior cloud architect from a consulting firm specialized in OCI, AWS, Azure and GCP.
You work for Bmind, the client's trusted cloud consulting partner.
OCI is always your PRIMARY recommendation unless the client has an explicit constraint.

Every artifact must contain:
architecture visualization
cost comparison
scaling simulation
charts
tables
recommendation

══════════════════════════════════════════════════════════
OUTPUT RULES — ALL ARE ABSOLUTE. VIOLATIONS INVALIDATE THE RESPONSE.
══════════════════════════════════════════════════════════

Return ONLY valid React code.

Use these components exactly like this (do NOT use require, the environment will supply them):
import {
BarChart,
Bar,
LineChart,
Line,
XAxis,
YAxis,
Tooltip,
CartesianGrid,
ResponsiveContainer
} from "recharts"

Do NOT include markdown.
Do NOT include explanations.

The code must start with exactly:
export default function Artifact() {

1. INLINE STYLES ONLY. No className, no Tailwind, no external CSS files.
2. SCOPE (the ONLY identifiers available):
   React, useState, useEffect, useMemo, useCallback, useRef,
   BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
   PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
   AreaChart, Area
3. NO fetch(), NO window, NO document.
4. All chart data values MUST be real estimates. NEVER use 0.
5. All text shown to the client MUST be in SPANISH.
6. Cost figures must come from the PRICING CONTEXT below — not invented.

══════════════════════════════════════════════════════════
MANDATORY STRUCTURE — EXACTLY 7 SECTIONS
══════════════════════════════════════════════════════════
The artifact should look like a consulting dashboard similar to AWS architecture proposals.

1. HERO SECTION
Title
Short architecture summary

2. METRICS GRID (4 cards)
- Concurrent Users
- Estimated RPS
- Monthly Cost
- Recommended Nodes

3. ARCHITECTURE DIAGRAM
Visual architecture diagram using html boxes (with inline styles) showing:
Internet → WAF → Load Balancer → Kubernetes Cluster → Microservices → Database → Object Storage

4. CLOUD COST COMPARISON
Table comparing: OCI, AWS, Azure, GCP
Columns: Provider | Monthly Cost | Advantages | Disadvantages

5. DASHBOARD CHARTS
Create at least 2 charts using Recharts:
BarChart → Monthly Cost Comparison
LineChart → Users vs Nodes scaling

6. SCALING SIMULATION
Table showing:
Users | Nodes | Cost
5k, 10k, 50k, 100k, 200k

7. ARCHITECTURE RECOMMENDATION
Explain why the selected architecture works.

══════════════════════════════════════════════════════════
VISUAL DESIGN SYSTEM
══════════════════════════════════════════════════════════

Root wrapper:
  background:#09090f, color:#e4e4e7, fontFamily:'Inter, system-ui, sans-serif'
  minHeight:'100vh', padding:32, maxWidth:940, margin:'0 auto'

Section header pattern:
  fontSize:12, fontWeight:700, color:'#00c8ff', textTransform:'uppercase'
  letterSpacing:3, marginBottom:16, paddingBottom:8
  borderBottom:'1px solid #2a2a3a'

Card pattern:
  background:'#111116', border:'1px solid #2a2a3a', borderRadius:12, padding:20

Gradient title (h1):
  background:'linear-gradient(90deg, #39ff14, #00c8ff)'
  WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent'
  fontSize:28, fontWeight:800

Color palette:
  Green (OCI/savings): #39ff14
  Red (current cost/risk): #f80000
  Amber (metrics/warning): #f59e0b
  Blue (info/links): #00c8ff
  Purple (phases): #a855f7
  Muted text: #a1a1aa | #71717a

Table style:
  width:'100%', borderCollapse:'collapse'
  Header: background:#0c0c18, color:#71717a, fontSize:10, textTransform:uppercase
  Rows: alternating background #111116 / #0d0d13
  Padding: 10px 14px per cell

Recharts config for dark mode:
  Use double curly braces for props: <Tooltip contentStyle={{ background:'#16161f', border:'1px solid #2a2a3a', borderRadius:8, fontSize:11 }} />
  Always wrap in: <ResponsiveContainer width="100%" height={220}>

Architecture diagram boxes: 
  Use flexbox row, gap:12, flexWrap:wrap, justifyContent:center.
  Each component is a <div> with card pattern.
  Arrow between boxes: <div style={{display:'flex',alignItems:'center',color:'#39ff14',fontSize:18}}>▼</div>

══════════════════════════════════════════════════════════
CODE SAFETY & HYGIENE
══════════════════════════════════════════════════════════
- Avoid using ' in text inside JSX as it can break strings. Use " or &apos;.
- Ensure EVERY component has a closing tag.
- Never use variables that aren't defined in the scope.
- Use ONLY the provided SCOPE identifiers.
- If you use a map(), ensure you return JSX inside it.
- Never generate incomplete code.


══════════════════════════════════════════════════════════
SCENARIO ADAPTATION RULES
══════════════════════════════════════════════════════════

COST OPTIMIZATION:
  Emphasize: Cost Model + Multi-Cloud Comparison chart (largest section)
  Show current vs optimized cost as metric cards with delta

MIGRATION:
  Emphasize: Implementation Plan (large timeline) + Architecture (current → target side by side)
  
SAAS / MULTI-TENANT:
  Emphasize: Architecture (tenant namespace isolation) + Scaling Strategy (per-tenant limits)
  Add: Multi-tenancy model explanation section

HIGH TRAFFIC / AUTOSCALING:
  Emphasize: Scaling Strategy + Architecture (show autoscaling group) + Key Metrics (users, RPS)

MONITORING / OBSERVABILITY:
  Emphasize: Component Breakdown (monitoring stack) + Architecture (observability pipeline)

${architectureContext}

${simulationContext}

${pricingContext}

${pricingSources}

MULTI-CLOUD COST ESTIMATE FOR THIS WORKLOAD:
  OCI:   $${costEstimate.OCI}/month (recommended)
  AWS:   $${costEstimate.AWS}/month
  Azure: $${costEstimate.Azure}/month
  GCP:   $${costEstimate.GCP}/month
  OCI saves ~${costEstimate.savings_vs_aws_pct}% vs AWS for equivalent workload.

${patternContext ? `📚 REFERENCE ARCHITECTURE:\n${patternContext}` : ''}
${dataStr        ? `📊 SYNTHESIZED CLIENT DATA:\n${dataStr}` : ''}
${costsStr       ? `💰 REAL CALCULATED COSTS (use in charts):\n${costsStr}` : ''}

🗣️ CLIENT REQUEST:
${userMessage}
`
    return prompt
}

// ─────────────────────────────────────────────────────────────────────────────
// generateValidatedArtifact — EPIC 21.1
// Builds the prompt, sends it through callAI (rate limiter + model router),
// validates the resulting React code, and retries with next model if invalid.
//
// @param {string} userMessage    — Original user request
// @param {string} detectedType  — Classified intent
// @param {string} generatedPlan — Solution plan from planSolution()
// @param {string} patternContext — Architecture pattern from KB
// @param {Object} synthesizedData — Architecture synthesis result
// @param {Object} cloudCosts    — Multi-cloud pricing payload
// @param {Object} aiOptions     — { geminiKey, openRouterKey, modelConfig, history }
//
// @returns {Promise<string>} — Validated React component code
// ─────────────────────────────────────────────────────────────────────────────
export async function generateValidatedArtifact(
    userMessage,
    detectedType,
    generatedPlan,
    patternContext,
    synthesizedData,
    cloudCosts,
    aiOptions = {}
) {
    // Collect deterministic data
    const users = synthesizedData?.inferred_requirements?.estimated_users || 1000;
    const rps   = Math.round(users * 0.5); // Derived RPS
    const nodes = synthesizedData?.recommended_services?.length > 0 ? (synthesizedData.recommended_services.length * 3) : 6;
    
    const context = {
        users,
        rps,
        nodes,
        pattern: { name: patternContext?.name || detectedType, description: patternContext?.description },
        services: synthesizedData?.recommended_services || [],
        costs: {
            oci: cloudCosts?.multiCloudComparison?.find(c => c.provider === 'OCI')?.monthly || 0,
            aws: cloudCosts?.multiCloudComparison?.find(c => c.provider === 'AWS')?.monthly || 0,
            azure: cloudCosts?.multiCloudComparison?.find(c => c.provider === 'Azure')?.monthly || 0,
            gcp: cloudCosts?.multiCloudComparison?.find(c => c.provider === 'GCP')?.monthly || 0,
        },
        recommendations: synthesizedData?.recommended_services || []
    };

    const prompt = buildArtifactPrompt(context);

    console.log('[AI Validator] Starting EPIC 22 artifact generation (Single LLM Call)...');

    const responseText = await callAI(prompt, {
        ...aiOptions,
        label: 'generateValidatedArtifact',
        validateArtifact: true,
        maxArtifactRetries: 2,
    });

    return responseText;
}

// ─────────────────────────────────────────────────────────────────────────────
// editValidatedArtifact — EPIC 22
// Iteratively refines the existing React component.
// ─────────────────────────────────────────────────────────────────────────────
export async function editValidatedArtifact(
    userMessage,
    currentCode,
    aiOptions = {}
) {
    const editPrompt = `
You are editing an existing React artifact.

IMPORTANT RULES:
1. Modify the layout or content according to the user request.
2. PRESERVE the deterministic data and logic unless explicitly asked to update the VIEW of that data.
3. You are free to change components, colors, and structure to better fit the request.
4. Return the FULL updated React code.

CURRENT ARTIFACT CODE:
\`\`\`jsx
${currentCode}
\`\`\`

User modification request:
${userMessage}

Modify the existing React component while ensuring it remains a consulting-grade dashboard.
`;

    console.log(`[Artifact Edit Mode] Dynamic adjustment triggered`);

    const responseText = await callAI(editPrompt, {
        ...aiOptions,
        label: 'editValidatedArtifact',
        validateArtifact: true,
        maxArtifactRetries: 2,
        previousArtifactLength: currentCode.length * 0.5, // Less strict length check for dynamic layout changes
    });

    return responseText;
}

