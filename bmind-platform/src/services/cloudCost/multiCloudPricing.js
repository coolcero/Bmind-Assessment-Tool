// =============================================================================
// multiCloudPricing.js — EPIC 17: Multi-Cloud Cost Comparison Engine
// Estimates monthly costs for OCI, AWS, Azure, and GCP from architecture spec.
// =============================================================================

import catalog from './cloudCatalog.json'

const HOURS_MONTH = 730

// ─────────────────────────────────────────────────────────────
// Helpers: pick best-fit instance from catalog per provider
// ─────────────────────────────────────────────────────────────

function awsComputeCost(vcpu = 4, ramGb = 16, instances = 2) {
    const sizes = ['ec2_m6i_large', 'ec2_m6i_xlarge', 'ec2_m6i_2xlarge']
    let best = catalog.aws['ec2_m6i_large']
    for (const k of sizes) {
        const s = catalog.aws[k]
        if (s && s.vcpu >= vcpu && s.ram_gb >= ramGb) { best = s; break }
    }
    return parseFloat((best.hour * HOURS_MONTH * instances).toFixed(2))
}

function awsDatabaseCost(storageGb = 100) {
    const rds = catalog.aws['rds_mysql']
    if (!rds) return 0
    return parseFloat((rds.hour * HOURS_MONTH + rds.storage_gb_month * storageGb).toFixed(2))
}

function awsLbbCost() {
    const elb = catalog.aws['elb']
    if (!elb) return 0
    return parseFloat((elb.hour * HOURS_MONTH).toFixed(2))
}

function awsStorageCost(storageGb = 200) {
    const s3 = catalog.aws['s3']
    if (!s3) return 0
    return parseFloat((s3.per_gb_month * storageGb).toFixed(2))
}

function azureComputeCost(vcpu = 4, ramGb = 16, instances = 2) {
    const sizes = ['vm_d2s_v5', 'vm_d4s_v5', 'vm_d8s_v5']
    let best = catalog.azure['vm_d2s_v5']
    for (const k of sizes) {
        const s = catalog.azure[k]
        if (s && s.vcpu >= vcpu && s.ram_gb >= ramGb) { best = s; break }
    }
    return parseFloat((best.hour * HOURS_MONTH * instances).toFixed(2))
}

function azureDatabaseCost(storageGb = 100) {
    const mysql = catalog.azure['mysql_flexible']
    if (!mysql) return 0
    return parseFloat((mysql.hour * HOURS_MONTH + mysql.storage_gb_month * storageGb).toFixed(2))
}

function azureLbCost() {
    const lb = catalog.azure['load_balancer']
    if (!lb) return 0
    return parseFloat((lb.hour * HOURS_MONTH).toFixed(2))
}

function azureStorageCost(storageGb = 200) {
    const blob = catalog.azure['blob_storage']
    if (!blob) return 0
    return parseFloat((blob.per_gb_month * storageGb).toFixed(2))
}

function gcpComputeCost(vcpu = 4, ramGb = 16, instances = 2) {
    const sizes = ['e2_medium', 'n2_standard_4', 'n2_standard_8']
    let best = catalog.gcp['e2_medium']
    for (const k of sizes) {
        const s = catalog.gcp[k]
        if (s && s.vcpu >= vcpu && s.ram_gb >= ramGb) { best = s; break }
    }
    return parseFloat((best.hour * HOURS_MONTH * instances).toFixed(2))
}

function gcpDatabaseCost(storageGb = 100) {
    const sql = catalog.gcp['cloud_sql_mysql']
    if (!sql) return 0
    return parseFloat((sql.hour * HOURS_MONTH + sql.storage_gb_month * storageGb).toFixed(2))
}

function gcpLbCost() {
    const lb = catalog.gcp['cloud_load_balancing']
    if (!lb) return 0
    return parseFloat((lb.hour * HOURS_MONTH).toFixed(2))
}

function gcpStorageCost(storageGb = 200) {
    const gcs = catalog.gcp['gcs']
    if (!gcs) return 0
    return parseFloat((gcs.per_gb_month * storageGb).toFixed(2))
}

function ociComputeCost(vcpu = 4, ramGb = 16, instances = 2) {
    const vm = catalog.oci['vm.standard.e4.flex']
    if (!vm) return 0
    const ocpu = Math.max(1, Math.ceil(vcpu / 2)) // 1 OCPU ≈ 2 vCPU
    const cpuCost = vm.ocpu_hour * ocpu * HOURS_MONTH
    const ramCost = vm.ram_gb_hour * ramGb * HOURS_MONTH
    return parseFloat(((cpuCost + ramCost) * instances).toFixed(2))
}

function ociDatabaseCost(storageGb = 100) {
    const db = catalog.oci['mysql_db_service']
    if (!db) return 0
    return parseFloat((db.vcpu_hour * 2 * HOURS_MONTH + db.storage_gb_month * storageGb).toFixed(2))
}

function ociLbCost() {
    const lb = catalog.oci['load_balancer']
    if (!lb) return 0
    return parseFloat((lb.base_hour * HOURS_MONTH).toFixed(2))
}

function ociStorageCost(storageGb = 200) {
    const s = catalog.oci['object_storage']
    if (!s) return 0
    return parseFloat((s.per_gb_month * storageGb).toFixed(2))
}

// ─────────────────────────────────────────────────────────────
// Main Export
// ─────────────────────────────────────────────────────────────

/**
 * Compare estimated monthly costs across 4 cloud providers.
 *
 * @param {Object} architecture
 * @param {number} architecture.computeInstances
 * @param {number} architecture.vcpuPerVm
 * @param {number} architecture.ramGbPerVm
 * @param {boolean} architecture.hasDatabase
 * @param {number} architecture.dbStorageGb
 * @param {boolean} architecture.hasLoadBalancer
 * @param {number} architecture.storageGb
 * @returns {Array<{provider, monthly, compute, database, lb, storage, pros, cons}>}
 */
