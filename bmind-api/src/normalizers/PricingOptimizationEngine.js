const AWSPricing = require('../services/aws.service')
const AzurePricing = require('../services/azure.service')
const GCPPricing = require('../services/gcp.service')
const OCIPricing = require('../services/oci.service')

class PricingOptimizationEngine {

    /**
     * Recibe el array de specs: [{ tipo: 'compute', vcpu: 4, ram: 16, os: 'linux', storageGB: 100 }]
     * y las evalúa en los 4 proveedores simultáneamente.
     */
    static async compareAll(specsArray, baseRegion = 'us-east-1') {
        // 1. Lanzar llamadas en paralelo a los conectores de las 4 nubes
        const [awsResult, azureResult, gcpResult, ociResult] = await Promise.all([
            AWSPricing.calculate(specsArray, baseRegion),
            AzurePricing.calculate(specsArray, baseRegion),
            GCPPricing.calculate(specsArray, baseRegion),
            OCIPricing.calculate(specsArray, baseRegion)
        ])

        const providers = [awsResult, azureResult, gcpResult, ociResult]

        // 2. Determinar el ganador (el más barato)
        let winner = null
        let minTotal = Infinity
        providers.forEach(p => {
            if (!p.error && p.totalMonthly < minTotal) {
                minTotal = p.totalMonthly
                winner = p.provider
            }
        })

        // 3. Cálculos base para Business Case
        const totalNodes = specsArray.length
        const totalVcpu = specsArray.reduce((acc, s) => acc + (s.vcpu || 0), 0)
        const totalStorageTB = specsArray.reduce((acc, s) => acc + (s.storageGB || 0), 0) / 1024
        const totalEgressTB = specsArray.reduce((acc, s) => acc + (s.egressTB || 0), 0)

        // Baseline (Asumimos Azure o AWS como baseline si no hay OnPrem exacto por ahora)
        const baselineResult = azureResult.error ? awsResult : azureResult
        const baselineCost = baselineResult.totalMonthly

        // 1️⃣ Validación Crítica
        if (totalNodes > 0 && baselineCost === 0) {
            throw new Error("Error en cálculo de pricing. Validando fuentes API...")
        }

        const optimizedCost = minTotal
        const monthlySavings = baselineCost - optimizedCost > 0 ? baselineCost - optimizedCost : 0

        // Investment Analysis & 4️⃣ Validar ROI Matemáticamente
        const migrationCostEstimate = totalNodes * 1200 // Heurística: $1200 por nodo migrado
        let paybackMonths = "No aplicable"
        let roi36Mo = "No positivo"

        if (monthlySavings > 0) {
            paybackMonths = (migrationCostEstimate / monthlySavings).toFixed(1)
            roi36Mo = (((monthlySavings * 36) - migrationCostEstimate) / migrationCostEstimate * 100).toFixed(1) + "%"
        }

        // Cost Of Inaction (Crecimiento de Egress al 20% anual)
        const costOfInaction3Yrs = baselineCost * 12 + (baselineCost * 1.2 * 12) + (baselineCost * 1.44 * 12)

        // Consistency Validation (OCI vs Baseline > 70% diference)
        const isDifferenceUnreal = !ociResult.error && ociResult.totalMonthly < (baselineCost * 0.3)
        if (isDifferenceUnreal) {
            ociResult.notes = "Nota de consistencia: La diferencia >70% vs Baseline se debe principalmente a la exención de cobros por egress y empaquetamiento de licencias."
        }

        // 5️⃣ Logging de Integridad
        let financialIntegrityStatus = 'OK'

        // AWS/GCP NO PUEDEN SER $0 SI NODES > 0
        if (totalNodes > 0 && providers.some(p => p.totalMonthly === 0)) {
            financialIntegrityStatus = 'ERROR'
        } else if (providers.some(p => p.source && p.source.includes('Fallback'))) {
            financialIntegrityStatus = 'WARNING'
        }

        const infrastructureData = {
            totalNodes,
            totalVcpu,
            specsArray,
            totalStorageTB,
            totalEgressTB
        };

        let architectureModel = null;
        if (financialIntegrityStatus !== 'ERROR') {
            try {
                architectureModel = this._buildArchitecture(infrastructureData, winner);
            } catch (err) {
                console.error("[PricingOptimizationEngine] Error building architecture:", err);
                architectureModel = null;
            }

            if (!architectureModel) {
                architectureModel = this._buildFallbackArchitecture(infrastructureData);
            }
        }

        console.log(`[PricingOptimizationEngine] Integrity: ${financialIntegrityStatus} | Baseline: $${baselineCost} | Optimized: $${optimizedCost}`)
        console.log(`[PricingOptimizationEngine] Architecture Model Generated: ${!!architectureModel}`);

        // 4. Formatear la respuesta de "Single Source of Truth"
        return {
            infrastructure: {
                nodes: totalNodes,
                vcpu: totalVcpu,
                ram: specsArray.reduce((acc, s) => acc + (s.ram || 0), 0),
                storageTB: totalStorageTB.toFixed(2),
                egressTB: totalEgressTB
            },
            financialIntegrityStatus,
            architectureModel,
            roi: {
                baselineProvider: baselineResult.provider,
                baselineCost,
                optimizedCost,
                monthlySavings,
                annualSavings: monthlySavings * 12,
                migrationCostEstimate,
                paybackMonths,
                roi36Mo,
                costOfInaction3Yrs
            },
            metadata: {
                timestamp: new Date().toISOString(),
                region: baseRegion,
                hoursPerMonth: 730,
                assumptionsAndLimitations: [
                    "Data Egress se modela basado en políticas públicas estándar (AWS/Azure/GCP: tarifado, OCI: primeros 10TB gratuitos).",
                    "El soporte se calcula dinámicamente según el equivalente del plan Developer/Basic por proveedor comercial, sujeto a mínimos.",
                    "Licencias de SO (Windows/RHEL) se calculan como On-Demand puro salvo que se especifique BYOL.",
                    "GCP utiliza un fallback de precios públicos estimados declarados.",
                    isDifferenceUnreal ? "Existe una asimetría >70% entre el Baseline y OCI provocada por la estructura de Egress/Licencias." : "Los resultados de APIs en tiempo real pueden variar según acuerdos Enterprise Agreement (EA)."
                ],
                structuralRecommendation: this._generateStrategicAdvice(providers, winner)
            },
            comparisons: providers
        }
    }

