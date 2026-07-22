import type { FailureScenario, JobStatus, ModerationChoice } from './domain'

export interface ImageJobView {
  id: string
  ownerId: string
  status: JobStatus
  attempts: number
  partition: number | null
  offset: string | null
  workerId: string | null
  error: string | null
  scenario: FailureScenario
  moderation: ModerationChoice
  createdAt: string
  updatedAt: string
  processingStartedAt: string | null
  finishedAt: string | null
  originalUrl: string
  processedUrl: string | null
}
