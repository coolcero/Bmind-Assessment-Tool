// =============================================================================
// SafeSolutionRenderer — EPIC 9: AI Dynamic Solution Page Engine
// Convierte definiciones declarativas de <BMIND_PAGE> en UI rica y segura.
// La IA NUNCA puede enviar HTML/CSS/JS: solo JSON con "component" + data.
// =============================================================================

import { useMemo } from 'react'
import { ReactFlow, Background, Handle, Position, useNodesState, useEdgesState } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import DynamicReactCanvas from './DynamicReactCanvas'

// ─── Color palette by provider ───────────────────────────────────────────────
const PROVIDER_COLORS = {
    aws: '#ff9900', azure: '#0078d4', gcp: '#ea4335', oci: '#f80000',
    onprem: '#6b7280', bmind: '#39ff14', default: '#a855f7',
}

const NODE_ICONS = {
    LoadBalancer: '⚖️', Compute: '🖥️', Database: '🗄️', Storage: '📦',
    CDN: '🌐', Firewall: '🛡️', Cache: '⚡', Queue: '📬',
    Container: '📦', Kubernetes: '☸️', Internet: '🌍', default: '☁️',
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION COMPONENTS
// ─────────────────────────────────────────────────────────────────────────────

function SectionHero({ s }) {
    const badgeColor = {
        OCI: 'text-[#f80000] border-[#f80000]/30 bg-[#f80000]/5',
        AWS: 'text-[#ff9900] border-[#ff9900]/30 bg-[#ff9900]/5',
        Azure: 'text-[#0078d4] border-[#0078d4]/30 bg-[#0078d4]/5',
    }[s.badge?.split(' ')[0]] || 'text-bmind-neon border-bmind-neon/30 bg-bmind-neon/5'

    return (
        <div className="relative rounded-2xl overflow-hidden border border-bmind-border/20 bg-gradient-to-br from-bmind-bg-card/80 to-bmind-bg-deep/80 p-8">
            <div className="absolute inset-0 opacity-10"
                style={{ background: 'radial-gradient(ellipse 60% 50% at 80% 40%, #39ff1430, transparent)' }} />
            <div className="relative">
                {s.badge && (
                    <span className={`inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border mb-4 ${badgeColor}`}>
                        {s.badge}
                    </span>
                )}
                <h1 className="text-2xl font-extrabold gradient-text leading-tight mb-2">{s.title}</h1>
                {s.subtitle && <p className="text-sm text-bmind-text-dim leading-relaxed max-w-2xl">{s.subtitle}</p>}
                {s.client && (
                    <div className="mt-4 flex items-center gap-2">
                        <span className="text-[10px] text-bmind-text-muted uppercase tracking-wider">Cliente</span>
                        <span className="px-2 py-0.5 rounded-md bg-bmind-purple/10 border border-bmind-purple/20 text-[11px] text-bmind-purple font-semibold">{s.client}</span>
                    </div>
                )}
            </div>
        </div>
    )
}

function SectionExecutiveSummary({ s }) {
    return (
        <div className="rounded-xl border border-bmind-cyan/20 bg-bmind-cyan/[0.03] p-5">
            <h3 className="text-xs font-bold text-bmind-cyan uppercase tracking-wider mb-3 flex items-center gap-2">
                📋 {s.title || 'Resumen Ejecutivo'}
            </h3>
            <p className="text-[12px] text-bmind-text-dim leading-relaxed whitespace-pre-line">{s.content}</p>
        </div>
    )
}

// ─── Architecture Diagram with ReactFlow ─────────────────────────────────────
function ArchNode({ data }) {
    const icon = NODE_ICONS[data.nodeType] || NODE_ICONS.default
    const c = PROVIDER_COLORS[data.provider?.toLowerCase()] || PROVIDER_COLORS.default
    return (
        <div>
            <Handle type="target" position={Position.Top} style={{ background: c, width: 6, height: 6 }} />
            <div className="rounded-xl" style={{ minWidth: 130, background: '#1a1a2e', border: `2px solid ${c}60`, boxShadow: `0 0 16px ${c}15` }}>
                <div className="h-[2px]" style={{ background: c }} />
                <div className="px-3 py-2.5">
                    <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-base leading-none">{icon}</span>
                        <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: c }}>
                            {data.nodeType}
                        </span>
                    </div>
                    <div className="text-[11px] font-bold text-white truncate">{data.label}</div>
                    {data.specs && <div className="text-[9px] text-gray-400 mt-0.5 truncate">{data.specs}</div>}
                </div>
            </div>
            <Handle type="source" position={Position.Bottom} style={{ background: c, width: 6, height: 6 }} />
        </div>
    )
}

