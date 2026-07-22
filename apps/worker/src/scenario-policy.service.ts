import { Injectable } from '@nestjs/common'
import { FailureScenario } from '@mqip/contracts'

interface ScenarioPolicy {
  beforeWork(): void
  shouldCrashAfterWork(attempt: number): boolean
}

const noOp = () => undefined
const neverCrash = () => false

@Injectable()
export class ScenarioPolicyService {
  private readonly policies: Record<FailureScenario, ScenarioPolicy> = {
    normal: {
      beforeWork: noOp,
      shouldCrashAfterWork: neverCrash,
    },
    'crash-once': {
      beforeWork: noOp,
      shouldCrashAfterWork: (attempt) => attempt === 1,
    },
    'always-fail': {
      beforeWork: () => {
        throw new Error('simulated permanent failure (always-fail scenario)')
      },
      shouldCrashAfterWork: neverCrash,
    },
  }

  beforeWork(scenario: FailureScenario): void {
    this.policies[scenario].beforeWork()
  }

  shouldCrashAfterWork(scenario: FailureScenario, attempt: number): boolean {
    return this.policies[scenario].shouldCrashAfterWork(attempt)
  }
}
