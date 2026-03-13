// =============================================================================
// AIAvatar3D — Identidad visual 3D interactiva de la IA de Bmind
// Estados: idle, listening, processing, speaking, stress
// El avatar reacciona con escala, velocidad y color según el estado
// =============================================================================

import { useRef, useMemo } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Stars } from '@react-three/drei'
import * as THREE from 'three'

// --- Configuración de estados ---
const STATE_CONFIG = {
    idle: { color: '#39ff14', speed: 0.4, scale: 1, emissive: 0.8, label: '● Esperando', particleSpeed: 0.15 },
    listening: { color: '#22d3ee', speed: 0.8, scale: 1.05, emissive: 1.5, label: '🎤 Escuchando...', particleSpeed: 0.3 },
    processing: { color: '#a855f7', speed: 2.5, scale: 0.95, emissive: 2.0, label: '⚙️ Procesando...', particleSpeed: 0.5 },
    speaking: { color: '#39ff14', speed: 0.6, scale: 1, emissive: 1.2, label: '🔊 Hablando...', particleSpeed: 0.2 },
    stress: { color: '#ff4b4b', speed: 3.5, scale: 1, emissive: 2.5, label: '⚠ Estrés detectado', particleSpeed: 0.6 },
}

// --- Partículas orbitales ---
function OrbitalParticles({ count = 200, color, radius = 2.5, speed = 0.15 }) {
    const pointsRef = useRef()
    const positions = useMemo(() => {
        const pos = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) {
            // eslint-disable-next-line react-hooks/purity
            const theta = Math.random() * Math.PI * 2
            // eslint-disable-next-line react-hooks/purity
            const phi = Math.acos(2 * Math.random() - 1)
            // eslint-disable-next-line react-hooks/purity
            const r = radius + (Math.random() - 0.5) * 1.2
            pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
            pos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
            pos[i * 3 + 2] = r * Math.cos(phi)
        }
        return pos
    }, [count, radius])

    useFrame((_, delta) => {
        if (pointsRef.current) {
            pointsRef.current.rotation.y += delta * speed
            pointsRef.current.rotation.x += delta * speed * 0.3
        }
    })

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" array={positions} count={count} itemSize={3} />
            </bufferGeometry>
            <pointsMaterial
                size={0.03} color={color} transparent opacity={0.6}
                sizeAttenuation blending={THREE.AdditiveBlending} depthWrite={false}
            />
        </points>
    )
}

// --- Anillo orbital decorativo ---
function OrbitalRing({ radius = 2, color, speed = 0.3 }) {
    const ringRef = useRef()

    useFrame((_, delta) => {
        if (ringRef.current) {
            ringRef.current.rotation.z += delta * speed
        }
    })

    return (
        <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
            <torusGeometry args={[radius, 0.008, 8, 64]} />
            <meshStandardMaterial
                color={color} transparent opacity={0.3}
                emissive={color} emissiveIntensity={1}
            />
        </mesh>
    )
}

