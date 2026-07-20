import { ImageJobEvent } from '@mqip/contracts'
import { ConsumerService } from './consumer.service'

function makeService(job: Partial<Record<string, unknown>> | null) {
  const jobs = {
    findOneBy: jest.fn().mockResolvedValue(job),
    update: jest.fn(),
  }
  const pipeline = {
    process: jest.fn().mockResolvedValue(Buffer.from('processed')),
    moderate: jest.fn().mockResolvedValue('approved'),
  }
  const storage = {
    getOriginal: jest.fn().mockResolvedValue(Buffer.from('original')),
    putProcessed: jest.fn(),
  }
  const service = new ConsumerService(jobs as any, pipeline as any, storage as any)
  const dlqSend = jest.fn()
  ;(service as any).producer = { send: dlqSend }
  return { service, jobs, pipeline, storage, dlqSend }
}

const baseEvent: ImageJobEvent = {
  jobId: 'job-1',
  ownerId: 'owner-1',
  originalKey: 'job-1.png',
  contentType: 'image/png',
  scenario: 'normal',
  moderation: 'approve',
}

const baseJob = { id: 'job-1', status: 'queued', attempts: 0, processingStartedAt: null }

describe('ConsumerService.processMessage', () => {
  it('completes a normal job', async () => {
    const { service, jobs, storage } = makeService({ ...baseJob })
    await service.processMessage(baseEvent, 3, '11')
    expect(storage.putProcessed).toHaveBeenCalledWith('job-1.webp', expect.any(Buffer))
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'completed', processedKey: 'job-1.webp' }),
    )
  })

  it('marks rejected when moderation rejects, without exposing processed key', async () => {
    const { service, jobs, pipeline } = makeService({ ...baseJob })
    pipeline.moderate.mockResolvedValue('rejected')
    await service.processMessage({ ...baseEvent, moderation: 'reject' }, 0, '0')
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'rejected', processedKey: null }),
    )
  })

  it('skips already-completed jobs (idempotent duplicate delivery)', async () => {
    const { service, jobs, storage } = makeService({ ...baseJob, status: 'completed' })
    await service.processMessage(baseEvent, 0, '0')
    expect(storage.getOriginal).not.toHaveBeenCalled()
    expect(jobs.update).not.toHaveBeenCalled()
  })

  it('retries then sends to DLQ and marks failed on permanent failure', async () => {
    const { service, jobs, dlqSend } = makeService({ ...baseJob })
    await service.processMessage({ ...baseEvent, scenario: 'always-fail' }, 0, '0')
    const attempts = jobs.update.mock.calls
      .filter(([, patch]) => patch.status === 'processing')
      .map(([, patch]) => patch.attempts)
    expect(attempts).toEqual([1, 2, 3])
    expect(dlqSend).toHaveBeenCalledWith(
      expect.objectContaining({ topic: 'image-processing.dlq' }),
    )
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'failed' }),
    )
  }, 15000)

  it('crash-once: exits after doing the work, before ack, on first attempt only', async () => {
    const { service, storage } = makeService({ ...baseJob })
    const exit = jest.fn()
    service.exitFn = exit as any
    await service.processMessage({ ...baseEvent, scenario: 'crash-once' }, 0, '0')
    expect(storage.putProcessed).toHaveBeenCalled()
    expect(exit).toHaveBeenCalledWith(1)
  })

  it('crash-once redelivery: completes on second attempt', async () => {
    const { service, jobs } = makeService({ ...baseJob, status: 'processing', attempts: 1 })
    const exit = jest.fn()
    service.exitFn = exit as any
    await service.processMessage({ ...baseEvent, scenario: 'crash-once' }, 0, '0')
    expect(exit).not.toHaveBeenCalled()
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'completed' }),
    )
  })
})
