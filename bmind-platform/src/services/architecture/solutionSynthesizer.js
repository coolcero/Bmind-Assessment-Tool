// =============================================================================
// solutionSynthesizer.js — Deterministic Architecture Synthesis (Zero LLM)
// =============================================================================

const SERVICE_MAP = {
    saas: [
        { service_code: 'LB', name: 'OCI Load Balancer', sizing: '100 Mbps' },
        { service_code: 'OKE', name: 'Oracle Kubernetes Engine', sizing: '3 Nodes E4.Flex' },
        { service_code: 'ADB_ATP', name: 'Autonomous Transaction Processing', sizing: '2 OCPUs, 1 TB' },
        { service_code: 'OBJECT_STORAGE', name: 'OCI Object Storage', sizing: '500 GB' }
    ],
    microservices: [
        { service_code: 'LB', name: 'OCI Load Balancer', sizing: 'Flexible' },
        { service_code: 'OKE', name: 'Oracle Kubernetes Engine', sizing: 'Managed Cluster' },
        { service_code: 'API_GATEWAY', name: 'OCI API Gateway', sizing: 'Managed' },
        { service_code: 'STREAMING', name: 'OCI Streaming', sizing: '1 Pool' }
    ],
    migration: [
        { service_code: 'COMPUTE_FLEX', name: 'OCI Compute (E4 Flex)', sizing: '4 OCPUs, 64GB RAM' },
        { service_code: 'BLOCK_STORAGE', name: 'OCI Block Storage', sizing: '2 TB' },
        { service_code: 'VCN', name: 'OCI Virtual Cloud Network', sizing: 'Architecture Hub' }
    ],
    cost: [
        { service_code: 'COMPUTE_FLEX', name: 'OCI Compute (A1 ARM)', sizing: 'Cost Optimized' },
        { service_code: 'OBJECT_STORAGE', name: 'OCI Object Storage', sizing: 'Archive Tier' }
    ],
    monitoring: [
        { service_code: 'LOGGING', name: 'OCI Logging Central', sizing: 'All Tiers' },
        { service_code: 'MONITORING', name: 'OCI Monitoring', sizing: 'Real-time' },
        { service_code: 'APM', name: 'OCI Application Performance Monitoring', sizing: 'End-to-end' }
    ],
    database_strategy: [
        { service_code: 'ADB_ATP', name: 'Autonomous Database (ATP)', sizing: 'Serverless' },
        { service_code: 'MYSQL_HEATWAVE', name: 'OCI MySQL HeatWave', sizing: 'In-memory Analytics' }
    ],
    security_design: [
        { service_code: 'WAF', name: 'OCI Web Application Firewall', sizing: 'Edge Protection' },
        { service_code: 'VAULT', name: 'OCI Key Management', sizing: 'HSM' },
        { service_code: 'BASTION', name: 'OCI Bastion Service', sizing: 'Secure Access' }
    ],
    devops_pipeline: [
        { service_code: 'DEVOPS', name: 'OCI DevOps Service', sizing: 'CI/CD' },
        { service_code: 'ARTIFACT_REGISTRY', name: 'OCI Artifact Registry', sizing: 'Unified' }
    ],
    ai_solution: [
        { service_code: 'AI_DATA_SCIENCE', name: 'OCI Data Science', sizing: 'JupyterLab' },
        { service_code: 'GENERATIVE_AI', name: 'OCI Generative AI', sizing: 'Pre-trained Models' },
        { service_code: 'GPU_COMPUTE', name: 'OCI GPU Compute', sizing: 'A100/H100' }
    ],
    cloud_architecture: [
        { service_code: 'LB', name: 'OCI Load Balancer', sizing: 'High Availability' },
        { service_code: 'OKE', name: 'Oracle Kubernetes Engine', sizing: 'Scale-out' },
        { service_code: 'ADB_ATP', name: 'Autonomous Transaction Processing', sizing: 'Global' }
    ]
};

/**
 * Deterministically synthesizes a solution based on intent and requirements.
 * @param {object} _chatRef - (Unused)
 * @param {string} _userMessage - (Unused)
 * @param {string} _patternContext - (Unused)
 * @param {object} extractedReqs - Requisitos técnicos duros extraídos
 * @returns {Promise<object|null>} - Objeto JSON con la síntesis
 */
export async function synthesizeArchitecture(_chatRef, _userMessage, _patternContext = "", extractedReqs = null) {
    const intent = extractedReqs?.intent || 'cloud_architecture';
    
    console.log(`[SolutionSynthesizer] ⚙️ Rule-based synthesis for intent: ${intent}...`);

    const services = SERVICE_MAP[intent] || SERVICE_MAP.cloud_architecture;

    const result = {
        inferred_requirements: {
            traffic_pattern: extractedReqs?.traffic || "Normal",
            estimated_users: extractedReqs?.concurrent_users || "1000",
            data_volume: extractedReqs?.data_size || "100 GB",
            ha_sla: extractedReqs?.availability === 'HA' ? "99.99%" : "99.9%",
            budget_profile: intent === 'cost' ? "Optimizado" : "Estándar"
        },
        recommended_services: services
    };

    console.log('[SolutionSynthesizer] ✅ Static services selected:', services.map(s => s.name).join(', '));
    return result;
}
