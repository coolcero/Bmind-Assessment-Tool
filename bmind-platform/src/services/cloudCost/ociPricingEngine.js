// =============================================================================
// ociPricingEngine.js — EPIC 17: OCI Real Cost Estimation Engine
// Uses cloudCatalog.json to calculate monthly costs based on architecture specs.
// =============================================================================

import catalog from './cloudCatalog.json'

const HOURS_MONTH = 730

/**
 * Estimate OCI compute (E4 Flex) monthly cost.
 * @param {number} ocpu - Number of OCPUs
 * @param {number} ramGb - RAM in GB
 * @param {number} instances - Number of instances
 */
export function computeCost(ocpu = 2, ramGb = 16, instances = 1) {
    const vm = catalog.oci['vm.standard.e4.flex']
    if (!vm) return 0
    const cpuCost = vm.ocpu_hour * ocpu * HOURS_MONTH
    const ramCost = vm.ram_gb_hour * ramGb * HOURS_MONTH
    return parseFloat(((cpuCost + ramCost) * instances).toFixed(2))
}

/**
 * Estimate OCI MySQL DB Service monthly cost.
 * @param {number} vcpu - Number of vCPUs
 * @param {number} storageGb - Storage in GB
 */
export function databaseCost(vcpu = 2, storageGb = 50) {
    const db = catalog.oci['mysql_db_service']
    if (!db) return 0
    const computePart = db.vcpu_hour * vcpu * HOURS_MONTH
    const storagePart = db.storage_gb_month * storageGb
    return parseFloat((computePart + storagePart).toFixed(2))
}

/**
 * Estimate OCI Load Balancer monthly cost.
 * @param {number} gbPerMonth - Data processed in GB/month
 */
export function loadBalancerCost(gbPerMonth = 100) {
    const lb = catalog.oci['load_balancer']
    if (!lb) return 0
    const fixedPart = lb.base_hour * HOURS_MONTH
    const dataPart = lb.per_gb_processed * gbPerMonth
    return parseFloat((fixedPart + dataPart).toFixed(2))
}

/**
 * Estimate OCI Object Storage monthly cost.
 * @param {number} storageGb
 */
export function storageCost(storageGb = 100) {
    const s = catalog.oci['object_storage']
    if (!s) return 0
    return parseFloat((s.per_gb_month * storageGb).toFixed(2))
}

/**
 * Main OCI architecture cost estimator.
 * Accepts flexible architecture description and returns cost breakdown.
 *
 * @param {Object} arch - Architecture description
 * @param {number} arch.computeInstances - Number of compute VMs
 * @param {number} arch.ocpuPerVm - OCPUs per VM
 * @param {number} arch.ramGbPerVm - RAM per VM in GB
 * @param {boolean} arch.hasDatabase - Whether a managed DB exists
 * @param {number} arch.dbVcpu - DB vCPUs
 * @param {number} arch.dbStorageGb - DB storage GB
 * @param {boolean} arch.hasLoadBalancer - Whether LB exists
 * @param {number} arch.storageGb - Object storage GB
 * @returns {{ currentCost, optimizedCost, savings, breakdown }}
 */
export function estimateOCICost(arch = {}) {
    const {
        computeInstances = 2,
        ocpuPerVm = 2,
        ramGbPerVm = 16,
        hasDatabase = true,
        dbVcpu = 2,
        dbStorageGb = 100,
        hasLoadBalancer = true,
        storageGb = 200,
    } = arch

    const compute = computeCost(ocpuPerVm, ramGbPerVm, computeInstances)
    const db = hasDatabase ? databaseCost(dbVcpu, dbStorageGb) : 0
    const lb = hasLoadBalancer ? loadBalancerCost() : 0
    const storage = storageCost(storageGb)

    // Baseline "current" cost assumes 40-60% more expensive on-prem/AWS equivalent
    const currentCost = parseFloat(((compute + db + lb + storage) * 1.55).toFixed(2))
    const optimizedCost = parseFloat((compute + db + lb + storage).toFixed(2))
    const savings = parseFloat((currentCost - optimizedCost).toFixed(2))
    const savingsPct = currentCost > 0 ? Math.round((savings / currentCost) * 100) : 0

    return {
        currentCost,
        optimizedCost,
        savings,
        savingsPct,
        breakdown: {
            compute,
            database: db,
            loadBalancer: lb,
            storage,
        }
    }
}

/**
 * Derive architecture spec from an array of canvas nodes (BMIND_STATE format).
 * Accepts: [{type: 'server'|'database'|'loadbalancer'|'storage', ...}, ...]
 */
export function estimateFromNodes(nodes = []) {
    const arch = {
        computeInstances: 0,
        ocpuPerVm: 2,
        ramGbPerVm: 16,
        hasDatabase: false,
        dbVcpu: 2,
        dbStorageGb: 100,
        hasLoadBalancer: false,
        storageGb: 100,
    }

    for (const node of nodes) {
        const t = (node.type || '').toLowerCase()
        if (t === 'server' || t === 'vm' || t === 'compute' || t === 'microservice' || t === 'container') {
            arch.computeInstances++
        } else if (t === 'database') {
            arch.hasDatabase = true
        } else if (t === 'loadbalancer' || t === 'load_balancer') {
            arch.hasLoadBalancer = true
        } else if (t === 'storage') {
            arch.storageGb += 100
        }
    }

    if (arch.computeInstances === 0) arch.computeInstances = 2
    return estimateOCICost(arch)
}