export function compareCloudCosts(architecture = {}) {
    const {
        computeInstances = 2,
        vcpuPerVm = 4,
        ramGbPerVm = 16,
        hasDatabase = true,
        dbStorageGb = 100,
        hasLoadBalancer = true,
        storageGb = 200,
    } = architecture

    const results = []

    // OCI
    const ociCompute = ociComputeCost(vcpuPerVm, ramGbPerVm, computeInstances)
    const ociDb = hasDatabase ? ociDatabaseCost(dbStorageGb) : 0
    const ociLb = hasLoadBalancer ? ociLbCost() : 0
    const ociStorage = ociStorageCost(storageGb)
    results.push({
        provider: 'OCI',
        monthly: parseFloat((ociCompute + ociDb + ociLb + ociStorage).toFixed(2)),
        compute: ociCompute,
        database: ociDb,
        loadBalancer: ociLb,
        storage: ociStorage,
        pros: ['Lowest compute cost', 'Always Free tier available', 'Generous egress policy'],
        cons: ['Smaller partner ecosystem', 'Less geographic coverage'],
    })

    // AWS
    const awsCompute = awsComputeCost(vcpuPerVm, ramGbPerVm, computeInstances)
    const awsDb = hasDatabase ? awsDatabaseCost(dbStorageGb) : 0
    const awsLb = hasLoadBalancer ? awsLbbCost() : 0
    const awsStorage = awsStorageCost(storageGb)
    results.push({
        provider: 'AWS',
        monthly: parseFloat((awsCompute + awsDb + awsLb + awsStorage).toFixed(2)),
        compute: awsCompute,
        database: awsDb,
        loadBalancer: awsLb,
        storage: awsStorage,
        pros: ['Largest service catalog', 'Strong SLAs', 'Broad global regions'],
        cons: ['Higher compute cost', 'Complex billing', 'High egress fees'],
    })

    // Azure
    const azureCompute = azureComputeCost(vcpuPerVm, ramGbPerVm, computeInstances)
    const azureDb = hasDatabase ? azureDatabaseCost(dbStorageGb) : 0
    const azureLb = hasLoadBalancer ? azureLbCost() : 0
    const azureStorage = azureStorageCost(storageGb)
    results.push({
        provider: 'Azure',
        monthly: parseFloat((azureCompute + azureDb + azureLb + azureStorage).toFixed(2)),
        compute: azureCompute,
        database: azureDb,
        loadBalancer: azureLb,
        storage: azureStorage,
        pros: ['Best Microsoft / Office 365 integration', 'Hybrid cloud solutions'],
        cons: ['DB costs can be high', 'Some services more expensive than AWS'],
    })

    // GCP
    const gcpCompute = gcpComputeCost(vcpuPerVm, ramGbPerVm, computeInstances)
    const gcpDb = hasDatabase ? gcpDatabaseCost(dbStorageGb) : 0
    const gcpLb = hasLoadBalancer ? gcpLbCost() : 0
    const gcpStorage = gcpStorageCost(storageGb)
    results.push({
        provider: 'GCP',
        monthly: parseFloat((gcpCompute + gcpDb + gcpLb + gcpStorage).toFixed(2)),
        compute: gcpCompute,
        database: gcpDb,
        loadBalancer: gcpLb,
        storage: gcpStorage,
        pros: ['Best big data and AI tooling', 'Competitive network pricing'],
        cons: ['Smaller enterprise adoption', 'Support can be inconsistent'],
    })

    // Sort by monthly cost ascending (cheapest first)
    results.sort((a, b) => a.monthly - b.monthly)
    return results
}

/**
 * Estimate architecture from BMIND_STATE nodes array.
 */
export function compareFromNodes(nodes = []) {
    let computeInstances = 0
    let hasDatabase = false
    let hasLoadBalancer = false
    let hasStorage = false

    for (const node of nodes) {
        const t = (node.type || '').toLowerCase()
        if (['server','vm','compute','microservice','container'].includes(t)) computeInstances++
        if (t === 'database') hasDatabase = true
        if (['loadbalancer','load_balancer'].includes(t)) hasLoadBalancer = true
        if (t === 'storage') hasStorage = true
    }

    return compareCloudCosts({
        computeInstances: Math.max(1, computeInstances),
        vcpuPerVm: 4,
        ramGbPerVm: 16,
        hasDatabase,
        dbStorageGb: 100,
        hasLoadBalancer,
        storageGb: hasStorage ? 300 : 100,
    })
}

/**
 * Formats multi-cloud results as a canvas table component.
 */
export function buildMultiCloudTable(cloudResults) {
    const columns = ['Proveedor', 'Costo Mensual Est.', 'Cómputo', 'Base de Datos', 'Ventajas', 'Desventajas']
    const rows = cloudResults.map(r => [
        r.provider,
        `$${r.monthly.toLocaleString('en-US')} USD`,
        `$${r.compute.toLocaleString('en-US')} USD`,
        `$${r.database.toLocaleString('en-US')} USD`,
        r.pros.slice(0, 2).join(', '),
        r.cons.slice(0, 1).join(', '),
    ])
    return { type: 'table', title: 'Comparación Multi-Cloud', columns, rows }
}

/**
 * Formats multi-cloud results as a canvas chart component.
 */
export function buildMultiCloudChart(cloudResults) {
    const data = cloudResults.map(r => ({
        name: r.provider,
        value: r.monthly,
    }))
    return {
        type: 'chart',
        title: 'Costo Mensual Estimado por Proveedor',
        chartType: 'bar',
        data,
    }
}