// --- Cerebro principal: Icosaedro wireframe interactivo ---
function BrainCore({ status }) {
    const meshRef = useRef()
    const innerRef = useRef()
    const config = STATE_CONFIG[status] || STATE_CONFIG.idle

    useFrame((state, delta) => {
        if (!meshRef.current) return

        // Rotación según velocidad del estado
        meshRef.current.rotation.y += delta * config.speed
        meshRef.current.rotation.x += delta * config.speed * 0.3

        // Efecto de escala pulsante para speaking/listening
        if (status === 'speaking') {
            const pulse = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.08
            meshRef.current.scale.setScalar(pulse)
        } else if (status === 'listening') {
            const pulse = 1.05 + Math.sin(state.clock.elapsedTime * 2.5) * 0.05
            meshRef.current.scale.setScalar(pulse)
        } else if (status === 'processing') {
            meshRef.current.scale.setScalar(0.95 + Math.sin(state.clock.elapsedTime * 8) * 0.03)
        } else if (status === 'stress') {
            meshRef.current.position.x = Math.sin(state.clock.elapsedTime * 30) * 0.04
            meshRef.current.position.y = Math.cos(state.clock.elapsedTime * 25) * 0.03
            meshRef.current.scale.setScalar(1)
        } else {
            meshRef.current.scale.setScalar(1)
            meshRef.current.position.x = 0
            meshRef.current.position.y = 0
        }

        if (innerRef.current) {
            innerRef.current.rotation.y -= delta * config.speed * 0.5
            innerRef.current.rotation.z += delta * config.speed * 0.2
        }
    })

    return (
        <group>
            {/* Icosaedro principal wireframe */}
            <mesh ref={meshRef}>
                <icosahedronGeometry args={[1.5, 1]} />
                <meshStandardMaterial
                    color={config.color} wireframe transparent opacity={0.85}
                    emissive={config.color} emissiveIntensity={config.emissive}
                />
            </mesh>

            {/* Icosaedro interno */}
            <mesh ref={innerRef}>
                <icosahedronGeometry args={[0.8, 0]} />
                <meshStandardMaterial
                    color={config.color} wireframe transparent opacity={0.3}
                    emissive={config.color} emissiveIntensity={config.emissive * 0.5}
                />
            </mesh>

            {/* Esfera central con glow */}
            <mesh>
                <sphereGeometry args={[0.25, 16, 16]} />
                <meshStandardMaterial
                    color={config.color} transparent opacity={0.5}
                    emissive={config.color} emissiveIntensity={config.emissive * 2}
                />
            </mesh>

            {/* Anillos orbitales */}
            <OrbitalRing radius={2.0} color={config.color} speed={config.speed * 0.5} />
            <OrbitalRing radius={2.3} color={config.color} speed={-config.speed * 0.3} />

            {/* Partículas */}
            <OrbitalParticles color={config.color} speed={config.particleSpeed} />
        </group>
    )
}

// --- Componente exportable ---
export default function AIAvatar3D({ status = 'idle' }) {
    const config = STATE_CONFIG[status] || STATE_CONFIG.idle

    return (
        <div className="relative w-full h-full min-h-[200px]">
            <Canvas
                camera={{ position: [0, 0, 5.5], fov: 50 }}
                style={{ background: 'transparent' }}
                dpr={[1, 2]}
            >
                <ambientLight intensity={0.15} />
                <pointLight position={[5, 5, 5]} intensity={0.6} color={config.color} />
                <pointLight position={[-5, -5, 3]} intensity={0.3} color="#a855f7" />

                <Stars radius={50} depth={50} count={800} factor={3} saturation={0} fade
                    speed={status === 'stress' ? 3 : status === 'processing' ? 2 : 0.5} />

                <Float
                    speed={status === 'stress' || status === 'processing' ? 0 : 2}
                    floatIntensity={status === 'idle' ? 0.5 : 0.2}
                    rotationIntensity={0.1}
                >
                    <BrainCore status={status} />
                </Float>
            </Canvas>

            {/* Etiqueta de estado */}
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2">
                <div className={`
          px-4 py-1.5 rounded-full text-[10px] font-semibold uppercase tracking-widest
          backdrop-blur-xl border transition-all duration-500
          ${status === 'stress'
                        ? 'text-bmind-red border-bmind-red/30 bg-bmind-red/10 animate-pulse'
                        : status === 'listening'
                            ? 'text-bmind-cyan border-cyan/30 bg-cyan/10 animate-pulse'
                            : status === 'processing'
                                ? 'text-bmind-purple border-bmind-purple/30 bg-bmind-purple/10'
                                : status === 'speaking'
                                    ? 'text-bmind-neon border-bmind-neon/30 bg-bmind-neon/10'
                                    : 'text-bmind-neon border-bmind-neon/20 bg-bmind-neon/5'
                    }
        `}>
                    {config.label}
                </div>
            </div>
        </div>
    )
}
