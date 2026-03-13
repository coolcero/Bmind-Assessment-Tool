const PricingOptimizationEngine = require('../normalizers/PricingOptimizationEngine')

exports.compareSpecs = async (req, res) => {
    try {
        const { specs, region = 'us-east-1' } = req.body

        if (!specs || !Array.isArray(specs)) {
            return res.status(400).json({ error: 'Valid "specs" array is required.' })
        }

        // El motor de normalización escaneará todas las nubes
        const results = await PricingOptimizationEngine.compareAll(specs, region)

        res.json(results)
    } catch (err) {
        console.error('[Pricing Controller] Error in compareSpecs:', err)
        res.status(500).json({ error: err.message || 'Internal Server Error calculating pricing.' })
    }
}
