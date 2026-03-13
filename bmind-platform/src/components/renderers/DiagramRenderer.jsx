// =============================================================================
// DiagramRenderer.jsx — EPIC 15
// Interprets structured JSON to render Mermaid diagrams securely in the UI.
// =============================================================================

import React, { useEffect, useRef, useState } from 'react';
import mermaid from 'mermaid';
import { Network } from 'lucide-react';

export default function DiagramRenderer({ code, engine = 'mermaid' }) {
    const containerRef = useRef(null);
    const [error, setError] = useState(null);
    const [svg, setSvg] = useState(null);

    // ── Mermaid syntax sanitizer ──────────────────────────────────────────────
    // LLM output often contains parentheses, accents, and special chars inside
    // Mermaid node labels which cause parse errors. This function fixes them.
    function sanitizeMermaid(raw) {
        if (!raw) return raw;

        // Step 1: Normalize escaped newlines first
        let out = raw.replace(/\\n/g, '\n').trim();

        // Step 2: Strip parens CHARS (not content) inside ALL node label brackets.
        // This handles:
        //   DB[(MySQL)]        → DB[MySQL]   (cylinder syntax: parens removed, text kept)
        //   Users[Usuarios (2000)] → Users[Usuarios 2000]  (inline parens removed)
        //   {Decision (A)}    → {Decision A}
        // We only remove the '(' and ')' chars, preserving the text inside them.
        out = out
            // Square brackets [ ... ] — rectangle / cylinder labels
            .replace(/\[([^\]]*)\]/g, (_, inner) => {
                const cleaned = inner.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
                return cleaned ? `[${cleaned}]` : '';
            })
            // Curly braces { ... } — rhombus / decision labels
            .replace(/\{([^}]*)\}/g, (_, inner) => {
                const cleaned = inner.replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
                return cleaned ? `{${cleaned}}` : '';
            });

        // Step 3: Replace accented characters (Mermaid parser is ASCII-only in some versions)
        out = out
            .replace(/[áàâä]/gi, c => c === c.toLowerCase() ? 'a' : 'A')
            .replace(/[éèêë]/gi, c => c === c.toLowerCase() ? 'e' : 'E')
            .replace(/[íìîï]/gi, c => c === c.toLowerCase() ? 'i' : 'I')
            .replace(/[óòôö]/gi, c => c === c.toLowerCase() ? 'o' : 'O')
            .replace(/[úùûü]/gi, c => c === c.toLowerCase() ? 'u' : 'U')
            .replace(/[ñ]/gi, c => c === c.toLowerCase() ? 'n' : 'N');

        // Step 4: Remove any stray double-quotes inside labels
        out = out.replace(/\[([^\]]*)"([^\]]*)\]/g, (_, a, b) => `[${a}${b}]`);

        return out;
    }

    useEffect(() => {
        let isMounted = true;
        
        async function renderDiagram() {
            if (!code) return;
            
            try {
                if (engine.toLowerCase() === 'mermaid') {
                    mermaid.initialize({
                        startOnLoad: false,
                        theme: 'dark',
                        themeVariables: {
                            primaryColor: '#0a0a14',
                            primaryTextColor: '#fff',
                            primaryBorderColor: '#39ff14',
                            lineColor: '#39ff14',
                            secondaryColor: '#1a1a2e',
                            tertiaryColor: '#1a1a2e'
                        },
                        securityLevel: 'loose'
                    });

                    const sanitizedCode = sanitizeMermaid(code);
                    const id = `mermaid-${Math.random().toString(36).substr(2, 9)}`;
                    const { svg: generatedSvg } = await mermaid.render(id, sanitizedCode);
                    
                    if (isMounted) {
                        setSvg(generatedSvg);
                        setError(null);
                    }
                } else {
                    if (isMounted) {
                        setError(`Diagram engine '${engine}' is not supported yet.`);
                    }
                }
            } catch (err) {
                console.error('[DiagramRenderer] Error rendering diagram:', err);
                if (isMounted) {
                    setError('Error al renderizar el diagrama de arquitectura. Verifica la sintaxis.');
                }
            }
        }

        renderDiagram();
        
        return () => {
            isMounted = false;
        };
    }, [code, engine]);

    if (error) {
        return (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-xs flex items-center gap-3">
                <Network className="w-5 h-5 shrink-0" />
                <span>{error}</span>
            </div>
        );
    }

    if (!svg) {
        return (
            <div className="flex flex-col items-center justify-center p-8 text-bmind-text-muted bg-bmind-bg-card/30 rounded-xl border border-bmind-border/20">
                <Network className="w-8 h-8 opacity-50 mb-3 animate-pulse text-bmind-neon" />
                <span className="text-xs uppercase tracking-wider font-bold">Generando diagrama...</span>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-bmind-neon/20 overflow-hidden bg-[#0c0c18] relative group">
            <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-[#0c0c18] to-transparent z-10 pointer-events-none" />
            <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-[#0c0c18] to-transparent z-10 pointer-events-none" />
            <div className="absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-[#0c0c18] to-transparent z-10 pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-[#0c0c18] to-transparent z-10 pointer-events-none" />
            
            <div 
                className="w-full flex items-center justify-center p-6 min-h-[300px] overflow-auto relative z-0"
                dangerouslySetInnerHTML={{ __html: svg }} 
            />
            
            <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity z-20">
                 <span className="px-2 py-1 rounded-md bg-white/10 backdrop-blur-md text-[9px] font-bold tracking-widest uppercase text-white/70 border border-white/10 shadow-lg">
                    {engine}
                </span>
            </div>
        </div>
    );
}
