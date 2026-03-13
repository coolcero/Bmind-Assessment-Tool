class GCPPricing {
    static async calculate(specsArray, region) {
        let computeCost = 0
        let storageCost = 0
        let egressCost = 0
        let licenseCost = 0
        let supportCost = 0

        // El usuario pidió explícitamente que GCP declare su naturaleza de fallback
        const sourceDeclared = 'GCP Pricing Estimate (Pendiente Auth Cloud Billing API)'

        try {
            // Como no tenemos la Service Account JSON por ahora, vamos directo al algoritmo de estimación
            // basado en precios públicos List Price de N2/E2 standard en us-central1

            for (const spec of specsArray) {
                // Compute Fallback Approximation
                const hourlyRate = (spec.vcpu * 0.035) + (spec.ram * 0.005) // E2 rates
                computeCost += hourlyRate * 730

                if (spec.storageGB) {
                    storageCost += spec.storageGB * 0.10 // pd-standard
                }

                // Licenses (Windows Server)
                if (spec.os && spec.os.toLowerCase() === 'windows') {
                    licenseCost += spec.vcpu * 0.046 * 730
                }
            }

            // Egress (GCP cobra ~$0.085 por GB saliente usando Premium Tier a Latam/US)
            const egressGB = 2000
            if (egressGB > 200) { // GCP da 200GB libres
                egressCost += (egressGB - 200) * 0.085
            }

            // Support: Standard Plan ($29 base)
            supportCost = 29

            const totalMonthly = computeCost + storageCost + egressCost + licenseCost + supportCost

            return {
                provider: 'GCP',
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
            console.error('[GCP Pricing] Critical Error:', err)
            return { provider: 'GCP', error: err.message }
        }
    }
}

module.exports = GCPPricing
