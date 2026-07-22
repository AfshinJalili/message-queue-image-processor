export const FAILURE_SCENARIOS = ['normal', 'crash-once', 'always-fail'] as const
export type FailureScenario = (typeof FAILURE_SCENARIOS)[number]

export const FAILURE_SCENARIO_GUIDE: Record<
  FailureScenario,
  { label: string; description: string }
> = {
  normal: {
    label: 'Normal',
    description: 'Process once, persist the result, then commit the Kafka offset.',
  },
  'crash-once': {
    label: 'Crash once',
    description: 'Finish the work, crash before the offset commit, then handle the redelivery.',
  },
  'always-fail': {
    label: 'Always fail',
    description: 'Retry three times with backoff, publish to the DLQ, then commit the offset.',
  },
}

export const MODERATION_CHOICES = ['approve', 'reject'] as const
export type ModerationChoice = (typeof MODERATION_CHOICES)[number]

export const JOB_STATUSES = ['queued', 'processing', 'completed', 'failed', 'rejected'] as const
export type JobStatus = (typeof JOB_STATUSES)[number]

export const TERMINAL_JOB_STATUSES = ['completed', 'failed', 'rejected'] as const satisfies readonly JobStatus[]

export function isFailureScenario(value: string): value is FailureScenario {
  return FAILURE_SCENARIOS.some((scenario) => scenario === value)
}

export function isModerationChoice(value: string): value is ModerationChoice {
  return MODERATION_CHOICES.some((choice) => choice === value)
}

export function isTerminalJobStatus(status: JobStatus): boolean {
  return TERMINAL_JOB_STATUSES.some((terminalStatus) => terminalStatus === status)
}
