import { useState } from 'react'
import { NavLink } from 'react-router-dom'

// =============================================================================
// Sidebar — Navegación con React Router NavLink
// =============================================================================

const icons = {
    dashboard: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="7" height="7" rx="1" />
            <rect x="14" y="3" width="7" height="7" rx="1" />
            <rect x="3" y="14" width="7" height="7" rx="1" />
            <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
    ),
    assessment: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
    ),
    compare: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="20" x2="18" y2="10" />
            <line x1="12" y1="20" x2="12" y2="4" />
            <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
    ),
    integrations: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
        </svg>
    ),
}

const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: icons.dashboard, path: '/dashboard' },
    { id: 'assessment', label: 'Assessment', icon: icons.assessment, path: '/assessment' },
    { id: 'compare', label: 'Comparativa', icon: icons.compare, path: '/comparativa' },
    { id: 'integrations', label: 'Integraciones', icon: icons.integrations, path: '/dashboard' },
]

export default function Sidebar() {
    const [collapsed, setCollapsed] = useState(false)

    return (
        <aside
            className={`
        fixed top-0 left-0 h-screen z-50
        flex flex-col
        bg-[#0d0d14]/90 backdrop-blur-xl
        border-r border-bmind-border/50
        transition-all duration-300 ease-in-out
        ${collapsed ? 'w-[72px]' : 'w-[240px]'}
      `}
        >
            {/* Logo */}
            <div className="flex items-center gap-3 px-5 py-6 border-b border-bmind-border/30">
                <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-bmind-neon/10 border border-bmind-neon/20 shrink-0">
                    <span className="text-lg">🏗️</span>
                    <div className="absolute inset-0 rounded-xl animate-pulse-neon" />
                </div>
                {!collapsed && (
                    <div className="overflow-hidden">
                        <h1 className="text-base font-bold tracking-tight gradient-text leading-tight">Bmind</h1>
                        <p className="text-[10px] text-bmind-text-muted uppercase tracking-[0.2em]">Assessment Tool</p>
                    </div>
                )}
            </div>

            {/* Navegación con NavLink */}
            <nav className="flex-1 px-3 py-4 space-y-1">
                {navItems.map((item) => (
                    <NavLink
                        key={item.id}
                        to={item.path}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) => `
              w-full flex items-center gap-3 px-3 py-2.5 rounded-lg
              text-sm font-medium transition-all duration-200 group no-underline
              ${isActive
                                ? 'bg-bmind-neon/10 text-bmind-neon border border-bmind-neon/20'
                                : 'text-bmind-text-dim hover:text-bmind-text hover:bg-white/[0.03] border border-transparent'
                            }
            `}
                        end={item.path === '/dashboard'}
                    >
                        {({ isActive }) => (
                            <>
                                <span className={`shrink-0 transition-colors duration-200 ${isActive ? 'text-bmind-neon' : 'text-bmind-text-muted group-hover:text-bmind-text-dim'}`}>
                                    {item.icon}
                                </span>
                                {!collapsed && <span>{item.label}</span>}
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* Toggle colapsar */}
            <div className="px-3 py-4 border-t border-bmind-border/30">
                <button
                    onClick={() => setCollapsed(!collapsed)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg
            text-bmind-text-muted hover:text-bmind-text-dim hover:bg-white/[0.03]
            transition-all duration-200 text-xs cursor-pointer"
                >
                    <svg
                        width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
                        className={`transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`}
                    >
                        <polyline points="11 17 6 12 11 7" />
                        <polyline points="18 17 13 12 18 7" />
                    </svg>
                    {!collapsed && <span>Colapsar</span>}
                </button>
                {!collapsed && (
                    <p className="text-center text-[10px] text-bmind-text-muted mt-3">v2.0 — Multi-Cloud</p>
                )}
            </div>
        </aside>
    )
}