function SectionArchitectureDiagram({ s }) {
    const nodeTypes = useMemo(() => ({ arch: ArchNode }), [])

    // Auto-layout: stack top-to-bottom with layered positions
    const TYPE_LAYER = {
        Internet: 0, CDN: 0, Firewall: 0,
        LoadBalancer: 1,
        Compute: 2, Container: 2, Kubernetes: 2,
        Database: 3, Cache: 3,
        Storage: 4, Queue: 4,
    }

    const rawNodes = (s.nodes || [])
    const layerCount = {}
    const rfNodes = rawNodes.map((n, i) => {
        const layer = TYPE_LAYER[n.type] ?? 2
        const col = layerCount[layer] || 0
        layerCount[layer] = col + 1
        return {
            id: n.id || `node-${layer}-${col}-${i}`,
            type: 'arch',
            position: { x: col * 190 + 60, y: layer * 120 },
            data: { label: n.label || n.type, nodeType: n.type, specs: n.specs, provider: n.provider || 'oci' },
        }
    })

    const rfEdges = (s.edges || []).map((e, i) => ({
        id: `e${i}`, source: e.source, target: e.target,
        animated: true, style: { stroke: '#39ff1460', strokeWidth: 2 },
    }))

    const [nodes, , onNodesChange] = useNodesState(rfNodes)
    const [edges, , onEdgesChange] = useEdgesState(rfEdges)

    return (
        <div className="rounded-xl border border-bmind-neon/20 overflow-hidden">
            {s.title && (
                <div className="px-5 py-3 border-b border-bmind-neon/10 bg-bmind-neon/[0.03]">
                    <span className="text-xs font-bold text-bmind-neon flex items-center gap-2">🏗️ {s.title}</span>
                </div>
            )}
            <div style={{ height: 280, background: '#0c0c18' }}>
                <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes}
                    onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
                    fitView proOptions={{ hideAttribution: true }} minZoom={0.3} maxZoom={1.5}>
                    <Background color="#2a2a4a" gap={20} size={1} />
                </ReactFlow>
            </div>
        </div>
    )
}

function SectionNetworkTopology({ s }) {
    return <SectionArchitectureDiagram s={s} />
}

