import { Injectable } from '@nestjs/common'
import sharp from 'sharp'
import { ModerationChoice } from '@mqip/contracts'

const MODERATION_DELAY_MS = 500

@Injectable()
export class PipelineService {
  async process(original: Buffer): Promise<Buffer> {
    return sharp(original)
      .rotate()
      .resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
      .grayscale()
      .webp()
      .toBuffer()
  }

  async moderate(choice: ModerationChoice): Promise<'approved' | 'rejected'> {
    await new Promise((r) => setTimeout(r, MODERATION_DELAY_MS))
    return choice === 'approve' ? 'approved' : 'rejected'
  }
}
