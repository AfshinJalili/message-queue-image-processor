import { ImageJobEvent } from '@mqip/contracts'
import { JobProcessorService } from './job-processor.service'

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
  const scenarios = {
    beforeWork: jest.fn((scenario: string) => {
      if (scenario === 'always-fail') throw new Error('simulated permanent failure')
    }),
    shouldCrashAfterWork: jest.fn(
      (scenario: string, attempt: number) => scenario === 'crash-once' && attempt === 1,
    ),
  }
  const retries = { waitAfter: jest.fn() }
  const dlq = { publish: jest.fn() }
  const processTerminator = { terminate: jest.fn() }
  const service = new JobProcessorService(
    jobs as any,
    pipeline as any,
    storage as any,
    scenarios as any,
    retries as any,
    dlq as any,
    processTerminator as any,
  )
  return { service, jobs, pipeline, storage, scenarios, retries, dlq, processTerminator }
}

const baseEvent: ImageJobEvent = {
  jobId: 'job-1',
  ownerId: 'owner-1',
  originalKey: 'job-1.png',
  contentType: 'image/png',
  scenario: 'normal',
  moderation: 'approve',
}

const context = {
  topic: 'image-jobs',
  partition: 3,
  offset: '11',
  workerId: 'worker-1',
}

const baseJob = { id: 'job-1', status: 'queued', attempts: 0, processingStartedAt: null }

describe('JobProcessorService.process', () => {
  it('completes a normal job', async () => {
    const { service, jobs, storage } = makeService({ ...baseJob })
    const result = await service.process(baseEvent, context)
    expect(storage.putProcessed).toHaveBeenCalledWith('job-1.webp', expect.any(Buffer))
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'completed', processedKey: 'job-1.webp' }),
    )
    expect(result).toEqual({ attempt: 1, outcome: 'completed' })
  })

  it('marks rejected after moderation without writing or exposing processed output', async () => {
    const { service, jobs, pipeline, storage } = makeService({ ...baseJob })
    pipeline.moderate.mockResolvedValue('rejected')
    await service.process({ ...baseEvent, moderation: 'reject' }, context)
    expect(storage.putProcessed).not.toHaveBeenCalled()
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'rejected', processedKey: null }),
    )
  })

  it('skips terminal jobs on duplicate delivery', async () => {
    const { service, jobs, storage } = makeService({ ...baseJob, status: 'completed' })
    const result = await service.process(baseEvent, context)
    expect(storage.getOriginal).not.toHaveBeenCalled()
    expect(jobs.update).not.toHaveBeenCalled()
    expect(result.outcome).toBe('duplicate')
  })

  it('retries then sends to the DLQ and marks a permanent failure', async () => {
    const { service, jobs, retries, dlq } = makeService({ ...baseJob })
    const event = { ...baseEvent, scenario: 'always-fail' } as const
    await service.process(event, context)
    const attempts = jobs.update.mock.calls
      .filter(([, patch]) => patch.status === 'processing')
      .map(([, patch]) => patch.attempts)
    expect(attempts).toEqual([1, 2, 3])
    expect(retries.waitAfter).toHaveBeenCalledTimes(2)
    expect(dlq.publish).toHaveBeenCalledWith(event, expect.any(String), 3, context)
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'failed' }),
    )
  })

  it('crashes only after processing, moderation, and the deterministic output write', async () => {
    const { service, jobs, pipeline, storage, processTerminator } = makeService({ ...baseJob })
    await service.process({ ...baseEvent, scenario: 'crash-once' }, context)

    expect(pipeline.process).toHaveBeenCalled()
    expect(pipeline.moderate).toHaveBeenCalled()
    expect(storage.putProcessed).toHaveBeenCalledWith('job-1.webp', expect.any(Buffer))
    expect(processTerminator.terminate).toHaveBeenCalledWith(1)
    expect(pipeline.moderate.mock.invocationCallOrder[0]).toBeLessThan(
      processTerminator.terminate.mock.invocationCallOrder[0],
    )
    expect(storage.putProcessed.mock.invocationCallOrder[0]).toBeLessThan(
      processTerminator.terminate.mock.invocationCallOrder[0],
    )
    expect(jobs.update).not.toHaveBeenCalledWith(
      'job-1',
      expect.objectContaining({ status: 'completed' }),
    )
  })

  it('completes a crash-once job on redelivery using the same output key', async () => {
    const { service, jobs, storage, processTerminator } = makeService({
      ...baseJob,
      status: 'processing',
      attempts: 1,
    })
    await service.process({ ...baseEvent, scenario: 'crash-once' }, context)
    expect(processTerminator.terminate).not.toHaveBeenCalled()
    expect(storage.putProcessed).toHaveBeenCalledWith('job-1.webp', expect.any(Buffer))
    expect(jobs.update).toHaveBeenLastCalledWith(
      'job-1',
      expect.objectContaining({ status: 'completed' }),
    )
  })
})
