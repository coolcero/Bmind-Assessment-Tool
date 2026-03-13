// =============================================================================
// pricingSources.js — EPIC 20: Official cloud pricing URL registry
// Used by the AI prompt to reference correct official pricing pages.
// =============================================================================

export const PRICING_SOURCES = {
  OCI: {
    compute:       'https://www.oracle.com/cloud/compute/pricing/',
    load_balancer: 'https://www.oracle.com/cloud/networking/load-balancer/pricing/',
    database_atp:  'https://www.oracle.com/autonomous-database/pricing/',
    database_mysql:'https://www.oracle.com/mysql/pricing/',
    object_storage:'https://www.oracle.com/cloud/storage/pricing.html',
    kubernetes:    'https://www.oracle.com/cloud/compute/container-engine-kubernetes/pricing/',
    waf:           'https://www.oracle.com/cloud/security/waf-pricing/',
    cache:         'https://www.oracle.com/cloud/cache/pricing/',
    monitoring:    'https://www.oracle.com/cloud/monitoring/pricing/',
    logging:       'https://www.oracle.com/manageability/logging-analytics/pricing/',
    networking:    'https://www.oracle.com/cloud/networking/pricing/',
  },
  AWS: {
    compute:       'https://aws.amazon.com/ec2/pricing/',
    load_balancer: 'https://aws.amazon.com/elasticloadbalancing/pricing/',
    rds_mysql:     'https://aws.amazon.com/rds/mysql/pricing/',
    aurora:        'https://aws.amazon.com/rds/aurora/pricing/',
    s3:            'https://aws.amazon.com/s3/pricing/',
    eks:           'https://aws.amazon.com/eks/pricing/',
    elasticache:   'https://aws.amazon.com/elasticache/pricing/',
    cloudwatch:    'https://aws.amazon.com/cloudwatch/pricing/',
    waf:           'https://aws.amazon.com/waf/pricing/',
    data_transfer: 'https://aws.amazon.com/ec2/pricing/on-demand/#Data_Transfer',
  },
  Azure: {
    compute:       'https://azure.microsoft.com/pricing/details/virtual-machines/linux/',
    load_balancer: 'https://azure.microsoft.com/pricing/details/load-balancer/',
    app_gateway:   'https://azure.microsoft.com/pricing/details/application-gateway/',
    mysql:         'https://azure.microsoft.com/pricing/details/mysql/',
    aks:           'https://azure.microsoft.com/pricing/details/kubernetes-service/',
    blob_storage:  'https://azure.microsoft.com/pricing/details/storage/blobs/',
    redis:         'https://azure.microsoft.com/pricing/details/cache/',
    monitor:       'https://azure.microsoft.com/pricing/details/monitor/',
    waf:           'https://azure.microsoft.com/pricing/details/web-application-firewall/',
  },
  GCP: {
    compute:       'https://cloud.google.com/compute/pricing',
    load_balancer: 'https://cloud.google.com/load-balancing/pricing',
    cloud_sql:     'https://cloud.google.com/sql/pricing',
    alloydb:       'https://cloud.google.com/alloydb/pricing',
    gke:           'https://cloud.google.com/kubernetes-engine/pricing',
    cloud_storage: 'https://cloud.google.com/storage/pricing',
    memorystore:   'https://cloud.google.com/memorystore/docs/redis/pricing',
    monitoring:    'https://cloud.google.com/stackdriver/pricing',
  },
}

/**
 * Returns a formatted string of pricing URLs for injection into the AI prompt.
 * @param {string[]} providers - Which providers to include (default: all)
 * @returns {string}
 */
export function getPricingSourcesContext(providers = ['OCI', 'AWS', 'Azure', 'GCP']) {
  const lines = ['📌 OFFICIAL PRICING REFERENCES (use these to ground your cost estimates):']
  for (const provider of providers) {
    const sources = PRICING_SOURCES[provider]
    if (!sources) continue
    lines.push(`\n${provider}:`)
    for (const [service, url] of Object.entries(sources)) {
      lines.push(`  ${service}: ${url}`)
    }
  }
  return lines.join('\n')
}
