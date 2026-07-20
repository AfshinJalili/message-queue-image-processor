import sharp from 'sharp'
import { PipelineService } from './pipeline.service'

describe('PipelineService', () => {
  const pipeline = new PipelineService()

  it('resizes large images within 1280x1280 and outputs webp', async () => {
    const original = await sharp({
      create: { width: 3000, height: 1500, channels: 3, background: 'red' },
    })
      .jpeg()
      .toBuffer()
    const processed = await pipeline.process(original)
    const meta = await sharp(processed).metadata()
    expect(meta.format).toBe('webp')
    expect(meta.width).toBe(1280)
    expect(meta.height).toBe(640)
  })

  it('never upscales small images', async () => {
    const original = await sharp({
      create: { width: 100, height: 50, channels: 3, background: 'red' },
    })
      .png()
      .toBuffer()
    const meta = await sharp(await pipeline.process(original)).metadata()
    expect(meta.width).toBe(100)
    expect(meta.height).toBe(50)
  })

  it('applies grayscale', async () => {
    const original = await sharp({
      create: { width: 10, height: 10, channels: 3, background: { r: 255, g: 0, b: 0 } },
    })
      .png()
      .toBuffer()
    const { data } = await sharp(await pipeline.process(original))
      .raw()
      .toBuffer({ resolveWithObject: true })
    expect(data[0]).toBe(data[1])
    expect(data[1]).toBe(data[2])
  })

  it('moderates according to the requested choice', async () => {
    expect(await pipeline.moderate('approve')).toBe('approved')
    expect(await pipeline.moderate('reject')).toBe('rejected')
  })
})
