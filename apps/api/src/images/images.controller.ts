import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  MessageEvent,
  ParseUUIDPipe,
  Post,
  Query,
  Sse,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common'
import { FileInterceptor } from '@nestjs/platform-express'
import { Observable } from 'rxjs'
import {
  isFailureScenario,
  isModerationChoice,
  MAX_UPLOAD_BYTES,
} from '@mqip/contracts'
import { ImagesService } from './images.service'
import { JobEventsService } from './job-events.service'

function validOwnerId(ownerId: string | undefined): string {
  if (!ownerId || !/^[0-9a-f-]{36}$/i.test(ownerId)) {
    throw new BadRequestException('ownerId must be a UUID')
  }
  return ownerId
}

@Controller('images')
export class ImagesController {
  constructor(
    private readonly images: ImagesService,
    private readonly jobEvents: JobEventsService,
  ) {}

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
    if (!isFailureScenario(scenario)) {
      throw new BadRequestException('invalid scenario')
    }
    if (!isModerationChoice(moderation)) {
      throw new BadRequestException('invalid moderation')
    }
    return this.images.upload({
      buffer: file.buffer,
      ownerId: validOwnerId(ownerId),
      scenario,
      moderation,
    })
  }

  @Get()
  listJobs(@Query('ownerId') ownerId: string | undefined) {
    return this.images.listJobs(validOwnerId(ownerId))
  }

  @Sse('events')
  events(): Observable<MessageEvent> {
    return this.jobEvents.stream()
  }

  @Get(':id')
  getJob(@Param('id', ParseUUIDPipe) id: string) {
    return this.images.getJob(id)
  }

  @Post(':id/retry')
  @HttpCode(202)
  retry(@Param('id', ParseUUIDPipe) id: string) {
    return this.images.retry(id)
  }
}