// ─── Cost Comparison ──────────────────────────────────────────────────────────
function SectionCostComparison({ s }) {
    const providers = s.providers || ['AWS', 'Azure', 'GCP', 'OCI']
    const pColors = { AWS: '#ff9900', Azure: '#0078d4', GCP: '#ea4335', OCI: '#f80000' }
    const rows = s.data || []

    const chartData = rows.map(r => ({
        name: r.item,
        ...providers.reduce((acc, p) => ({ ...acc, [p]: r[p.toLowerCase()] || 0 }), {})
    }))

    return (
        <div className="rounded-xl border border-bmind-border/20 overflow-hidden bg-bmind-bg-card/30">
            <div className="px-5 py-3 border-b border-bmind-border/20 bg-black/20">
                <span className="text-xs font-bold text-bmind-cyan flex items-center gap-2">🌐 {s.title || 'Comparativa Multi-Cloud'}</span>
            </div>
            {rows.length > 0 && (
                <>
                    <div className="overflow-x-auto">
                        <table className="w-full text-[11px]">
                            <thead>
                                <tr className="border-b border-bmind-border/20 bg-white/[0.02]">
                                    <th className="px-5 py-3 text-left text-bmind-text-muted font-bold uppercase tracking-wider text-[9px]">Concepto</th>
                                    {providers.map(p => (
                                        <th key={p} className="px-5 py-3 text-right font-bold text-[9px]" style={{ color: pColors[p] }}>{p}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-bmind-border/10">
                                {rows.map((r, i) => (
                                    <tr key={i} className="hover:bg-white/[0.01]">
                                        <td className="px-5 py-3.5 font-medium text-bmind-text-dim">{r.item}</td>
                                        {providers.map(p => (
                                            <td key={p} className="px-5 py-3.5 text-right font-mono text-bmind-text-dim">
                                                ${Number(r[p.toLowerCase()] || 0).toLocaleString()}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                                <tr className="bg-white/[0.03] border-t border-bmind-border/30">
                                    <td className="px-5 py-4 font-bold text-[10px] text-bmind-text uppercase tracking-wider">TOTAL MENSUAL</td>
                                    {providers.map(p => {
                                        const total = rows.reduce((sum, r) => sum + (r[p.toLowerCase()] || 0), 0)
                                        return (
                                            <td key={p} className="px-5 py-4 text-right font-bold text-[14px]" style={{ color: pColors[p] }}>
                                                ${total.toLocaleString()}
                                            </td>
                                        )
                                    })}
                                </tr>
                            </tbody>
                        </table>
                    </div>
                    {chartData.length > 0 && (
                        <div className="px-5 py-4 border-t border-bmind-border/20">
                            <ResponsiveContainer width="100%" height={160}>
                                <BarChart data={chartData} barGap={4}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#1a1a2e" />
                                    <XAxis dataKey="name" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                                    <YAxis tick={{ fill: '#71717a', fontSize: 10 }} />
                                    <Tooltip contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 11 }} />
                                    {providers.map(p => (
                                        <Bar key={p} dataKey={p} fill={pColors[p] + 'cc'} radius={[3, 3, 0, 0]} />
                                    ))}
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

function SectionPricingTable({ s }) {
    const rows = s.rows || []
    const headers = s.headers || ['Servicio', 'Descripción', 'Costo Mensual']
    return (
        <div className="rounded-xl border border-bmind-border/20 overflow-hidden bg-bmind-bg-card/30">
            <div className="px-5 py-3 border-b border-bmind-border/20 bg-black/20">
                <span className="text-xs font-bold text-bmind-amber flex items-center gap-2">💰 {s.title || 'Tabla de Precios'}</span>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                    <thead>
                        <tr className="border-b border-bmind-border/20 bg-white/[0.02]">
                            {headers.map((h, i) => (
                                <th key={i} className="px-5 py-3 text-left text-bmind-text-muted font-bold uppercase tracking-wider text-[9px]">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-bmind-border/10">
                        {rows.map((row, ri) => (
                            <tr key={ri} className="hover:bg-white/[0.01]">
                                {Array.isArray(row) ? row.map((cell, ci) => (
                                    <td key={ci} className="px-5 py-3.5 text-bmind-text-dim">{cell}</td>
                                )) : <td className="px-5 py-3.5 text-bmind-text-dim">{String(row)}</td>}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

function SectionSavingsAnalysis({ s }) {
    const actual = s.actual || 0
    const optimized = s.optimized || 0
    const saved = actual - optimized
    const pct = actual > 0 ? Math.round((saved / actual) * 100) : 0
    return (
        <div className="rounded-xl border border-bmind-neon/20 bg-bmind-neon/[0.02] p-5">
            <h4 className="text-xs font-bold text-bmind-neon uppercase tracking-wider mb-4 flex items-center gap-2">
                💚 {s.title || 'Análisis de Ahorro'}
            </h4>
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-[10px] text-bmind-text-muted uppercase tracking-wider">Ahorro Mensual</p>
                    <p className="text-3xl font-bold text-bmind-neon">${saved.toLocaleString()}</p>
                    <p className="text-xs text-bmind-text-muted mt-0.5">↓{pct}% vs ${actual.toLocaleString()}/mes actual</p>
                </div>
                <div className="text-right">
                    <p className="text-[10px] text-bmind-text-muted">Ahorro Anual</p>
                    <p className="text-xl font-bold text-bmind-text">${(saved * 12).toLocaleString()}</p>
                    {s.roi && <p className="text-[10px] text-bmind-purple font-bold">ROI: {s.roi}</p>}
                </div>
            </div>
        </div>
    )
}

function SectionInvestmentAnalysis({ s }) {
    const items = [
        { label: 'Ahorro Mensual', value: `$${Number(s.monthlySavings || 0).toLocaleString()}`, color: 'text-bmind-neon' },
        { label: 'Ahorro Anual', value: `$${Number(s.annualSavings || 0).toLocaleString()}`, color: 'text-bmind-neon' },
        { label: 'Costo Migración', value: `$${Number(s.migrationCost || 0).toLocaleString()}`, color: 'text-bmind-text' },
        { label: 'Payback', value: `${s.paybackMonths || '?'} meses`, color: 'text-bmind-amber' },
        { label: 'ROI 3 años', value: s.roi3y || s.roi || '?', color: 'text-bmind-purple' },
    ]
    return (
        <div className="rounded-xl border border-green-500/30 bg-green-500/[0.03] p-5">
            <h4 className="text-xs font-bold text-green-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                📈 {s.title || 'Análisis de Inversión y ROI'}
            </h4>
            <div className="grid grid-cols-5 gap-3">
                {items.map((it, i) => (
                    <div key={i} className="text-center">
                        <p className="text-[9px] text-bmind-text-muted uppercase leading-tight mb-1">{it.label}</p>
                        <p className={`text-base font-bold ${it.color}`}>{it.value}</p>
                    </div>
                ))}
            </div>
        </div>
    )
}

function SectionTimeline({ s, icon = '🗺️' }) {
    const steps = s.steps || []
    const cols = ['#f59e0b', '#22d3ee', '#39ff14', '#a855f7', '#ec4899', '#3b82f6']
    return (
        <div className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/30 p-5">
            <h4 className="text-xs font-bold text-bmind-text uppercase tracking-wider mb-4 flex items-center gap-2">
                {icon} {s.title || 'Plan de Implementación'}
            </h4>
            <div className="flex flex-col gap-0">
                {steps.map((step, i) => {
                    const c = cols[i % cols.length]
                    return (
                        <div key={i} className="flex gap-4">
                            <div className="flex flex-col items-center">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                                    style={{ background: `${c}15`, border: `2px solid ${c}50`, color: c }}>{i + 1}</div>
                                {i < steps.length - 1 && <div className="w-px flex-1 my-1" style={{ background: `${c}25` }} />}
                            </div>
                            <div className="flex-1 pb-4">
                                <div className="rounded-xl border p-3" style={{ borderColor: `${c}20`, background: `${c}03` }}>
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className="text-[12px] font-bold text-bmind-text">{step.phase || step.title}</span>
                                        {step.duration && (
                                            <span className="text-[9px] px-2 py-0.5 rounded-full font-bold" style={{ background: `${c}15`, color: c }}>⏱ {step.duration}</span>
                                        )}
                                    </div>
                                    {step.description && <p className="text-[11px] text-bmind-text-dim leading-relaxed">{step.description}</p>}
                                    {Array.isArray(step.deliverables) && step.deliverables.length > 0 && (
                                        <div className="flex flex-wrap gap-1 mt-2">
                                            {step.deliverables.map((d, j) => (
                                                <span key={j} className="text-[9px] px-2 py-0.5 rounded-md bg-white/[0.04] border border-bmind-border/30 text-bmind-text-muted">📋 {d}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function SectionRiskAnalysis({ s }) {
    const items = s.items || s.risks || []
    const severityColor = { high: 'text-bmind-red border-bmind-red/20', medium: 'text-bmind-amber border-bmind-amber/20', low: 'text-bmind-neon border-bmind-neon/20' }
    return (
        <div className="rounded-xl border border-bmind-red/20 bg-bmind-red/[0.02] p-5">
            <h4 className="text-xs font-bold text-bmind-red uppercase tracking-wider mb-3 flex items-center gap-2">⚠️ {s.title || 'Análisis de Riesgos'}</h4>
            <div className="space-y-2">
                {items.map((item, i) => {
                    const text = typeof item === 'string' ? item : item.risk || item.text
                    const severity = typeof item === 'object' ? (item.severity || 'medium') : 'medium'
                    const sc = severityColor[severity] || severityColor.medium
                    return (
                        <div key={i} className={`flex items-start gap-3 rounded-lg border px-3 py-2 ${sc}`} style={{ background: 'rgba(255,255,255,0.01)' }}>
                            <span className="text-xs mt-0.5 shrink-0">
                                {severity === 'high' ? '🔴' : severity === 'medium' ? '🟡' : '🟢'}
                            </span>
                            <span className="text-[11px] text-bmind-text-dim leading-relaxed">{text}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function SectionChecklist({ s }) {
    const items = s.items || []
    return (
        <div className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/30 p-4">
            <h4 className="text-xs font-bold text-bmind-text uppercase tracking-wider mb-3">{s.title || 'Checklist'}</h4>
            <div className="space-y-2">
                {items.map((item, i) => {
                    const text = typeof item === 'string' ? item : item.text || item.requirement
                    const done = typeof item === 'object' ? !!item.done : false
                    return (
                        <div key={i} className="flex items-start gap-2.5 text-[11px]">
                            <span className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center text-[10px] shrink-0 ${done ? 'bg-bmind-neon/15 text-bmind-neon' : 'bg-white/[0.05] text-bmind-text-muted'}`}>
                                {done ? '✓' : '○'}
                            </span>
                            <span className="text-bmind-text-dim">{text}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function SectionValueProposition({ s }) {
    const items = s.items || []
    const colors = ['#a855f7', '#22d3ee', '#39ff14', '#f59e0b', '#3b82f6', '#ec4899']
    return (
        <div className="rounded-xl border border-bmind-purple/20 bg-bmind-purple/[0.03] p-5">
            <h4 className="text-xs font-bold text-bmind-purple uppercase tracking-wider mb-4 flex items-center gap-2">
                💎 {s.title || 'Propuesta de Valor'}
            </h4>
            <div className="grid grid-cols-2 gap-3">
                {items.map((item, i) => {
                    const text = typeof item === 'string' ? item : item.benefit || item.text
                    const c = colors[i % colors.length]
                    return (
                        <div key={i} className="flex items-start gap-2.5 rounded-lg p-3 border" style={{ borderColor: `${c}20`, background: `${c}04` }}>
                            <span className="w-5 h-5 rounded-md shrink-0 flex items-center justify-center text-[10px] font-bold mt-0.5" style={{ background: `${c}20`, color: c }}>{i + 1}</span>
                            <span className="text-[11px] text-bmind-text-dim leading-relaxed">{text}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function SectionNextSteps({ s }) {
    const items = s.items || s.steps || []
    return (
        <div className="rounded-xl border border-bmind-cyan/20 bg-bmind-cyan/[0.02] p-5">
            <h4 className="text-xs font-bold text-bmind-cyan uppercase tracking-wider mb-3 flex items-center gap-2">
                🚀 {s.title || 'Próximos Pasos'}
            </h4>
            <div className="space-y-2">
                {items.map((item, i) => {
                    const text = typeof item === 'string' ? item : item.step || item.text
                    return (
                        <div key={i} className="flex items-start gap-3">
                            <span className="w-5 h-5 rounded-full bg-bmind-cyan/15 border border-bmind-cyan/30 text-bmind-cyan text-[9px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                                {i + 1}
                            </span>
                            <span className="text-[12px] text-bmind-text-dim leading-relaxed">{text}</span>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function SectionCallToAction({ s }) {
    return (
        <div className="rounded-2xl border border-bmind-neon/30 bg-gradient-to-r from-bmind-neon/5 to-bmind-purple/5 p-6 text-center">
            <h3 className="text-base font-extrabold gradient-text mb-2">{s.title || '¿Listo para comenzar?'}</h3>
            {s.content && <p className="text-[12px] text-bmind-text-dim mb-4">{s.content}</p>}
            {s.cta && (
                <span className="inline-block px-6 py-2.5 rounded-xl bg-bmind-neon/10 border border-bmind-neon/30 text-bmind-neon font-bold text-sm">
                    {s.cta}
                </span>
            )}
        </div>
    )
}

function SectionMetrics({ s }) {
    const items = s.items || []
    const colors = ['text-bmind-red', 'text-bmind-neon', 'text-bmind-amber', 'text-bmind-purple', 'text-bmind-cyan']
    const borders = ['border-bmind-red/20', 'border-bmind-neon/20', 'border-bmind-amber/20', 'border-bmind-purple/20', 'border-bmind-cyan/20']
    const cols = items.length <= 2 ? 'grid-cols-2' : items.length === 3 ? 'grid-cols-3' : 'grid-cols-4'
    return (
        <div className={`grid ${cols} gap-3`}>
            {s.title && <div className="col-span-full text-xs font-bold text-bmind-text uppercase tracking-wider mb-1">{s.title}</div>}
            {items.map((m, i) => (
                <div key={i} className={`rounded-xl border ${borders[i % 5]} p-4 text-center bg-bmind-bg-card/30`}>
                    <p className="text-[9px] text-bmind-text-muted uppercase tracking-wider mb-1">{m.label}</p>
                    <p className={`text-xl font-bold ${colors[i % 5]}`}>{m.value}</p>
                    {m.detail && <p className="text-[9px] text-bmind-text-muted mt-0.5">{m.detail}</p>}
                </div>
            ))}
        </div>
    )
}

function SectionText({ s }) {
    return <p className="text-[12px] text-bmind-text-dim leading-relaxed whitespace-pre-line">{s.content || s.text}</p>
}

function SectionDivider() {
    return <div className="border-t border-bmind-border/20 my-1" />
}

// ─────────────────────────────────────────────────────────────────────────────
// DISPATCHER
// ─────────────────────────────────────────────────────────────────────────────
function renderSection(section, i) {
    const c = (section.type || section.component || '').toLowerCase()
    
    if (c === 'hero') return <SectionHero key={i} s={section} />
    if (c === 'executivesummary') return <SectionExecutiveSummary key={i} s={section} />
    if (c === 'architecturediagram' || c === 'networktopology' || c === 'servicemap' || c === 'diagram') return <SectionArchitectureDiagram key={i} s={section} />
    if (c === 'costcomparison' || c === 'chart') return <SectionCostComparison key={i} s={section} />
    if (c === 'pricingtable' || c === 'table') return <SectionPricingTable key={i} s={section} />
    if (c === 'savingsanalysis') return <SectionSavingsAnalysis key={i} s={section} />
    if (c === 'investmentanalysis') return <SectionInvestmentAnalysis key={i} s={section} />
    if (c === 'migrationplan') return <SectionTimeline key={i} s={section} icon="🚚" />
    if (c === 'implementationtimeline' || c === 'poctimeline') return <SectionTimeline key={i} s={section} icon={c === 'poctimeline' ? '🧪' : '🗺️'} />
    if (c === 'riskanalysis') return <SectionRiskAnalysis key={i} s={section} />
    if (c === 'compliancechecklist') return <SectionChecklist key={i} s={{ ...section, title: section.title || 'Compliance Checklist' }} />
    if (c === 'valueproposition') return <SectionValueProposition key={i} s={section} />
    if (c === 'nextsteps') return <SectionNextSteps key={i} s={section} />
    if (c === 'calltoaction') return <SectionCallToAction key={i} s={section} />
    if (c === 'metrics') return <SectionMetrics key={i} s={section} />
    if (c === 'text' || c === 'markdown') return <SectionText key={i} s={section} />
    if (c === 'dynamic_react') return <DynamicReactCanvas key={i} code={section.code} />
    if (c === 'divider') return <SectionDivider key={i} />
    
    // Unknown component: gentle fallback, never display raw JSON
    return (
        <div key={i} className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/30 p-4 opacity-50">
            <p className="text-[10px] text-bmind-text-muted uppercase tracking-wider">
                Contenido especial: {section.type || section.component || 'Desconocido'}
            </p>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN EXPORT
// ─────────────────────────────────────────────────────────────────────────────
export default function SafeSolutionRenderer({ page }) {
    if (!page || !Array.isArray(page.sections)) return null

    const opportunityLabels = {
        POC_DEPLOYMENT: { text: '🧪 POC', color: 'text-bmind-amber border-bmind-amber/30 bg-bmind-amber/5' },
        SOLUTION_DESIGN: { text: '🏗️ Solution Design', color: 'text-bmind-cyan border-bmind-cyan/30 bg-bmind-cyan/5' },
        MIGRATION: { text: '🚚 Migration', color: 'text-bmind-purple border-bmind-purple/30 bg-bmind-purple/5' },
        LICENSING_STRATEGY: { text: '📜 Licensing', color: 'text-bmind-amber border-bmind-amber/30 bg-bmind-amber/5' },
        INFRA_OPTIMIZATION: { text: '⚡ Optimization', color: 'text-bmind-neon border-bmind-neon/30 bg-bmind-neon/5' },
    }
    const opLabel = opportunityLabels[page.opportunityType]

    return (
        <div className="space-y-5">
            {/* Page meta header */}
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        {opLabel && (
                            <span className={`px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-widest border ${opLabel.color}`}>
                                {opLabel.text}
                            </span>
                        )}
                    </div>
                    {page.title && (
                        <h2 className="text-sm font-bold text-bmind-text">{page.title}</h2>
                    )}
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-lg bg-bmind-neon/5 border border-bmind-neon/15 text-[9px] text-bmind-neon font-bold uppercase tracking-wider">
                    ✦ Generado por IA
                </span>
            </div>

            {/* Sections */}
            {page.sections.map((section, i) => renderSection(section, i))}
        </div>
    )
}
