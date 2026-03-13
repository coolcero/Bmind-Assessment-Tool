// =============================================================================
// ChatPanel — Panel de chat interactivo con input de texto y voz
// Muestra historial de mensajes con formato markdown
// =============================================================================

import { useState, useRef, useEffect } from 'react'
import useAssessmentStore from '../store/useAssessmentStore'

// --- Strip hidden JSON/BMIND_STATE from display ---
function parseAIResponse(text) {
    if (!text) return ''
    let clean = text
    // Remove BMIND_STATE and BMIND_CANVAS blocks (with or without code fences)
    clean = clean.replace(/```(?:json)?\s*<BMIND_STATE>[\s\S]*?<\/BMIND_STATE>\s*```/g, '')
    clean = clean.replace(/<BMIND_STATE>[\s\S]*?<\/BMIND_STATE>/g, '')
    clean = clean.replace(/```(?:json)?\s*<BMIND_CANVAS>[\s\S]*?<\/BMIND_CANVAS>\s*```/g, '')
    clean = clean.replace(/<BMIND_CANVAS>[\s\S]*?<\/BMIND_CANVAS>/g, '')
    // Remove JSON code blocks (EPIC 17: canvas format)
    clean = clean.replace(/```json?\s*\{[\s\S]*?\}\s*```/g, '')
    // Remove raw JSON objects with canvas or assistant_summary keys (EPIC 17 safety net)
    clean = clean.replace(/\{[^{}]*"(?:canvas|assistant_summary|nodos_infraestructura|componentes|conexiones|industria|proveedorActual)"[\s\S]*$/g, '')
    // Remove remaining code blocks
    clean = clean.replace(/```[\s\S]*?```/g, '')
    // Remove "Parte 2" headers
    clean = clean.replace(/\*\*Parte 2.*?\*\*:?/gi, '')
    clean = clean.replace(/###?\s*Parte 2.*$/gm, '')
    // Clean whitespace
    clean = clean.replace(/\n{3,}/g, '\n\n').trim()
    return clean
}

// --- Renderizar markdown básico (negrita, listas) ---
function renderMarkdown(text) {
    if (!text) return ''
    const cleaned = parseAIResponse(text)
    return cleaned
        // Encabezados
        .replace(/\*\*(.+?)\*\*/g, '<strong class="text-bmind-text font-semibold">$1</strong>')
        // Listas
        .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-bmind-text-dim">$1</li>')
        // Saltos de línea
        .replace(/\n/g, '<br/>')
}

export default function ChatPanel({
    messages = [],
    isProcessing = false,
    onSendMessage,
    onVoiceInput,
    isListening = false,
    isConfigured = false,
    error = null,
}) {
    const [input, setInput] = useState('')
    const messagesEndRef = useRef(null)
    const processingStep = useAssessmentStore(s => s.processingStep)

    // Auto-scroll al final
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, isProcessing, processingStep])

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!input.trim() || isProcessing) return
        onSendMessage(input.trim())
        setInput('')
    }

    return (
        <div className="flex flex-col h-full">
            {/* --- Área de mensajes --- */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-4">
                {/* Mensaje de bienvenida */}
                {messages.length === 0 && (
                    <div className="flex gap-3 animate-fade-in">
                        <div className="shrink-0 w-8 h-8 rounded-lg bg-bmind-neon/10 border border-bmind-neon/20 flex items-center justify-center text-sm">
                            🏗️
                        </div>
                        <div className="flex-1 rounded-2xl rounded-tl-sm bg-bmind-bg-card border border-bmind-border/30 px-4 py-3">
                            <p className="text-sm text-bmind-text leading-relaxed">
                                ¡Hola! 👋 Soy el <strong className="text-bmind-neon">Asistente Experto de Bmind</strong>.
                                Estoy aquí para analizar su infraestructura tecnológica y encontrar la mejor
                                combinación de servicios cloud — de cualquier proveedor — para optimizar su operación.
                            </p>
                            <p className="text-sm text-bmind-text-dim mt-2">
                                Cuénteme, <strong>¿cuáles son los principales retos tecnológicos que enfrenta
                                    su organización?</strong> Puede escribir o usar el micrófono 🎤
                            </p>
                        </div>
                    </div>
                )}

                {/* Historia de mensajes */}
                {messages.map((msg, i) => (
                    <div
                        key={i}
                        className={`flex gap-3 animate-slide-up ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
                    >
                        {/* Avatar */}
                        <div className={`
              shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-sm border
              ${msg.role === 'user'
                                ? 'bg-bmind-purple/10 border-bmind-purple/20'
                                : 'bg-bmind-neon/10 border-bmind-neon/20'
                            }
            `}>
                            {msg.role === 'user' ? '👤' : '🏗️'}
                        </div>

                        {/* Burbuja de mensaje */}
                        <div className={`
              flex-1 max-w-[85%] rounded-2xl px-4 py-3 border
              ${msg.role === 'user'
                                ? 'rounded-tr-sm bg-bmind-purple/8 border-bmind-purple/15 ml-auto'
                                : 'rounded-tl-sm bg-bmind-bg-card border-bmind-border/30'
                            }
            `}>
                            <div
                                className="text-sm text-bmind-text-dim leading-relaxed"
                                dangerouslySetInnerHTML={{ __html: renderMarkdown(msg.content) }}
                            />
                        </div>
                    </div>
                ))}

                {/* Indicador de procesamiento */}
                {isProcessing && (
                    <div className="flex gap-3 animate-fade-in">
                        <div className="shrink-0 w-8 h-8 rounded-lg bg-bmind-purple/10 border border-bmind-purple/20 flex items-center justify-center text-sm">
                            🏗️
                        </div>
                        <div className="rounded-2xl rounded-tl-sm bg-bmind-bg-card border border-bmind-purple/20 px-4 py-3">
                            <div className="flex items-center gap-2">
                                <div className="flex gap-1">
                                    <span className="w-2 h-2 rounded-full bg-bmind-purple animate-bounce" style={{ animationDelay: '0ms' }} />
                                    <span className="w-2 h-2 rounded-full bg-bmind-purple animate-bounce" style={{ animationDelay: '150ms' }} />
                                    <span className="w-2 h-2 rounded-full bg-bmind-purple animate-bounce" style={{ animationDelay: '300ms' }} />
                                </div>
                                <span className="text-xs text-bmind-purple">{processingStep || "Analizando multi-cloud..."}</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div className="mx-2 px-4 py-2 rounded-xl bg-bmind-red/10 border border-bmind-red/20 text-xs text-bmind-red">
                        ⚠️ {error}
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* --- Barra de entrada --- */}
            <form onSubmit={handleSubmit} className="shrink-0 pt-3 border-t border-bmind-border/20">
                <div className="flex items-center gap-2">
                    {/* Botón de micrófono */}
                    <button
                        type="button"
                        onClick={onVoiceInput}
                        disabled={!isConfigured}
                        className={`
              shrink-0 w-10 h-10 rounded-xl flex items-center justify-center
              transition-all duration-200 cursor-pointer border
              ${isListening
                                ? 'bg-bmind-cyan/20 border-cyan/40 text-bmind-cyan animate-pulse'
                                : 'bg-white/[0.03] border-bmind-border hover:border-bmind-cyan/30 text-bmind-text-muted hover:text-bmind-cyan'
                            }
              ${!isConfigured ? 'opacity-40 cursor-not-allowed' : ''}
            `}
                        title={isListening ? 'Escuchando...' : 'Hablar'}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                            <line x1="12" y1="19" x2="12" y2="23" />
                            <line x1="8" y1="23" x2="16" y2="23" />
                        </svg>
                    </button>

                    {/* Input de texto */}
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={!isConfigured ? 'Configura tu API Key en el sidebar...' : 'Escribe tu mensaje...'}
                        disabled={!isConfigured || isProcessing}
                        className="flex-1 bg-white/[0.03] border border-bmind-border rounded-xl px-4 py-2.5
              text-sm text-bmind-text placeholder:text-bmind-text-muted
              focus:outline-none focus:border-bmind-neon/30 focus:bg-white/[0.05]
              transition-all duration-200 disabled:opacity-40"
                    />

                    {/* Botón enviar */}
                    <button
                        type="submit"
                        disabled={!input.trim() || isProcessing || !isConfigured}
                        className="shrink-0 w-10 h-10 rounded-xl bg-bmind-neon/10 border border-bmind-neon/20
              text-bmind-neon flex items-center justify-center
              hover:bg-bmind-neon/20 transition-all duration-200
              disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="22" y1="2" x2="11" y2="13" />
                            <polygon points="22 2 15 22 11 13 2 9 22 2" />
                        </svg>
                    </button>
                </div>
            </form>
        </div>
    )
}
