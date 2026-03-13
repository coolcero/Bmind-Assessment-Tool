// =============================================================================
// Workspace — AI Agent Layout
// Single view: Chat IA (100%) -> Split View con AIWorkspace (35% / 65%)
// =============================================================================

import { useEffect, useCallback } from 'react'
import useAssessmentStore from '../store/useAssessmentStore'
import useSpeech from '../hooks/useSpeech'
import AIAvatar3D from '../components/AIAvatar3D'
import ChatPanel from '../components/ChatPanel'
import AIWorkspace from './tabs/AIWorkspace'

export default function Workspace() {
    const {
        messages, isProcessing, isConfigured, error,
        assessmentData, sendMessage, solutionPage,
        inferredMonthlyCost
    } = useAssessmentStore()

    const {
        isListening, isSpeaking, transcript,
        startListening, stopListening, speak, stopSpeaking,
    } = useSpeech()

    const getAvatarStatus = () => {
        if (isSpeaking) return 'speaking'
        if (isProcessing) return 'processing'
        if (isListening) return 'listening'
        return 'idle'
    }

    const handleSendMessage = useCallback(async (text) => {
        const response = await sendMessage(text)
        if (response) {
            const spoken = response.replace(/\*\*/g, '').replace(/^- /gm, '').replace(/#+ /g, '').substring(0, 300)
            speak(spoken)
        }
    }, [sendMessage, speak])

    const handleVoiceInput = useCallback(() => {
        if (isListening) { stopListening() }
        else { if (isSpeaking) stopSpeaking(); startListening() }
    }, [isListening, isSpeaking, stopListening, stopSpeaking, startListening])

    useEffect(() => {
        if (!isListening && transcript) handleSendMessage(transcript)
    }, [isListening, transcript]) // eslint-disable-line

    // Calculate layout state
    const isSplitView = !!solutionPage;
    const chatWidthClass = isSplitView ? 'w-[35%]' : 'w-full max-w-4xl mx-auto';

    return (
        <div className="h-[calc(100vh-73px)] flex gap-0 animate-fade-in relative overflow-hidden bg-bmind-bg-deep">
            {/* ============================================================ */}
            {/* PANEL IA (CHAT) — 100% o 35%                                  */}
            {/* ============================================================ */}
            <div 
                className={`flex flex-col border-r border-bmind-border/20 transition-all duration-300 ease-in-out shrink-0 ${chatWidthClass} ${!isSplitView && 'border-r-0 shadow-2xl rounded-2xl my-4'}`}
                style={{ transitionProperty: 'width, margin, max-width, border-radius' }}
            >
                {/* Avatar Header */}
                <div className={`relative bg-bmind-bg-deep/50 border-b border-bmind-border/20 transition-all duration-300 ${isSplitView ? 'h-[25%]' : 'h-[200px] rounded-t-2xl'}`}>
                    <AIAvatar3D status={getAvatarStatus()} />

                    {isListening && (
                        <div className="absolute top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full
                            bg-bmind-cyan/10 border border-cyan/30 text-bmind-cyan text-[10px] font-bold uppercase
                            tracking-wider animate-pulse backdrop-blur-xl z-10">
                            🎤 Escuchando…
                        </div>
                    )}

                    {isSpeaking && (
                        <button onClick={stopSpeaking}
                            className="absolute top-3 right-3 px-3 py-1 rounded-lg bg-bmind-red/10 border border-bmind-red/20
                            text-bmind-red text-[10px] font-bold cursor-pointer hover:bg-bmind-red/20 transition-all z-10">
                            🔇 Silenciar
                        </button>
                    )}

                    {assessmentData && isSplitView && (
                        <div className="absolute bottom-3 left-3 right-3 flex gap-1.5 z-10 flex-wrap">
                            {assessmentData.industria && (
                                <span className="px-2 py-0.5 rounded-md bg-bmind-purple/10 border border-bmind-purple/15 text-bmind-purple text-[9px] font-semibold uppercase backdrop-blur-md">
                                    🏢 {assessmentData.industria}
                                </span>
                            )}
                            {assessmentData.proveedorActual && (
                                <span className="px-2 py-0.5 rounded-md bg-bmind-cyan/10 border border-cyan/15 text-bmind-cyan text-[9px] font-semibold uppercase backdrop-blur-md">
                                    ☁️ {assessmentData.proveedorActual}
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {/* Voice Controls */}
                <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-bmind-bg-card/30 border-b border-bmind-border/20">
                    <button onClick={handleVoiceInput} disabled={!isConfigured}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer border transition-all
                            ${isListening ? 'bg-bmind-cyan/15 border-cyan/30 text-bmind-cyan' : 'bg-white/[0.03] border-bmind-border hover:border-bmind-cyan/30 text-bmind-text-dim hover:text-bmind-cyan'}
                            ${!isConfigured ? 'opacity-40 cursor-not-allowed' : ''}`}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
                            <path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
                        </svg>
                        {isListening ? 'Detener' : 'Hablar'}
                    </button>
                    
                    {/* Status Badge */}
                    <div className="flex gap-2">
                         {assessmentData?.componentes?.length > 0 && (
                            <span className="px-2 py-0.5 rounded-md bg-bmind-neon/5 border border-bmind-neon/10 text-bmind-neon text-[9px] font-bold">
                                📡 {assessmentData.componentes.length} nodos
                            </span>
                        )}
                    </div>
                </div>

                {/* Chat Panel Content */}
                <div className={`flex-1 min-h-0 p-4 ${!isSplitView && 'bg-bmind-bg-card/10'}`}>
                    <ChatPanel
                        messages={messages} isProcessing={isProcessing}
                        isConfigured={isConfigured} error={error}
                        isListening={isListening}
                        onSendMessage={handleSendMessage}
                        onVoiceInput={handleVoiceInput}
                    />
                </div>
            </div>

            {/* ============================================================ */}
            {/* PANEL WORKSPACE (65%) — Visible Solo Cuando Hay Solución    */}
            {/* ============================================================ */}
            <div 
                className={`flex-1 flex flex-col bg-bmind-bg-deep/30 transition-all duration-300 ease-in-out transform ${isSplitView ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-10 w-0 flex-none overflow-hidden'}`}
            >
                {/* Header of Workspace */}
                <div className="shrink-0 flex items-center justify-between border-b border-bmind-border/20 bg-bmind-bg-card/20 px-6 py-3">
                    <div className="flex items-center gap-2">
                        <span className="text-bmind-purple text-lg">✦</span>
                        <h2 className="text-sm font-semibold text-bmind-text">IA Solution Workspace</h2>
                    </div>
                    <div className="flex items-center gap-2">
                        {inferredMonthlyCost > 0 && (
                            <div className="text-[10px] font-bold text-bmind-neon px-2 py-1 rounded-md bg-bmind-neon/10 border border-bmind-neon/20">
                                Total Est: ${inferredMonthlyCost.toLocaleString()}/mo
                            </div>
                        )}
                        <div className="text-[10px] text-bmind-text-dim px-2 py-1 rounded-md bg-white/[0.02] border border-bmind-border">
                            Generado dinámicamente
                        </div>
                    </div>
                </div>

                {/* Dynamic Content */}
                <div className="flex-1 min-h-0 overflow-hidden relative">
                    {solutionPage && <AIWorkspace />}
                </div>
            </div>
        </div>
    )
}
