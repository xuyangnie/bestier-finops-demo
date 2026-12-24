import { createFileRoute } from '@tanstack/react-router'
import { AiCopilotFeature } from '@/features/ai-copilot'

export const Route = createFileRoute('/_authenticated/ai-copilot/')({
  component: AiCopilotFeature,
})
