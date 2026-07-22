import {
  Injectable,
  Logger,
  MessageEvent,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Job } from '@mqip/contracts'
import { Observable, Subject } from 'rxjs'
import { MoreThan, Repository } from 'typeorm'
import { ImagesService } from './images.service'

const POLL_INTERVAL_MS = 300

@Injectable()
export class JobEventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(JobEventsService.name)
  private readonly subject = new Subject<MessageEvent>()
  private cursor = new Date()
  private timer: NodeJS.Timeout | null = null
  private polling = false

  constructor(
    @InjectRepository(Job) private readonly jobs: Repository<Job>,
    private readonly images: ImagesService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      if (this.polling) return
      this.polling = true
      this.poll()
        .catch((err) => this.logger.error('job event poll failed', err as Error))
        .finally(() => {
          this.polling = false
        })
    }, POLL_INTERVAL_MS)
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer)
    this.subject.complete()
  }

  stream(): Observable<MessageEvent> {
    return this.subject.asObservable()
  }

  async poll(): Promise<void> {
    const changed = await this.jobs.find({
      where: { updatedAt: MoreThan(this.cursor) },
      order: { updatedAt: 'ASC' },
    })
    if (!changed.length) return
    this.cursor = new Date(changed[changed.length - 1].updatedAt.getTime() + 1)
    for (const job of changed) {
      this.subject.next({ data: await this.images.toView(job) })
    }
  }
}
