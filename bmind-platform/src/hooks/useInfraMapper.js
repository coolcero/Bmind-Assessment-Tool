// =============================================================================
// useInfraMapper — Hook que traduce DATA_BLOCK a nodos React Flow
// Convierte componentes del assessment en topología visual
// =============================================================================

import { useMemo } from 'react'

// --- Mapeo de tipo a ícono ---
const TYPE_ICONS = {
    server: '🖥️',
    database: '🗄️',
    storage: '📦',
    loadbalancer: '⚖️',
    cdn: '🌐',
    cache: '⚡',
    queue: '📬',
}

// --- Mapeo de proveedor ---
const PROVIDER_MAP = {
    aws: 'aws',
    azure: 'azure',
    gcp: 'gcp',
    oci: 'oci',
    onprem: 'onprem',
    hibrido: 'onprem',
}

// --- Mapeo de status ---
const STATUS_MAP = {
    normal: 'normal',
    zombie: 'stress',
    sobredimensionado: 'stress',
    critico: 'stress',
    optimized: 'optimized',
}

// --- Layout por tipo de componente ---
function layoutNodes(components) {
    if (!components || components.length === 0) return { nodes: [], edges: [] }

    const nodes = []
    const edges = []

    // Separar por tipo
    const lbs = components.filter(c => c.tipo === 'loadbalancer' || c.tipo === 'cdn')
    const servers = components.filter(c => c.tipo === 'server' || c.tipo === 'cache' || c.tipo === 'queue')
    const dbs = components.filter(c => c.tipo === 'database')
    const storage = components.filter(c => c.tipo === 'storage')

    // Si no hay LB, crear uno virtual
    if (lbs.length === 0 && servers.length > 1) {
        lbs.push({ nombre: 'Load Balancer', tipo: 'loadbalancer', proveedor: 'onprem', status: 'normal' })
    }

    let yPos = 0
    const centerX = 300

    // Capa 1: Load Balancers / CDN
    lbs.forEach((comp, i) => {
        const id = `lb-${i}`
        nodes.push({
            id,
            type: 'cloud',
            position: { x: centerX + i * 220, y: yPos },
            data: {
                label: comp.nombre,
                provider: PROVIDER_MAP[comp.proveedor] || 'onprem',
                status: STATUS_MAP[comp.status] || 'normal',
                load: comp.cpu || 0,
                icon: TYPE_ICONS[comp.tipo] || '⚖️',
            },
        })
    })

    yPos += 150

    // Capa 2: Servidores
    const serverWidth = servers.length * 220
    const startX = centerX - serverWidth / 2 + 110
    servers.forEach((comp, i) => {
        const id = `srv-${i}`
        nodes.push({
            id,
            type: 'cloud',
            position: { x: startX + i * 220, y: yPos },
            data: {
                label: comp.nombre,
                sublabel: comp.tipo === 'cache' ? 'Cache' : comp.tipo === 'queue' ? 'Queue' : 'Servidor',
                provider: PROVIDER_MAP[comp.proveedor] || 'onprem',
                status: STATUS_MAP[comp.status] || 'normal',
                load: comp.cpu || 0,
                icon: TYPE_ICONS[comp.tipo] || '🖥️',
            },
        })

        // Edges desde LB → servidores
        lbs.forEach((_, j) => {
            edges.push({
                id: `lb${j}-srv${i}`,
                source: `lb-${j}`,
                target: id,
                animated: comp.status === 'critico' || comp.status === 'zombie',
                style: {
                    stroke: comp.status === 'critico' || comp.status === 'zombie'
                        ? '#ff4b4b'
                        : '#6b728050',
                    strokeWidth: 2,
                },
            })
        })
    })

    yPos += 160

    // Capa 3: Bases de datos
    const dbWidth = dbs.length * 220
    const dbStartX = centerX - dbWidth / 2 + 110
    dbs.forEach((comp, i) => {
        const id = `db-${i}`
        nodes.push({
            id,
            type: 'cloud',
            position: { x: dbStartX + i * 220, y: yPos },
            data: {
                label: comp.nombre,
                sublabel: 'Base de datos',
                provider: PROVIDER_MAP[comp.proveedor] || 'onprem',
                status: STATUS_MAP[comp.status] || 'normal',
                load: comp.cpu || 0,
                metric: 'I/O',
                icon: '🗄️',
            },
        })

        // Edges desde servidores → DB
        servers.forEach((_, j) => {
            edges.push({
                id: `srv${j}-db${i}`,
                source: `srv-${j}`,
                target: id,
                animated: comp.status === 'critico',
                style: {
                    stroke: comp.status === 'critico'
                        ? '#ff4b4b'
                        : '#6b728050',
                    strokeWidth: 2,
                },
            })
        })
    })

    // Capa 4: Storage (al lado de DB)
    storage.forEach((comp, i) => {
        const id = `st-${i}`
        nodes.push({
            id,
            type: 'cloud',
            position: { x: dbStartX + (dbs.length + i) * 220, y: yPos },
            data: {
                label: comp.nombre,
                sublabel: 'Almacenamiento',
                provider: PROVIDER_MAP[comp.proveedor] || 'onprem',
                status: STATUS_MAP[comp.status] || 'normal',
                icon: '📦',
            },
        })

        // Edges from servers to storage
        if (servers.length > 0) {
            edges.push({
                id: `srv0-st${i}`,
                source: 'srv-0',
                target: id,
                style: { stroke: '#6b728030', strokeWidth: 1.5 },
            })
        }
    })

    return { nodes, edges }
}

// =============================================================================
// HOOK
// =============================================================================
export default function useInfraMapper(assessmentData) {
    const mapped = useMemo(() => {
        if (!assessmentData?.componentes || assessmentData.componentes.length === 0) {
            return null
        }
        return layoutNodes(assessmentData.componentes)
    }, [assessmentData])

    return mapped
}
