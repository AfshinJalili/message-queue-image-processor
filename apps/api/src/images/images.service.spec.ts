import { BadRequestException, InternalServerErrorException } from '@nestjs/common'
import sharp from 'sharp'
import { ImagesService } from './images.service'

function makeService() {
  const jobs = {
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findOneBy: jest.fn(),
    find: jest.fn(),
  }
  const kafka = { publishJob: jest.fn().mockResolvedValue({ partition: 2, offset: '7' }) }
  const storage = {
    putOriginal: jest.fn(),
    removeOriginal: jest.fn(),
    presignedUrl: jest.fn().mockResolvedValue('http://signed'),
  }
  const service = new ImagesService(jobs as any, kafka as any, storage as any)
  return { service, jobs, kafka, storage }
}

async function testImage(): Promise<Buffer> {
  return sharp({ create: { width: 8, height: 8, channels: 3, background: 'blue' } })
    .png()
    .toBuffer()
}

const input = { ownerId: 'owner-uuid', scenario: 'normal', moderation: 'approve' } as const

describe('ImagesService.upload', () => {
  it('publishes an event carrying the ownerId', async () => {
    const { service, kafka } = makeService()
    const { jobId } = await service.upload({ ...input, buffer: await testImage() })
    expect(jobId).toMatch(/^[0-9a-f-]{36}$/)
    expect(kafka.publishJob).toHaveBeenCalledWith(
      expect.objectContaining({ jobId, ownerId: 'owner-uuid', contentType: 'image/png' }),
    )
  })

  it('stores original before publishing and records partition/offset', async () => {
    const { service, jobs, storage } = makeService()
    const { jobId } = await service.upload({ ...input, buffer: await testImage() })
    expect(storage.putOriginal).toHaveBeenCalledWith(`${jobId}.png`, expect.any(Buffer), 'image/png')
    expect(jobs.insert).toHaveBeenCalled()
    expect(jobs.update).toHaveBeenCalledWith(jobId, { partition: 2, offset: '7' })
  })

  it('rejects files that are not real images', async () => {
    const { service } = makeService()
    await expect(
      service.upload({ ...input, buffer: Buffer.from('not an image') }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('rejects oversized files', async () => {
    const { service } = makeService()
    await expect(
      service.upload({ ...input, buffer: Buffer.alloc(11 * 1024 * 1024) }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('compensates db row and object when publish fails', async () => {
    const { service, jobs, kafka, storage } = makeService()
    kafka.publishJob.mockRejectedValue(new Error('kafka down'))
    await expect(service.upload({ ...input, buffer: await testImage() })).rejects.toBeInstanceOf(
      InternalServerErrorException,
    )
    expect(jobs.delete).toHaveBeenCalled()
    expect(storage.removeOriginal).toHaveBeenCalled()
  })
})

function storedJob(overrides: Record<string, unknown> = {}) {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    ownerId: 'owner-uuid',
    status: 'completed',
    attempts: 1,
    originalKey: '11111111-1111-4111-8111-111111111111.png',
    processedKey: '11111111-1111-4111-8111-111111111111.webp',
    contentType: 'image/png',
    sizeBytes: 100,
    scenario: 'normal',
    moderation: 'approve',
    partition: 2,
    offset: '7',
    workerId: 'worker-a',
    error: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    processingStartedAt: new Date(),
    finishedAt: new Date(),
    ...overrides,
  }
}

describe('ImagesService.listJobs', () => {
  it('returns owner jobs oldest-first with signed urls', async () => {
    const { service, jobs } = makeService()
    jobs.find.mockResolvedValue([storedJob()])
    const result = await service.listJobs('owner-uuid')
    expect(jobs.find).toHaveBeenCalledWith({
      where: { ownerId: 'owner-uuid' },
      order: { createdAt: 'ASC' },
    })
    expect(result).toHaveLength(1)
    expect(result[0].originalUrl).toBe('http://signed')
    expect(result[0].processedUrl).toBe('http://signed')
  })

  it('omits processed url for jobs without output', async () => {
    const { service, jobs } = makeService()
    jobs.find.mockResolvedValue([storedJob({ status: 'failed', processedKey: null })])
    const [view] = await service.listJobs('owner-uuid')
    expect(view.processedUrl).toBeNull()
  })
})

describe('ImagesService.retry', () => {
  it('requeues a failed job and republishes the event', async () => {
    const { service, jobs, kafka } = makeService()
    const job = storedJob({ status: 'failed', error: 'boom', attempts: 3 })
    jobs.findOneBy.mockResolvedValue(job)
    const result = await service.retry(job.id)
    expect(jobs.update).toHaveBeenCalledWith(job.id, {
      status: 'queued',
      attempts: 0,
      error: null,
      finishedAt: null,
      workerId: null,
    })
    expect(kafka.publishJob).toHaveBeenCalledWith(
      expect.objectContaining({ jobId: job.id, ownerId: job.ownerId, scenario: 'normal' }),
    )
    expect(jobs.update).toHaveBeenCalledWith(job.id, { partition: 2, offset: '7' })
    expect(result).toEqual({ jobId: job.id })
  })

  it('rejects retry for jobs that are not dead-lettered', async () => {
    const { service, jobs } = makeService()
    jobs.findOneBy.mockResolvedValue(storedJob({ status: 'completed' }))
    await expect(service.retry(storedJob().id)).rejects.toBeInstanceOf(BadRequestException)
  })

  it('restores failed state when republish fails', async () => {
    const { service, jobs, kafka } = makeService()
    const job = storedJob({ status: 'failed', error: 'boom', attempts: 3 })
    jobs.findOneBy.mockResolvedValue(job)
    kafka.publishJob.mockRejectedValue(new Error('kafka down'))
    await expect(service.retry(job.id)).rejects.toBeInstanceOf(InternalServerErrorException)
    expect(jobs.update).toHaveBeenCalledWith(job.id, {
      status: 'failed',
      attempts: 3,
      error: 'boom',
      finishedAt: job.finishedAt,
      workerId: job.workerId,
    })
  })
})
