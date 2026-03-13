// =============================================================================
// CanvasRenderer.jsx — EPIC 18: Consulting-Grade Dynamic Canvas
// Interprets AI-generated JSON canvas into a professional proposal UI.
// Primitives: Hero | Section | Card | Metric | Chart | Diagram | Timeline |
//             Comparison | Recommendations | Table | Markdown | Divider
// =============================================================================

import React from 'react'
import DiagramRenderer from './renderers/DiagramRenderer'
import TableRenderer from './renderers/TableRenderer'
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    CartesianGrid, PieChart, Pie, Cell, LineChart, Line, Legend
} from 'recharts'

const CHART_COLORS = ['#f80000', '#39ff14', '#00c8ff', '#a855f7', '#f59e0b', '#ec4899', '#22d3ee']

// ─────────────────────────────────────────────────────────────────────────────
// HERO — Full-width consulting proposal header
// ─────────────────────────────────────────────────────────────────────────────

function HeroBlock({ item }) {
    const badge = item.badge || item.subtitle
    return (
        <div className="relative rounded-2xl overflow-hidden border border-bmind-neon/20 bg-gradient-to-br from-[#0c0c1a] via-[#10101e] to-[#0a0a14] p-8 mb-2">
            {/* Glow */}
            <div className="absolute inset-0 pointer-events-none"
                style={{ background: 'radial-gradient(ellipse 70% 60% at 15% 50%, #39ff1415, transparent), radial-gradient(ellipse 50% 40% at 85% 50%, #7c3aed12, transparent)' }} />

            <div className="relative flex flex-col gap-4">
                {badge && (
                    <span className="self-start px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border border-bmind-neon/30 bg-bmind-neon/5 text-bmind-neon">
                        {badge}
                    </span>
                )}

                <div>
                    <h1 className="text-2xl font-extrabold gradient-text leading-tight mb-2">
                        {item.text || item.title}
                    </h1>
                    {item.description && (
                        <p className="text-[12px] text-bmind-text-dim leading-relaxed max-w-3xl">
                            {item.description}
                        </p>
                    )}
                </div>

                {/* Optional stats row */}
                {Array.isArray(item.stats) && item.stats.length > 0 && (
                    <div className="flex flex-wrap gap-4 pt-2 border-t border-bmind-border/20">
                        {item.stats.map((s, i) => {
                            const label = typeof s === 'string' ? s : s.label
                            const value = typeof s === 'object' ? s.value : null
                            return (
                                <div key={i} className="text-center">
                                    {value && <p className="text-lg font-bold text-bmind-neon">{value}</p>}
                                    <p className="text-[10px] text-bmind-text-muted">{label}</p>
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// SECTION — Titled container grouping for sub-items
// ─────────────────────────────────────────────────────────────────────────────

function SectionBlock({ item }) {
    const children = item.items || item.children || []
    return (
        <div className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/20 overflow-hidden">
            {item.title && (
                <div className="px-5 py-3 border-b border-bmind-border/20 bg-black/20 flex items-center gap-2">
                    {item.icon && <span className="text-base">{item.icon}</span>}
                    <span className="text-xs font-bold text-bmind-text uppercase tracking-wider">{item.title}</span>
                </div>
            )}
            <div className="p-5 space-y-4">
                {item.content && (
                    <p className="text-[12px] text-bmind-text-dim leading-relaxed whitespace-pre-line">{item.content}</p>
                )}
                {children.map((child, ci) => renderCanvasItem(child, ci))}
            </div>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD — Single info card (can be gridded by parent)
// ─────────────────────────────────────────────────────────────────────────────

function CardBlock({ item }) {
    return (
        <div className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/30 p-5">
            {item.icon && <span className="text-2xl mb-2 block">{item.icon}</span>}
            {item.title && (
                <p className="text-xs font-bold text-bmind-text uppercase tracking-wider mb-2">{item.title}</p>
            )}
            {item.content && (
                <p className="text-[12px] text-bmind-text-dim leading-relaxed">{item.content}</p>
            )}
            {Array.isArray(item.items) && (
                <ul className="mt-3 space-y-1">
                    {item.items.map((it, i) => (
                        <li key={i} className="text-[11px] text-bmind-text-dim flex items-start gap-2">
                            <span className="text-bmind-neon/60 mt-0.5">▸</span>
                            <span>{typeof it === 'string' ? it : it.text || JSON.stringify(it)}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// CARDS GRID — Array of cards rendered in a responsive grid
// ─────────────────────────────────────────────────────────────────────────────

function CardsBlock({ item }) {
    const cards = item.cards || item.items || []
    const cols = cards.length <= 2 ? 'grid-cols-1 sm:grid-cols-2' :
                 cards.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
    return (
        <div>
            {item.title && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-bmind-cyan mb-3">{item.title}</p>
            )}
            <div className={`grid ${cols} gap-3`}>
                {cards.map((c, i) => <CardBlock key={i} item={typeof c === 'string' ? { content: c } : c} />)}
            </div>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// METRIC — Key performance / financial metrics
// ─────────────────────────────────────────────────────────────────────────────

function MetricsBlock({ item }) {
    const kpis = item.items || item.metrics || item.kpis || []
    const colorClasses = [
        'text-bmind-red border-bmind-red/20 bg-bmind-red/5',
        'text-bmind-neon border-bmind-neon/20 bg-bmind-neon/5',
        'text-bmind-amber border-bmind-amber/20 bg-bmind-amber/5',
        'text-bmind-purple border-bmind-purple/20 bg-bmind-purple/5',
        'text-bmind-cyan border-bmind-cyan/20 bg-bmind-cyan/5',
    ]
    const cols = kpis.length <= 2 ? 'grid-cols-2' : kpis.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'
    return (
        <div>
            {item.title && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-bmind-text mb-3">{item.title}</p>
            )}
            <div className={`grid ${cols} gap-3`}>
                {kpis.map((kpi, i) => {
                    const label = typeof kpi === 'string' ? `Métrica ${i + 1}` : (kpi.label || kpi.name || '')
                    const value = typeof kpi === 'string' ? kpi : (kpi.value || kpi.metric || '')
                    const detail = typeof kpi === 'object' ? (kpi.detail || kpi.description || kpi.icon || '') : ''
                    const cc = colorClasses[i % 5]
                    return (
                        <div key={i} className={`rounded-xl border ${cc} p-4 text-center`}>
                            {detail && <p className="text-xl mb-1">{detail.length <= 2 ? detail : ''}</p>}
                            <p className={`text-xl font-bold ${cc.split(' ')[0]}`}>{value}</p>
                            <p className="text-[9px] text-bmind-text-muted uppercase tracking-wider mt-1">{label}</p>
                            {typeof kpi === 'object' && kpi.icon && kpi.icon.length > 2 && (
                                <p className="text-[9px] text-bmind-text-muted mt-0.5">{kpi.icon}</p>
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// CHART — Bar, Pie, Line chart
// ─────────────────────────────────────────────────────────────────────────────

function ChartBlock({ item }) {
    const data = item.data || []
    if (!data.length) return null

    const type = item.chartType || item.type_chart || 'bar'
    const isPie = type === 'pie'
    const isLine = type === 'line'

    return (
        <div className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/30 overflow-hidden">
            <div className="px-5 py-3 border-b border-bmind-border/20 bg-black/20">
                <span className="text-xs font-bold text-bmind-amber">📊 {item.title || 'Análisis'}</span>
            </div>
            <div className="p-4">
                <ResponsiveContainer width="100%" height={220}>
                    {isPie ? (
                        <PieChart>
                            <Pie data={data} cx="50%" cy="50%" outerRadius={85} dataKey="value"
                                label={({ name, value }) => `${name}: ${value}`} labelLine>
                                {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 11 }} />
                            <Legend wrapperStyle={{ fontSize: 10, color: '#a1a1aa' }} />
                        </PieChart>
                    ) : isLine ? (
                        <LineChart data={data}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1a1a2e" />
                            <XAxis dataKey="name" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                            <YAxis tick={{ fill: '#71717a', fontSize: 10 }} />
                            <Tooltip contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 11 }} />
                            <Legend wrapperStyle={{ fontSize: 10, color: '#a1a1aa' }} />
                            <Line type="monotone" dataKey="value" stroke="#39ff14" strokeWidth={2} dot={{ fill: '#39ff14' }} />
                        </LineChart>
                    ) : (
                        <BarChart data={data} barGap={4}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1a1a2e" />
                            <XAxis dataKey="name" tick={{ fill: '#a1a1aa', fontSize: 10 }} />
                            <YAxis tick={{ fill: '#71717a', fontSize: 10 }} />
                            <Tooltip contentStyle={{ background: '#16161f', border: '1px solid #2a2a3a', borderRadius: 8, fontSize: 11 }}
                                formatter={(val) => [`$${Number(val).toLocaleString('en-US')}`, '']} />
                            <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                                {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length] + 'cc'} />)}
                            </Bar>
                        </BarChart>
                    )}
                </ResponsiveContainer>
            </div>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// TIMELINE — Migration / implementation phases
// ─────────────────────────────────────────────────────────────────────────────

function TimelineBlock({ item }) {
    const steps = item.steps || item.phases || []
    return (
        <div className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/30 p-5">
            {item.title && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-bmind-purple mb-4">
                    🗺️ {item.title}
                </p>
            )}
            <ol className="relative border-l border-bmind-purple/30 ml-3">
                {steps.map((step, i) => {
                    const label = typeof step === 'string' ? step : (step.name || step.phase || step.title || JSON.stringify(step))
                    const detail = typeof step === 'object' ? (step.description || step.detail || step.duration || '') : ''
                    return (
                        <li key={i} className="mb-6 ml-6 last:mb-0">
                            <span className="absolute -left-[11px] flex h-5 w-5 items-center justify-center rounded-full bg-bmind-bg-deep border-2 border-bmind-purple/60">
                                <span className="text-[9px] font-bold text-bmind-purple">{i + 1}</span>
                            </span>
                            <p className="text-[12px] font-semibold text-bmind-text">{label}</p>
                            {detail && <p className="text-[11px] text-bmind-text-dim mt-0.5">{detail}</p>}
                        </li>
                    )
                })}
            </ol>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// COMPARISON — Side-by-side current vs target, or provider comparison
// ─────────────────────────────────────────────────────────────────────────────

function ComparisonBlock({ item }) {
    // Object-style {columns, rows} or array-style options/items
    if (Array.isArray(item.columns) && Array.isArray(item.rows)) {
        return <TableRenderer columns={item.columns} rows={item.rows} title={item.title} />
    }
    const options = item.options || item.items || []
    if (options.length === 0) return null
    const cols = Object.keys(options[0]).filter(k => k !== 'highlight')
    const rows = options.map(o => cols.map(col => o[col] ?? ''))
    return <TableRenderer columns={cols} rows={rows} title={item.title || 'Comparativa'} />
}

// ─────────────────────────────────────────────────────────────────────────────
// RECOMMENDATIONS — Action items, best practices
// ─────────────────────────────────────────────────────────────────────────────

function RecommendationsBlock({ item }) {
    const recs = item.items || item.recommendations || []
    const icons = ['💡', '🚀', '✅', '🔒', '📈', '🧩', '⚡', '🎯']
    return (
        <div className="rounded-xl border border-bmind-neon/20 bg-bmind-neon/[0.02] p-5">
            {item.title && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-bmind-neon mb-4">
                    {item.title}
                </p>
            )}
            <ul className="space-y-3">
                {recs.map((rec, i) => {
                    const text = typeof rec === 'string' ? rec : (rec.text || rec.title || rec.recommendation || JSON.stringify(rec))
                    const detail = typeof rec === 'object' ? (rec.detail || rec.description || '') : ''
                    return (
                        <li key={i} className="flex items-start gap-3">
                            <span className="text-base leading-none mt-0.5 shrink-0">{icons[i % icons.length]}</span>
                            <div>
                                <span className="text-[12px] text-bmind-text-dim leading-relaxed">{text}</span>
                                {detail && <p className="text-[10px] text-bmind-text-muted mt-0.5">{detail}</p>}
                            </div>
                        </li>
                    )
                })}
            </ul>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// MARKDOWN / TEXT
// ─────────────────────────────────────────────────────────────────────────────

function MarkdownBlock({ item }) {
    const content = item.text || item.content || ''
    return (
        <div className="rounded-xl border border-bmind-border/20 bg-bmind-bg-card/30 p-5">
            {item.title && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-bmind-cyan mb-3">{item.title}</p>
            )}
            <p className="text-[12px] text-bmind-text-dim leading-relaxed whitespace-pre-line">{content}</p>
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN DISPATCHER
// ─────────────────────────────────────────────────────────────────────────────

function renderCanvasItem(item, i) {
    const type = (item.type || '').toLowerCase().trim()

    switch (type) {
        case 'hero':           return <HeroBlock key={i} item={item} />
        case 'title':          return <HeroBlock key={i} item={item} />
        case 'section':        return <SectionBlock key={i} item={item} />
        case 'card':           return <CardBlock key={i} item={item} />
        case 'cards':          return <CardsBlock key={i} item={item} />
        case 'metric':
        case 'metrics':        return <MetricsBlock key={i} item={item} />
        case 'chart':          return <ChartBlock key={i} item={item} />
        case 'diagram':        return <DiagramRenderer key={i} engine={item.engine || 'mermaid'} code={item.code} />
        case 'table':          return <TableRenderer key={i} columns={item.columns} rows={item.rows} title={item.title} />
        case 'timeline':       return <TimelineBlock key={i} item={item} />
        case 'comparison':     return <ComparisonBlock key={i} item={item} />
        case 'recommendations':return <RecommendationsBlock key={i} item={item} />
        case 'markdown':
        case 'text':           return <MarkdownBlock key={i} item={item} />
        case 'divider':        return <hr key={i} className="border-bmind-border/20 my-1" />
        default:
            return (
                <div key={i} className="rounded-xl border border-bmind-border/10 bg-bmind-bg-card/10 px-4 py-2 opacity-30">
                    <p className="text-[9px] text-bmind-text-muted uppercase tracking-wider">{type || 'sección'}</p>
                </div>
            )
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────────────────────

export default function CanvasRenderer({ canvas, title }) {
    if (!canvas || !Array.isArray(canvas) || canvas.length === 0) return null

    return (
        <div className="space-y-5">
            {/* Header bar */}
            <div className="flex items-center justify-between">
                {title && (
                    <p className="text-[10px] text-bmind-text-muted uppercase tracking-wider">{title}</p>
                )}
                <span className="ml-auto shrink-0 px-2.5 py-1 rounded-lg bg-bmind-neon/5 border border-bmind-neon/15 text-[9px] text-bmind-neon font-bold uppercase tracking-wider">
                    ✦ IA Canvas
                </span>
            </div>

            {/* Sections */}
            {canvas.map((item, i) => renderCanvasItem(item, i))}
        </div>
    )
}
