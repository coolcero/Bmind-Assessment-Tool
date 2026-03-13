// =============================================================================
// useSpeech — Hook para la Web Speech API
// Integra reconocimiento de voz (STT) y síntesis de voz (TTS)
// Estados: isListening, isSpeaking, transcript
// =============================================================================

import { useState, useCallback, useRef, useEffect } from 'react'

export default function useSpeech() {
    const [isListening, setIsListening] = useState(false)
    const [isSpeaking, setIsSpeaking] = useState(false)
    const [transcript, setTranscript] = useState('')
    const [isSupported, setIsSupported] = useState(false)

    const recognitionRef = useRef(null)
    const synthRef = useRef(null)

    // --- Inicializar APIs ---
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition()
            recognition.continuous = false
            recognition.interimResults = true
            recognition.lang = 'es-ES' // Español por defecto

            recognition.onresult = (event) => {
                let finalTranscript = ''
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    finalTranscript += event.results[i][0].transcript
                }
                setTranscript(finalTranscript)
            }

            recognition.onerror = (event) => {
                console.warn('[Bmind Speech] Error de reconocimiento:', event.error)
                setIsListening(false)
            }

            recognition.onend = () => {
                setIsListening(false)
            }

            recognitionRef.current = recognition
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setIsSupported(true)
        } else {
            console.warn('[Bmind Speech] SpeechRecognition no soportado en este navegador')
            // eslint-disable-next-line react-hooks/set-state-in-effect
            setIsSupported(false)
        }

        synthRef.current = window.speechSynthesis || null
    }, [])

    // --- Iniciar reconocimiento de voz ---
    const startListening = useCallback(() => {
        if (!recognitionRef.current) {
            // Fallback: simular escucha
            setIsListening(true)
            setTranscript('')
            setTimeout(() => {
                setTranscript('Necesitamos mejorar el rendimiento de nuestros servidores en época de matrículas')
                setIsListening(false)
            }, 3000)
            return
        }

        try {
            setTranscript('')
            setIsListening(true)
            recognitionRef.current.start()
        } catch (err) {
            console.warn('[Bmind Speech] Error al iniciar:', err)
            setIsListening(false)
        }
    }, [])

    // --- Detener reconocimiento ---
    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.stop()
        }
        setIsListening(false)
    }, [])

    // --- Sintetizar voz (TTS) ---
    const speak = useCallback((text) => {
        if (!synthRef.current) {
            // Fallback: simular habla
            setIsSpeaking(true)
            const duration = Math.min(text.length * 50, 8000)
            setTimeout(() => setIsSpeaking(false), duration)
            return
        }

        // Cancelar cualquier habla anterior
        synthRef.current.cancel()

        const utterance = new SpeechSynthesisUtterance(text)
        utterance.lang = 'es-ES'
        utterance.rate = 1.0
        utterance.pitch = 1.0

        // Intentar usar una voz en español
        const voices = synthRef.current.getVoices()
        const spanishVoice = voices.find(v => v.lang.startsWith('es'))
        if (spanishVoice) utterance.voice = spanishVoice

        utterance.onstart = () => setIsSpeaking(true)
        utterance.onend = () => setIsSpeaking(false)
        utterance.onerror = () => setIsSpeaking(false)

        synthRef.current.speak(utterance)
    }, [])

    // --- Detener síntesis ---
    const stopSpeaking = useCallback(() => {
        if (synthRef.current) {
            synthRef.current.cancel()
        }
        setIsSpeaking(false)
    }, [])

    return {
        isListening,
        isSpeaking,
        transcript,
        isSupported,
        startListening,
        stopListening,
        speak,
        stopSpeaking,
    }
}
