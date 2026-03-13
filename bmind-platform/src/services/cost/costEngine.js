// =============================================================================
// costEngine.js — Bmind Cloud Cost Engine for OCI (Using OCI Pricing Service)
// =============================================================================

import {
    getComputePrice,
    getOKEPrice,
    getAutonomousDBPrice,
    getStoragePrice,
    getNetworkLBPrice,
    getNetworkEgressPrice
} from '../pricing/ociPricingService';

/**
 * Normaliza y limpia strings para buscar keywords (ej: "2 OCPUs" -> 2)
 */
function extractNumber(text, fallback = 1) {
    if (!text) return fallback;
    const match = String(text).match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : fallback;
}

/**
 * Analiza un nodo de infraestructura individual y categoriza su costo.
 * @param {object} node 
 * @returns {object|null} { category, service, unit_cost, quantity, total, breakdown }
 */
function analyzeNodeCost(node) {
    if (!node || !node.tipo) return null;

    const tipo = node.tipo.toLowerCase();
    const details = (node.detalles || "").toLowerCase();
    const nombre = (node.nombre || "").toLowerCase();

    // 1. OKE (Kubernetes) -> Managed Services
    if (tipo.includes('oke') || tipo.includes('kubernetes')) {
        const isEnhanced = details.includes('enhanced');
        const priceObj = getOKEPrice(isEnhanced);
        return {
            category: 'Managed Services',
            service: node.nombre || 'Oracle Kubernetes Engine',
            quantity: 1,
            ...priceObj
        };
    }

    // 2. Compute (VMs / Nodes) -> Compute
    if (tipo.includes('compute') || tipo.includes('vm') || tipo.includes('instancia') || tipo.includes('node') || tipo.includes('worker') || tipo.includes('server') || tipo.includes('bastion')) {
        const ocpus = extractNumber(details.match(/(\d+(\.\d+)?)\s*ocpu/i) ? details.match(/(\d+(\.\d+)?)\s*ocpu/i)[0] : null, 1);
        const ram = extractNumber(details.match(/(\d+(\.\d+)?)\s*gb\s*ram/i) ? details.match(/(\d+(\.\d+)?)\s*gb\s*ram/i)[0] : null, 8);
        
        let qty = extractNumber(nombre.match(/(\d+)\s*x/i) ? nombre.match(/(\d+)\s*x/i)[0] : null, 1);
        
        const priceObj = getComputePrice(ocpus, ram, qty);
        return {
            category: 'Compute',
            service: node.nombre || 'Compute Instance',
            quantity: qty,
            ...priceObj
        };
    }

    // 3. Autonomous Database -> Database
    if (tipo.includes('autonomous') || tipo.includes('atp') || tipo.includes('adw') || tipo.includes('database') || tipo.includes('db') || tipo.includes('mysql') || tipo.includes('oracle') || tipo.includes('redis')) {
        const ocpus = extractNumber(details.match(/(\d+(\.\d+)?)\s*ocpu/i) ? details.match(/(\d+(\.\d+)?)\s*ocpu/i)[0] : null, 1);
        const tbStorage = extractNumber(details.match(/(\d+(\.\d+)?)\s*tb/i) ? details.match(/(\d+(\.\d+)?)\s*tb/i)[0] : null, Math.ceil(extractNumber(details.match(/(\d+(\.\d+)?)\s*gb/i) ? details.match(/(\d+(\.\d+)?)\s*gb/i)[0] : null, 100) / 1024));
        
        const priceObj = getAutonomousDBPrice(ocpus, tbStorage || 1);
        return {
            category: 'Database',
            service: node.nombre || 'Managed Database',
            quantity: 1,
            ...priceObj
        };
    }

    // 4. Load Balancer -> Network
    if (tipo.includes('load balancer') || tipo.includes('lb') || tipo.includes('nginx') || tipo.includes('balancer') || tipo.includes('balanceador')) {
        const mbps = extractNumber(details.match(/(\d+(\.\d+)?)\s*mbps/i) ? details.match(/(\d+(\.\d+)?)\s*mbps/i)[0] : null, 10);
        
        const priceObj = getNetworkLBPrice(mbps);
        return {
            category: 'Network',
            service: node.nombre || 'Load Balancer',
            quantity: 1,
            ...priceObj
        };
    }

    // 5. Object Storage / Block Volume -> Storage
    if (tipo.includes('object storage') || tipo.includes('bucket') || tipo.includes('block volume') || tipo.includes('storage') || tipo.includes('disco') || tipo.includes('volumen')) {
        const isBlock = tipo.includes('block') || tipo.includes('disco') || tipo.includes('volumen');
        const stype = isBlock ? 'block' : 'object';

        const gbs = extractNumber(details.match(/(\d+(\.\d+)?)\s*gb/i) ? details.match(/(\d+(\.\d+)?)\s*gb/i)[0] : null, 100);
        const tbs = extractNumber(details.match(/(\d+(\.\d+)?)\s*tb/i) ? details.match(/(\d+(\.\d+)?)\s*tb/i)[0] : null, 0);
        
        const totalGB = tbs > 0 ? tbs * 1024 : gbs;

        const priceObj = getStoragePrice(stype, totalGB);
        return {
            category: 'Storage',
            service: node.nombre || (isBlock ? 'Block Volume' : 'Object Storage'),
            quantity: 1,
            ...priceObj
        };
    }

    return null;
}

/**
 * Procesa la arquitectura JSON generada por el LLM y calcula su costo total estimado
 * agrupando por categorías (Compute, Database, Storage, Network, Managed Services).
 * @param {Array<object>} architectureNodes 
 * @returns {object} { monthly_cost: number, breakdown: Array, categories: object }
 */
export function calculateArchitectureCost(architectureNodes) {
    if (!architectureNodes || !Array.isArray(architectureNodes) || architectureNodes.length === 0) {
        return { monthly_cost: 0, breakdown: [], categories: {} };
    }

    console.log('[CostEngine] 💰 Calculando costos reales usando OCI Pricing Catalog...');
    
    let totalMonthly = 0;
    const breakdown = [];
    const categories = {
        'Compute': 0,
        'Database': 0,
        'Storage': 0,
        'Network': 0,
        'Managed Services': 0
    };

    architectureNodes.forEach(node => {
        const item = analyzeNodeCost(node);
        if (item && !isNaN(item.total)) {
            totalMonthly += item.total;
            breakdown.push(item);
            if (categories[item.category] !== undefined) {
                categories[item.category] += item.total;
            } else {
                categories[item.category] = item.total;
            }
        }
    });

    // Añadir Egress estimado
    // Normalmente se extrae de los detalles globales, para demo asumiremos un buffer seguro.
    const egressPrice = getNetworkEgressPrice(0); // 0TB is free
    if (egressPrice.total > 0 && !isNaN(egressPrice.total)) {
        categories['Network'] += egressPrice.total;
        totalMonthly += egressPrice.total;
        breakdown.push({
            category: 'Network',
            service: 'Outbound Data Transfer',
            quantity: 1,
            ...egressPrice
        });
    }

    // Safety fallback contra Infinity/NaN
    if (!isFinite(totalMonthly) || isNaN(totalMonthly)) {
        totalMonthly = 0;
    }

    console.log(`[CostEngine] ✅ Costo mensual final estimado: $${totalMonthly.toFixed(2)}`);

    return {
        monthly_cost: Math.round(totalMonthly),
        breakdown,
        categories
    };
}
