import { motion } from 'framer-motion'
import { SendIcon, InboxIcon, DownloadIcon, ShieldCheckIcon } from 'lucide-react'

const concepts = [
  {
    icon: SendIcon,
    term: 'Producer',
    def: 'A service that creates a message and hands it to the queue. It never waits for the work to finish — it just publishes and moves on.',
    color: 'text-indigo-400 bg-indigo-500/[.12] ring-indigo-500/25',
  },
  {
    icon: InboxIcon,
    term: 'Queue / Broker',
    def: 'A durable buffer that stores messages in order until a consumer is ready. This is what decouples the two sides of your system.',
    color: 'text-cyan-400 bg-cyan-500/[.12] ring-cyan-500/25',
  },
  {
    icon: DownloadIcon,
    term: 'Consumer',
    def: 'A worker that pulls messages and does the actual processing at its own pace. Add more consumers to process faster.',
    color: 'text-emerald-400 bg-emerald-500/[.12] ring-emerald-500/25',
  },
  {
    icon: ShieldCheckIcon,
    term: 'Acknowledgement',
    def: 'After a consumer succeeds it sends an ack, and the message is removed. Fail without an ack, and the message is retried.',
    color: 'text-amber-400 bg-amber-500/[.12] ring-amber-500/25',
  },
]

export function Concepts() {
  return (
    <section id="concepts" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">
          The building blocks
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Four parts, one simple idea
        </h2>
        <p className="mt-4 text-lg text-slate-400">
          Instead of calling a service directly and waiting, a producer drops a message into a
          queue. Consumers process it whenever they can. That gap in the middle is where all the
          resilience comes from.
        </p>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {concepts.map((c, i) => (
          <motion.div
            key={c.term}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: i * 0.06 }}
            className="rounded-2xl border border-border bg-surface p-6 transition-colors hover:border-slate-600"
          >
            <span className={`flex h-11 w-11 items-center justify-center rounded-xl ring-1 ${c.color}`}>
              <c.icon className="h-5 w-5" />
            </span>
            <div className="mt-4 flex items-center gap-2">
              <span className="font-mono text-xs text-slate-500">0{i + 1}</span>
              <h3 className="text-base font-semibold text-white">{c.term}</h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{c.def}</p>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
