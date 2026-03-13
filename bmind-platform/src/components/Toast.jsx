// =============================================================================
// Toast — Componente de notificaciones tipo toast
// =============================================================================

import { useState, useEffect } from 'react'

export default function Toast({ message, type = 'success', onClose, duration = 4000 }) {
    const [visible, setVisible] = useState(true)

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false)
            setTimeout(onClose, 300)
        }, duration)
        return () => clearTimeout(timer)
    }, [duration, onClose])

    const typeStyles = {
        success: 'border-bmind-neon/30 bg-bmind-neon/5 text-bmind-neon',
        error: 'border-bmind-red/30 bg-bmind-red/5 text-bmind-red',
        info: 'border-bmind-purple/30 bg-bmind-purple/5 text-bmind-purple',
        warning: 'border-bmind-amber/30 bg-bmind-amber/5 text-bmind-amber',
    }

    const typeIcons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️',
        warning: '⚠️',
    }

    return (
        <div
            className={`
        toast max-w-sm px-5 py-3.5 rounded-xl border backdrop-blur-xl
        flex items-start gap-3 shadow-2xl
        transition-all duration-300
        ${typeStyles[type]}
        ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}
      `}
        >
            <span className="text-lg shrink-0 mt-0.5">{typeIcons[type]}</span>
            <div>
                <p className="text-sm font-medium leading-snug">{message}</p>
            </div>
            <button
                onClick={() => { setVisible(false); setTimeout(onClose, 300) }}
                className="ml-auto shrink-0 text-bmind-text-muted hover:text-bmind-text transition-colors cursor-pointer"
            >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
            </button>
        </div>
    )
}
