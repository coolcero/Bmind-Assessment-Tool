// =============================================================================
// BentoGrid — Layout de cuadrícula tipo "Bento Box" para el Dashboard
// Contiene slots para: Avatar 3D, Diagrama de Infra, ROI, Panel de Acciones
// =============================================================================

export default function BentoGrid({ children }) {
    return (
        <div className="grid grid-cols-12 gap-4 auto-rows-min animate-fade-in">
            {children}
        </div>
    )
}

// --- Tarjeta individual del Bento ---
export function BentoCard({
    children,
    colSpan = 6,
    rowSpan = 1,
    title,
    subtitle,
    accentColor = 'neon', // 'neon' | 'purple' | 'red' | 'cyan'
    className = '',
    noPadding = false,
}) {
    const accentMap = {
        neon: 'border-bmind-neon/10 hover:border-bmind-neon/25',
        purple: 'border-bmind-purple/10 hover:border-bmind-purple/25',
        red: 'border-bmind-red/10 hover:border-bmind-red/25',
        cyan: 'border-cyan/10 hover:border-cyan/25',
    }

    const titleColorMap = {
        neon: 'text-bmind-neon',
        purple: 'text-bmind-purple',
        red: 'text-bmind-red',
        cyan: 'text-bmind-cyan',
    }

    return (
        <div
            className={`
        col-span-${colSpan}
        bg-bmind-bg-card/80 backdrop-blur-sm
        border ${accentMap[accentColor]}
        rounded-2xl
        transition-all duration-300 ease-out
        hover:shadow-lg hover:shadow-black/20
        ${noPadding ? '' : 'p-5'}
        ${className}
      `}
            style={{ gridRow: `span ${rowSpan}` }}
        >
            {/* Encabezado de la tarjeta */}
            {title && (
                <div className="mb-4">
                    <h3 className={`text-sm font-semibold uppercase tracking-wider ${titleColorMap[accentColor]}`}>
                        {title}
                    </h3>
                    {subtitle && (
                        <p className="text-xs text-bmind-text-muted mt-0.5">{subtitle}</p>
                    )}
                </div>
            )}

            {/* Contenido */}
            {children}
        </div>
    )
}
