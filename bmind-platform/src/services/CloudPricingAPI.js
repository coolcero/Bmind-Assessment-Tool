// =============================================================================
// CloudPricingAPI — Motor de precios reales conectado al Backend Bmind
// =============================================================================

const API_BASE_URL = 'http://localhost:3001/api/pricing'

/**
 * Llama al backend Bmind para comparar specs entre nubes
 * @param {Array} componentes - Array de requerimientos ej: [{ vcpu: 4, ram: 16 }]
 * @returns {object} - Objeto estructurado con proveedores comparados
 */
export async function quoteBulk(componentes) {
    if (!componentes || componentes.length === 0) return null;

    try {
        const specsArray = componentes.map(c => c.specs || { vcpu: 2, ram: 8, os: 'linux' });

        const response = await fetch(`${API_BASE_URL}/compare`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                specs: specsArray,
                region: 'us-east-1' // Se puede cambiar de forma dinámica luego
            })
        });

        if (!response.ok) {
            throw new Error(`Pricing API Error: ${response.statusText}`);
        }

        const data = await response.json();

        // Transformar la respuesta del backend al formato que necesita el UI actual
        // El frontend espera { items: [...], totalActual, totalOptimizado, ahorroPct, metadata }

        // En este MVP sin mapeo estricto del proveedor actual,
        // asumiremos que el "totalActual" es el onprem o AWS por defecto

        const comparisons = data.comparisons || [];
        const aws = comparisons.find(c => c.provider === 'AWS');
        let best = null;
        let minTotal = Infinity;

        comparisons.forEach(c => {
            if (!c.error && c.totalMonthly < minTotal) {
                minTotal = c.totalMonthly;
                best = c;
            }
        });

        const totalActual = aws ? aws.totalMonthly : (best ? best.totalMonthly * 1.3 : 0);
        const totalOptimizado = best ? best.totalMonthly : 0;
        const ahorroPct = totalActual > 0 ? Math.round((1 - totalOptimizado / totalActual) * 100) : 0;

        return {
            items: componentes, // Devolvemos los componentes originales para la vista de tabla
            totalActual: totalActual, // Simulado basado en benchmark
            totalOptimizado: totalOptimizado,
            ahorroPct: ahorroPct,
            fecha: new Date().toISOString().split('T')[0],
            rawComparisons: comparisons,
            metadata: data.metadata
        };

    } catch (error) {
        console.error("Failed to quote bulk from backend:", error);
        return null;
    }
}

export default {
    quoteBulk
}
