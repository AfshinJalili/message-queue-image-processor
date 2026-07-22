import { Injectable } from '@nestjs/common'

@Injectable()
export class ProcessTerminator {
  terminate(code: number): never {
    process.exit(code)
  }
}
