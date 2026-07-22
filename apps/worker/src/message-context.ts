export interface MessageContext {
  topic: string
  partition: number
  offset: string
  workerId: string
}
