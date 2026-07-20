export type FailureScenario = 'normal' | 'crash-once' | 'always-fail'
export type ModerationChoice = 'approve' | 'reject'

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
