// =============================================================================
// AIWorkspace — EPIC 19: Artifact Canvas
// Routes AI output to ArtifactRenderer (React code) or legacy CanvasRenderer
// =============================================================================

import useAssessmentStore from '../../store/useAssessmentStore'
import ArtifactRenderer from '../../components/ai/ArtifactRenderer'
import CanvasRenderer from '../../components/CanvasRenderer'
import SafeSolutionRenderer from '../../components/SafeSolutionRenderer'

export default function AIWorkspace() {
    const solutionPage = useAssessmentStore(s => s.solutionPage)
    const artifactVersion = useAssessmentStore(s => s.artifactVersion)
    const sendMessage = useAssessmentStore(s => s.sendMessage)

    if (!solutionPage) return null

    // EPIC 19: AI returned React code → use ArtifactRenderer
    if (solutionPage.code) {
        const handleRetry = () => {
            sendMessage('Por favor regenera el artefacto visual con la misma solución.')
        }
        return (
            <div className="h-full p-4 overflow-y-auto bg-bmind-bg-deep/10">
                <ArtifactRenderer code={solutionPage.code} onRetry={handleRetry} version={artifactVersion} />
            </div>
        )
    }

    // EPIC 15/16/17/18: Structured canvas JSON → CanvasRenderer
    const hasNewCanvas = solutionPage.sections &&
        Array.isArray(solutionPage.sections) &&
        solutionPage.sections.length > 0 &&
        !solutionPage.sections.some(s => s.component)

    return (
        <div className="h-full p-6 overflow-y-auto bg-bmind-bg-deep/10">
            {hasNewCanvas ? (
                <CanvasRenderer
                    canvas={solutionPage.sections}
                    title={solutionPage.title}
                />
            ) : (
                <SafeSolutionRenderer page={solutionPage} />
            )}
        </div>
    )
}
