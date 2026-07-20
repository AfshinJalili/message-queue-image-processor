import { BadRequestException, InternalServerErrorException } from '@nestjs/common'
import sharp from 'sharp'
import { ImagesService } from './images.service'

function makeService() {
  const jobs = {
    insert: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    findOneBy: jest.fn(),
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
  it('publishes a kafka event keyed by ownerId', async () => {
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
