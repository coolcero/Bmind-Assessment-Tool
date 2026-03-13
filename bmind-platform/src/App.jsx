import { useEffect } from 'react'
import useAssessmentStore from './store/useAssessmentStore'
import useThemeStore from './store/useThemeStore'
import Workspace from './views/Workspace'

// =============================================================================
// App — Layout unificado con dark/light toggle
// =============================================================================

export default function App() {
  const { isConfigured, clearAll, assessmentData, isGeneratingIaC, generateIaC } = useAssessmentStore()
  const { theme, toggleTheme, initTheme } = useThemeStore()

  // Initialize theme on mount
  useEffect(() => { initTheme() }, []) // eslint-disable-line

  const isDark = theme === 'dark'

  return (
    <div className="min-h-screen bg-bmind-bg-deep transition-colors duration-300">
      {/* ====== HEADER ====== */}
      <header className="sticky top-0 z-50 px-6 py-3 border-b border-bmind-border/30 bg-bmind-bg-deep/90 backdrop-blur-xl transition-colors duration-300">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-bmind-neon/10 border border-bmind-neon/20">
              <span className="text-base">🏗️</span>
              <div className="absolute inset-0 rounded-xl animate-pulse-neon" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight gradient-text leading-tight">Bmind Assessment Tool</h1>
              <p className="text-[9px] text-bmind-text-muted uppercase tracking-[0.15em]">
                Consultor Cloud Agnóstico — Multi-Cloud
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            {/* Deployment IaC */}
            {assessmentData?.nodos_infraestructura?.length > 0 && (
              <button 
                onClick={async () => {
                  const tf = await generateIaC()
                  if (tf) {
                    // Descargar string como archivo .tf
                    const blob = new Blob([tf], { type: "text/plain" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "main.tf";
                    a.click();
                    URL.revokeObjectURL(url);
                  }
                }}
                disabled={isGeneratingIaC}
                className="px-3 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer bg-bmind-neon/10 border-bmind-neon/30 text-bmind-neon hover:bg-bmind-neon/20 hover:border-bmind-neon flex items-center gap-1.5 disabled:opacity-50"
                title="Generar Terraform (IaC)"
              >
                {isGeneratingIaC ? '⏳ Generando IaC...' : '💻 Export Terraform'}
              </button>
            )}

            {/* Export */}
            <button className="px-3 py-1.5 rounded-lg text-[10px] font-medium border transition-all cursor-pointer
              bg-white/[0.03] border-bmind-border text-bmind-text-muted hover:text-bmind-text
              hover:border-bmind-border-light flex items-center gap-1.5"
              title="Export Proposal"
            >
              📥 Export Proposal
            </button>

            {/* Theme toggle */}
            <button onClick={toggleTheme}
              className="px-2.5 py-1.5 rounded-lg text-[10px] font-medium border transition-all cursor-pointer
                bg-white/[0.03] border-bmind-border text-bmind-text-muted hover:text-bmind-text
                hover:border-bmind-border-light flex items-center gap-1.5"
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {isDark ? '☀️ Claro' : '🌙 Oscuro'}
            </button>

            {/* Clear Dashboard */}
            <button onClick={clearAll}
              className="px-2.5 py-1 rounded-lg text-[10px] font-medium text-bmind-text-muted border border-bmind-border
              hover:text-bmind-red hover:border-bmind-red/30 transition-all cursor-pointer">
              🗑️ Limpiar
            </button>

            {/* API Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-bmind-neon/5 border border-bmind-neon/15">
              <div className={`w-2 h-2 rounded-full ${isConfigured ? 'bg-bmind-neon animate-pulse' : 'bg-bmind-amber animate-pulse'}`} />
              <span className={`text-[10px] font-medium ${isConfigured ? 'text-bmind-neon' : 'text-bmind-amber'}`}>
                {isConfigured ? 'IA Conectada' : 'API Pending'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* ====== WORKSPACE ====== */}
      <Workspace />
    </div>
  )
}
