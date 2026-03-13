// =============================================================================
// ociPricingService.js — OCI Public Pricing Catalog & Calculators
// =============================================================================

// Base rates based on OCI Public Pricing (USD, monthly estimated at 730 hours)
const CATALOG = {
    COMPUTE: {
        OCPU_PER_HOUR: 0.041,
        RAM_GB_PER_HOUR: 0.0015
    },
    OKE: {
        BASIC_CLUSTER: 0,
        ENHANCED_CLUSTER: 73.00 // ~$0.10 per hour
    },
    AUTONOMOUS_DB: {
        OCPU_PER_MONTH: 860.00, // ATP/ADW BYOL or Base Price
        STORAGE_TB_PER_MONTH: 118.00
    },
    OBJECT_STORAGE: {
        GB_PER_MONTH: 0.0255
    },
    BLOCK_VOLUME: {
        GB_PER_MONTH: 0.0255 // Balanced Performance
    },
    NETWORK: {
        LB_BASE: 18.00,
        LB_MBPS: 0.01,
        EGRESS_FREE_TIER_TB: 10,
        EGRESS_TB_OVERZONE: 8.50 // Varies by geography, using average $0.0085 per GB
    }
};

const HOURS_PER_MONTH = 730;

/**
 * Calculates Compute (VM) monthly cost based on OCPUs and RAM.
 */
export function getComputePrice(ocpus = 1, ramGB = 8, quantity = 1) {
    const ocpusSafe = Math.max(1, Number(ocpus) || 1);
    const ramSafe = Math.max(1, Number(ramGB) || 8);
    const qtySafe = Math.max(1, Number(quantity) || 1);

    const costPerHour = (ocpusSafe * CATALOG.COMPUTE.OCPU_PER_HOUR) + (ramSafe * CATALOG.COMPUTE.RAM_GB_PER_HOUR);
    const costPerMonth = costPerHour * HOURS_PER_MONTH * qtySafe;
    
    return {
        unit_cost: costPerMonth / qtySafe,
        total: costPerMonth,
        breakdown: `${qtySafe}x Node (${ocpusSafe} OCPU, ${ramSafe}GB RAM)`
    };
}

/**
 * Calculates OKE Cluster control plane cost.
 */
export function getOKEPrice(isEnhanced = false) {
    const total = isEnhanced ? CATALOG.OKE.ENHANCED_CLUSTER : CATALOG.OKE.BASIC_CLUSTER;
    return {
        unit_cost: total,
        total: total,
        breakdown: isEnhanced ? "Enhanced Cluster (SLA)" : "Basic Cluster (Free)"
    };
}

/**
 * Calculates Autonomous Database monthly cost.
 */
export function getAutonomousDBPrice(ocpus = 1, storageTB = 1) {
    const ocpusSafe = Math.max(1, Number(ocpus) || 1);
    const storageSafe = Math.max(1, Number(storageTB) || 1);

    const total = (ocpusSafe * CATALOG.AUTONOMOUS_DB.OCPU_PER_MONTH) + 
                  (storageSafe * CATALOG.AUTONOMOUS_DB.STORAGE_TB_PER_MONTH);
    
    return {
        unit_cost: total,
        total: total,
        breakdown: `Autonomous DB (${ocpusSafe} OCPU, ${storageSafe}TB Storage)`
    };
}

/**
 * Calculates Object Storage or Block Volume price.
 */
export function getStoragePrice(type = 'object', sizeGB = 100) {
    const sizeSafe = Math.max(1, Number(sizeGB) || 100);
    const rate = type === 'block' ? CATALOG.BLOCK_VOLUME.GB_PER_MONTH : CATALOG.OBJECT_STORAGE.GB_PER_MONTH;
    
    const total = sizeSafe * rate;
    
    return {
        unit_cost: total,
        total: total,
        breakdown: `${sizeSafe} GB ${type === 'block' ? 'Block Volume' : 'Object Storage'}`
    };
}

/**
 * Calculates Load Balancer price.
 */
export function getNetworkLBPrice(mbps = 10) {
    const mbpsSafe = Math.max(10, Number(mbps) || 10);
    const total = CATALOG.NETWORK.LB_BASE + (mbpsSafe * CATALOG.NETWORK.LB_MBPS);
    return {
        unit_cost: total,
        total: total,
        breakdown: `Load Balancer (Base + ${mbpsSafe} Mbps)`
    };
}

/**
 * Calculates Data Transfer Egress price.
 */
export function getNetworkEgressPrice(trafficTB = 0) {
    const trafficSafe = Math.max(0, Number(trafficTB) || 0);
    const billableTB = Math.max(0, trafficSafe - CATALOG.NETWORK.EGRESS_FREE_TIER_TB);
    const total = billableTB * CATALOG.NETWORK.EGRESS_TB_OVERZONE;
    
    return {
        unit_cost: total > 0 ? CATALOG.NETWORK.EGRESS_TB_OVERZONE : 0,
        total: total,
        breakdown: `${trafficSafe}TB Egress (${billableTB}TB billable)`
    };
}
