import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { MAX_UPLOAD_BYTES } from '@mqip/contracts'
import { ImagesService } from './images.service'

const SCENARIOS = ['normal', 'crash-once', 'always-fail'] as const
const MODERATIONS = ['approve', 'reject'] as const

@Controller('images')
export class ImagesController {
  constructor(private readonly images: ImagesService) {}

  @Post()
  @HttpCode(202)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_UPLOAD_BYTES } }))
  async upload(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body('ownerId') ownerId: string | undefined,
    @Body('scenario') scenario: string = 'normal',
    @Body('moderation') moderation: string = 'approve',
  ) {
    if (!file) throw new BadRequestException('file is required')
    if (!ownerId || !/^[0-9a-f-]{36}$/i.test(ownerId)) {
      throw new BadRequestException('ownerId must be a UUID')
    }
    if (!SCENARIOS.includes(scenario as (typeof SCENARIOS)[number])) {
      throw new BadRequestException('invalid scenario')
    }
    if (!MODERATIONS.includes(moderation as (typeof MODERATIONS)[number])) {
      throw new BadRequestException('invalid moderation')
    }
    return this.images.upload({
      buffer: file.buffer,
      ownerId,
      scenario: scenario as (typeof SCENARIOS)[number],
      moderation: moderation as (typeof MODERATIONS)[number],
    })
  }

  @Get(':id')
  getJob(@Param('id', ParseUUIDPipe) id: string) {
    return this.images.getJob(id)
  }
}