    static _generateStrategicAdvice(providers, winner) {
        if (!winner) return "No se pudo determinar una recomendación debido a errores en las APIs."

        // Sesgo Estratégico Bmind (OCI / RedHat)
        const oci = providers.find(p => p.provider === 'OCI')

        if (oci && !oci.error) {
            const isWinner = winner === 'OCI'
            const isClose = (oci.totalMonthly - providers.find(p => p.provider === winner)?.totalMonthly) / oci.totalMonthly < 0.15

            if (isWinner || isClose) {
                return "Recomendación Estratégica: OCI presenta la ventaja estructural más sólida para este workload. Más allá del TCO base en compute puro, el modelo de Data Egress gratuito (hasta 10TB) y el licenciamiento transparente eliminan costos ocultos a escala, favoreciendo arquitecturas híbridas o de alto tráfico."
            }
        }

        return `Recomendación Estratégica: Técnicamente, ${winner} ofrece el TCO puro más agresivo para estas especificaciones On-Demand. Se sugiere evaluar los costos de salida de datos (Data Egress) reales del workload, ya que podrían erosionar este ahorro mes a mes en un entorno productivo intensivo.`
    }

    static _buildArchitecture(infrastructure, provider) {
        const { totalNodes, specsArray, totalStorageTB, totalEgressTB } = infrastructure;
        const p = provider || 'OCI';

        const terminology = {
            'AWS': { vpc: 'VPC', compute: 'EC2 Instance', block: 'EBS Volume', object: 'S3 Standard', lb: 'ALB / NLB', cdn: 'CloudFront', cache: 'ElastiCache' },
            'Azure': { vpc: 'VNet', compute: 'Virtual Machine', block: 'Managed Disks', object: 'Blob Storage', lb: 'Azure Load Balancer', cdn: 'Azure CDN', cache: 'Azure Cache for Redis' },
            'GCP': { vpc: 'VPC Network', compute: 'Compute Engine', block: 'Persistent Disk', object: 'Cloud Storage', lb: 'Cloud Load Balancing', cdn: 'Cloud CDN', cache: 'Memorystore' },
            'OCI': { vpc: 'VCN', compute: 'Compute Instance', block: 'Block Volume', object: 'Object Storage', lb: 'OCI Load Balancer', cdn: 'Edge Services', cache: 'OCI Cache' },
            'On-Prem': { vpc: 'VLAN/Network', compute: 'Física/VM', block: 'SAN/NAS', object: 'N/A', lb: 'Appliance LB', cdn: 'N/A', cache: 'Redis/Memcached' }
        };
        const t = terminology[p] || terminology['OCI'];

        const networkComponents = [t.lb, t.vpc, "Public Subnet", "Private Subnet"];
        const computeComponents = specsArray.map((s, i) => ({
            name: `${t.compute} ${i + 1}`,
            specs: `${s.vcpu} vCPU, ${s.ram}GB RAM`
        }));
        const storageComponents = totalStorageTB > 0 ? [`${t.block} Performance`, `${t.object} Standard`] : ["Boot Volume"];
        const optimizations = totalEgressTB > 10 ? [t.cdn, t.cache, "HA Setup"] : (totalNodes <= 3 ? ["Minimal HA"] : ["HA Setup"]);

        return {
            network: { components: networkComponents },
            compute: computeComponents,
            databases: [],
            storage: { components: storageComponents },
            optimizations: optimizations
        };
    }

    static _buildFallbackArchitecture(infrastructure) {
        const { totalNodes, specsArray, totalStorageTB, totalEgressTB } = infrastructure;
        return {
            network: { components: ["Load Balancer", "Virtual Network", "Subnets"] },
            compute: specsArray.map((s, i) => ({ name: `Generic Node ${i + 1}`, specs: `${s.vcpu} vCPU, ${s.ram}GB RAM` })),
            databases: [],
            storage: { components: totalStorageTB > 0 ? ["Block Storage", "Object Storage"] : ["Boot Volume"] },
            optimizations: totalEgressTB > 10 ? ["CDN Edge", "Cache Layer", "HA"] : (totalNodes <= 3 ? ["Minimal HA"] : ["HA Setup"])
        };
    }
}

module.exports = PricingOptimizationEngine
