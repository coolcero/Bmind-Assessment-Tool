/**
 * Assembles the final prompt for the LLM using only structured context.
 * 
 * @param {Object} context - { users, rps, nodes, pattern, services, costs, recommendations }
 * @returns {string} - The final prompt string
 */
export function buildArtifactPrompt(context) {
    const { users, rps, nodes, pattern, services, costs, recommendations } = context;

    return `
ARCHITECTURE CONTEXT

Users: ${users}
RPS: ${rps}
Recommended Nodes: ${nodes}

Selected Pattern:
${pattern?.name || 'General Cloud Architecture'}
${pattern?.description || ''}

Cloud Services:
${(services || []).map(s => `- ${s.name}: ${s.sizing}`).join('\n')}

Cost Estimates:
OCI: $${costs.oci}/month
AWS: $${costs.aws}/month
Azure: $${costs.azure}/month
GCP: $${costs.gcp}/month

Recommendations:
${JSON.stringify(recommendations, null, 2)}

TASK:

Using the provided architecture data, generate a consulting-grade React dashboard artifact in Spanish.

You are free to decide the best layout depending on the problem (e.g., SaaS dashboard, Migration timeline, Monitoring report).

Possible UI elements include:
- Hero sections with impact metrics
- Architecture diagrams
- Cost comparison tables and charts
- Scaling simulations (5k to 200k users)
- Timelines or migration roadmaps
- Recommendation panels with specific OCI benefits

RULES:
* Output ONLY valid React component code.
* Use export default function Artifact() { ... }
* Use INLINE STYLES ONLY.
* Use Recharts for all charts.
* Do NOT calculate numbers. Use ONLY the numeric values provided in the context (Users: ${users}, RPS: ${rps}, Nodes: ${nodes}, Cost OCI: $${costs.oci}).
* No markdown blocks, no explanations, no comments.

RULES FOR GENERATED CODE:
* No require()
* No import statements
* No Node.js APIs (fs, child_process, etc.)
* No filesystem access
* No external packages
* Only React functional components
* Inline styles only
* Charts must use Recharts from scope (BarChart, LineChart, PieChart, ResponsiveContainer)
* Scope: React, useState, useEffect, BarChart, LineChart, PieChart, ResponsiveContainer
`;
}
