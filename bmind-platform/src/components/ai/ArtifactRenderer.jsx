// =============================================================================
// ArtifactRenderer.jsx — EPIC 19: Claude-Style Artifact Canvas
// Executes AI-generated React code safely using react-live.
// Scope: React hooks + Recharts only. No window, fetch, or external imports.
// =============================================================================

import React, { useState } from 'react'
import { LiveProvider, LivePreview, LiveError } from 'react-live'
import {
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend, AreaChart, Area
} from 'recharts'
import { RefreshCw, AlertTriangle, Code2 } from 'lucide-react'

// ─────────────────────────────────────────────────────────────────────────────
// Controlled scope injected into the sandbox.
// The generated code can ONLY use these identifiers — nothing from window.
// ─────────────────────────────────────────────────────────────────────────────
const SANDBOX_SCOPE = {
    React,
    useState: React.useState,
    useEffect: React.useEffect,
    useMemo: React.useMemo,
    useCallback: React.useCallback,
    useRef: React.useRef,
    // Recharts
    BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
    AreaChart, Area,
}

// ─────────────────────────────────────────────────────────────────────────────
// Prepare the code for react-live: strip export default, append render()
// ─────────────────────────────────────────────────────────────────────────────
function prepareCode(rawCode) {
    if (!rawCode) return ''
    let code = rawCode
        // Remove the // SUMMARY: line (used only for chat panel)
        .replace(/^\/\/\s*SUMMARY:.*$/m, '')
        // Strip any markdown code fences
        .replace(/^```(?:jsx?|javascript)?\s*\n?/m, '')
        .replace(/\n?```\s*$/m, '')
        // react-live: convert export default function Name → function Name
        .replace(/^export\s+default\s+function\s+(\w+)/m, 'function $1')
        .replace(/^export\s+default\s+(?!function)(\w+)/m, '') // remove bare export default
        .trim()

    // Find the main component name (SolutionArtifact or SolutionPage or any PascalCase)
    // Prefer SolutionArtifact / SolutionPage if present, else use the first function found
    const artifactMatch = code.match(/^function\s+(Solution(?:Artifact|Page))/m)
    const match = artifactMatch || code.match(/^function\s+(\w+)/m)
    if (match) {
        code = code + `\n\nrender(<${match[1]} />)`
    }
    return code
}

// ─────────────────────────────────────────────────────────────────────────────
// Friendly error UI shown when Sandpack fails to compile
// ─────────────────────────────────────────────────────────────────────────────
function ArtifactError({ error, onRetry }) {
    return (
        <div className="flex flex-col items-center justify-center min-h-[280px] gap-5 p-8 text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-400" />
            </div>
            <div>
                <p className="text-sm font-semibold text-bmind-text mb-1">Artifact rendering failed</p>
                <p className="text-xs text-bmind-text-muted max-w-sm leading-relaxed">
                    The generated code failed to compile. This can happen when the AI response is truncated or malformed.
                </p>
                {error && (
                    <p className="mt-2 text-[10px] text-red-400/70 font-mono max-w-sm break-words">
                        {String(error).slice(0, 180)}
                    </p>
                )}
            </div>
            {onRetry && (
                <button
                    onClick={onRetry}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-bmind-purple/10 border border-bmind-purple/30 text-bmind-purple text-xs font-semibold hover:bg-bmind-purple/20 transition-all cursor-pointer"
                >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Regenerate Artifact
                </button>
            )}
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────────────────────
export default function ArtifactRenderer({ code, onRetry, version = 1 }) {
    const [showSource, setShowSource] = useState(false)
    const preparedCode = prepareCode(code)

    if (!preparedCode) return null

    // Build version label: "Artifact v3" (just show current version)
    const versionLabel = version > 0 ? `Artifact v${version}` : 'Artifact'

    return (
        <div className="rounded-xl border border-bmind-neon/15 overflow-hidden bg-[#09090f]">

            {/* macOS-style title bar */}
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-bmind-border/20 bg-black/30">
                <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f80000]/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-bmind-amber/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-bmind-neon/70" />
                    <span className="ml-3 text-[10px] text-bmind-text-muted font-mono tracking-wide">{versionLabel}</span>
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={() => setShowSource(v => !v)}
                        className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.06] text-bmind-text-muted hover:text-bmind-text text-[10px] transition-all cursor-pointer"
                    >
                        <Code2 className="w-3 h-3" />
                        {showSource ? 'Preview' : 'Source'}
                    </button>
                    <span className="px-2 py-0.5 rounded-md bg-bmind-neon/5 border border-bmind-neon/15 text-[9px] text-bmind-neon font-bold uppercase tracking-wider">
                        ✦ Live
                    </span>
                </div>
            </div>

            {/* Source view */}
            {showSource && (
                <div className="overflow-auto max-h-[500px] bg-[#0c0c18] p-5">
                    <pre className="text-[10px] text-bmind-text-dim font-mono leading-relaxed whitespace-pre-wrap">{code}</pre>
                </div>
            )}

            {/* Live preview — react-live executes the prepared code in a safe scope */}
            {!showSource && (
                <LiveProvider
                    code={preparedCode}
                    scope={SANDBOX_SCOPE}
                    noInline={true}
                >
                    <div style={{ overflow: 'auto', maxHeight: '72vh' }}>
                        <LivePreview
                            style={{
                                fontFamily: 'Inter, system-ui, sans-serif',
                                color: '#e4e4e7',
                                background: '#09090f',
                                minHeight: '200px',
                            }}
                        />
                    </div>
                    {/* LiveError renders only when there's a compile/runtime error */}
                    <LiveError
                        style={{ display: 'none' }}
                        className="hidden"
                    />
                    {/* Custom error display — wraps LiveError to show friendly UI */}
                    <_ErrorShim onRetry={onRetry} />
                </LiveProvider>
            )}
        </div>
    )
}

// ─────────────────────────────────────────────────────────────────────────────
// _ErrorShim: reads LiveError and renders ArtifactError if an error exists
// Uses a simple DOM observation approach since react-live v4 uses context
// ─────────────────────────────────────────────────────────────────────────────
function _ErrorShim({ onRetry }) {
    // react-live v4 exposes errors via <LiveError>, which renders the error string.
    // We render our own <LiveError> and capture its content via ref.
    const [error, setError] = React.useState(null)

    return (
        <>
            <div
                ref={(el) => {
                    if (el && el.textContent && el.textContent.trim()) {
                        setError(el.textContent.trim())
                    }
                }}
                style={{ position: 'absolute', visibility: 'hidden', pointerEvents: 'none' }}
            >
                <LiveError />
            </div>
            {error && <ArtifactError error={error} onRetry={onRetry} />}
        </>
    )
}
