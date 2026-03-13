// =============================================================================
// InfraDiagram — Visualizador de Arquitectura Híbrido (D2 SVG / Mermaid)
// =============================================================================

import { useEffect, useRef } from 'react'
import mermaid from 'mermaid'
import useAssessmentStore from '../store/useAssessmentStore'

export default function InfraDiagram({ isFullscreen, onToggleFullscreen }) {
    const nodes = useAssessmentStore(s => s.assessmentData?.nodos_infraestructura) || []
    const diagramSVG = useAssessmentStore(s => s.diagramSVG)
    const isGeneratingDiagram = useAssessmentStore(s => s.isGeneratingDiagram)
    
    // EPIC 14: Dynamic solution properties for mermaid fallback
    const solutionPage = useAssessmentStore(s => s.solutionPage)
    const isMermaid = solutionPage?.diagramType === 'mermaid' || solutionPage?.diagram_type === 'mermaid'
    const mermaidCode = solutionPage?.diagramCode || solutionPage?.diagram_code

    // Referencias
    const svgContainerRef = useRef(null)
    const mermaidContainerRef = useRef(null)

    const hasNodes = nodes.length > 0 || mermaidCode

    // Opcional: Centrar y configurar pan/zoom manual para D2
    useEffect(() => {
        if (svgContainerRef.current && diagramSVG && !isMermaid) {
            const svgElement = svgContainerRef.current.querySelector('svg')
            if (svgElement) {
                svgElement.setAttribute('width', '100%')
                svgElement.setAttribute('height', '100%')
                svgElement.style.objectFit = 'contain'
            }
        }
    }, [diagramSVG, isMermaid])

    // Mermaid Rendering
    useEffect(() => {
        if (isMermaid && mermaidCode && mermaidContainerRef.current) {
            mermaid.initialize({ startOnLoad: false, theme: 'dark' });
            mermaid.render('mermaid-chart', mermaidCode).then((result) => {
                if (mermaidContainerRef.current) {
                    mermaidContainerRef.current.innerHTML = result.svg;
                }
            }).catch((e) => {
                console.error("Mermaid Render Error:", e);
                if (mermaidContainerRef.current) {
                     mermaidContainerRef.current.innerHTML = `<div class="text-red-400 text-xs">Error rendering mermaid: ${e.message}</div>`;
                }
            });
        }
    }, [isMermaid, mermaidCode]);

    if (!hasNodes && !isGeneratingDiagram) {
        return (
            <div className="w-full h-full flex items-center justify-center bg-[#0a0a12]">
                <div className="text-center p-8">
                    <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-bmind-neon/5 border border-bmind-neon/10 flex items-center justify-center">
                        <span className="text-4xl">🌐</span>
                    </div>
                    <p className="text-base font-bold text-bmind-text mb-1">Mapa de Arquitectura</p>
                    <p className="text-xs text-bmind-text-muted max-w-sm mx-auto">
                        La arquitectura declarativa profesional se generará de forma automática.
                    </p>
                </div>
            </div>
        )
    }

    return (
        <div className="w-full h-full relative rounded-xl overflow-hidden bg-[#0c0c18] flex flex-col">
            
            {/* Header / Controls */}
            <div className="absolute top-0 left-0 right-0 z-20 flex justify-between items-center p-3 pointer-events-none">
                <div className="px-3 py-1.5 rounded-lg text-[10px] font-bold bg-black/40 border border-white/10 text-emerald-400 backdrop-blur-md pointer-events-auto flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    {isMermaid ? 'Mermaid Engine' : 'D2 Engine'}
                </div>

                {onToggleFullscreen && (
                    <button
                        onClick={onToggleFullscreen}
                        className="pointer-events-auto px-3 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer
                        bg-white/[0.06] border border-white/10 text-gray-300 hover:bg-white/10 hover:text-white
                        backdrop-blur-md transition-all flex items-center gap-1.5"
                    >
                        {isFullscreen ? 'Minimizar' : 'Pantalla Completa'}
                    </button>
                )}
            </div>

            {/* Content Body */}
            <div className="flex-1 w-full h-full relative overflow-auto p-4 flex items-center justify-center mt-10">
                {isGeneratingDiagram && !diagramSVG && !isMermaid ? (
                    <div className="flex flex-col items-center justify-center text-center animate-pulse gap-3">
                        <div className="w-8 h-8 rounded-full border-t-2 border-bmind-neon animate-spin"></div>
                        <p className="text-xs text-bmind-text-dim font-mono">Compilando arquitectura con el LLM...</p>
                    </div>
                ) : isMermaid && mermaidCode ? (
                    <div 
                        ref={mermaidContainerRef}
                        className="w-full h-full min-w-[500px] min-h-[500px] flex items-center justify-center"
                    />
                ) : diagramSVG ? (
                    <div 
                        ref={svgContainerRef}
                        className="w-full h-full min-w-[500px] min-h-[500px] flex items-center justify-center"
                        dangerouslySetInnerHTML={{ __html: diagramSVG }} 
                    />
                ) : (
                    <div className="text-xs text-red-400 text-center font-mono">
                        Esperando datos de compilación...
                    </div>
                )}
            </div>

            {/* Legend */}
            <div className="absolute bottom-3 left-3 z-20 px-2 py-1 rounded bg-black/50 text-[10px] text-gray-400 backdrop-blur border border-white/5">
                Powered by Bmind Cloud Architect
            </div>
        </div>
    )
}
