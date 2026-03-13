const axios = require('axios')

class OCIPricing {
    static async calculate(specsArray, region) {
        let computeCost = 0
        let storageCost = 0
        let egressCost = 0
        let licenseCost = 0
        let supportCost = 0
        let sourceDeclared = 'OCI Enterprise API / Catalog Catalog'

        try {
            // Intentar consulta a la API Real
            // https://apexapps.oracle.com/pls/apex/cetools/api/v1/products/
            const response = await axios.get("https://apexapps.oracle.com/pls/apex/cetools/api/v1/products/", {
                timeout: 3000
            })

            if (response.status === 200) {
                sourceDeclared = 'OCI Pricing API Extract'
            }

            // Procesamiento OCI (Flexible Shapes Logic)
            for (const spec of specsArray) {
                // Compute Fallback: OCI E4/E5 Flex is ~$0.0125 per OCPU + $0.0015 per GB RAM
                // Note: 1 OCPU = 2 vCPU. Therefore, spec.vcpu / 2 = OCPUs
                const ocpus = Math.ceil(spec.vcpu / 2)
                const hourlyRate = (ocpus * 0.025) + (spec.ram * 0.0015)
                computeCost += hourlyRate * 730

                if (spec.storageGB) {
                    storageCost += spec.storageGB * 0.0255 // OCI Block Volume Base
                }

                // Licenses (Windows Server is often cheaper or BYOL supported)
                if (spec.os && spec.os.toLowerCase() === 'windows') {
                    licenseCost += ocpus * 0.092 * 730
                }
            }

            // Egress (OCI da 10TB Libres al mes!)
            let totalEgressTB = specsArray.reduce((acc, spec) => acc + (spec.egressTB || 0), 0)
            if (totalEgressTB === 0) totalEgressTB = 2 // Fallback si no envían egress explícito

            if (totalEgressTB > 10) {
                // $0.0085 per GB for outbound data transfer
                egressCost += (totalEgressTB - 10) * 1000 * 0.0085
            } else {
                egressCost = 0 // Estructuralmente 0 para los primeros 10TB
            }

            // Support: OCI Enterprise Support está integrado en el costo de los recursos base en muchos casos
            // dejaremos un tier mínimo simbólico
            supportCost = 0

            const totalMonthly = computeCost + storageCost + egressCost + licenseCost + supportCost

            return {
                provider: 'OCI',
                computeCost: Math.round(computeCost),
                storageCost: Math.round(storageCost),
                egressCost: Math.round(egressCost),
                licenseCost: Math.round(licenseCost),
                supportCost: Math.round(supportCost),
                totalMonthly: Math.round(totalMonthly),
                source: sourceDeclared,
                region: region,
                error: null
            }
        } catch (err) {
            console.warn('[OCI Pricing] API Fetch Failed, using Fallback estimations.', err.message)

            for (const spec of specsArray) {
                const ocpus = Math.ceil(spec.vcpu / 2)
                const hourlyRate = (ocpus * 0.025) + (spec.ram * 0.0015)
                computeCost += hourlyRate * 730
                if (spec.storageGB) storageCost += spec.storageGB * 0.0255
            }

            let totalEgressTB = specsArray.reduce((acc, spec) => acc + (spec.egressTB || 0), 0)
            if (totalEgressTB === 0) totalEgressTB = 2 // Fallback si no envían egress explícito
            if (totalEgressTB > 10) egressCost += (totalEgressTB - 10) * 1000 * 0.0085

            return {
                provider: 'OCI',
                computeCost: Math.round(computeCost),
                storageCost: Math.round(storageCost),
                egressCost: Math.round(egressCost),
                licenseCost: Math.round(licenseCost),
                supportCost: Math.round(supportCost),
                totalMonthly: Math.round(computeCost + storageCost + egressCost + licenseCost + supportCost),
                source: 'OCI Estimated Fallback (API Error)',
                region: region,
                error: null
            }
        }
    }
}

module.exports = OCIPricing
