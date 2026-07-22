import { Injectable } from '@nestjs/common'
import { RETRY_BACKOFF_MS } from '@mqip/contracts'

@Injectable()
export class RetryDelayService {
  waitAfter(attempt: number): Promise<void> {
    const delay = RETRY_BACKOFF_MS[attempt - 1] ?? RETRY_BACKOFF_MS.at(-1)!
    return new Promise((resolve) => setTimeout(resolve, delay))
  }
}
