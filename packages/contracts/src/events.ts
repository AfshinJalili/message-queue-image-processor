import type { FailureScenario, ModerationChoice } from './domain'

export type { FailureScenario, ModerationChoice } from './domain'

export interface ImageJobEvent {
  jobId: string
  ownerId: string
  originalKey: string
  contentType: string
  scenario: FailureScenario
  moderation: ModerationChoice
}

export interface ImageJobDlqEvent extends ImageJobEvent {
  error: string
  attempts: number
  failedAt: string
}
