import { motion } from 'framer-motion'
import {
  ShoppingCartIcon,
  VideoIcon,
  BellIcon,
  BarChart3Icon,
  MailIcon,
  ServerIcon,
} from 'lucide-react'

const cases = [
  {
    icon: ShoppingCartIcon,
    title: 'Order processing',
    desc: 'Checkout returns instantly by dropping an order event on a queue. Payment, inventory, and shipping process asynchronously without making the customer wait.',
  },
  {
    icon: VideoIcon,
    title: 'Media & image pipelines',
    desc: 'Uploads are queued, then a pool of workers transcodes video or resizes images. Traffic spikes just grow the queue instead of crashing the app.',
  },
  {
    icon: MailIcon,
    title: 'Email & notifications',
    desc: 'Sending millions of emails through a third-party API is slow and rate-limited. A queue smooths the burst and retries failures automatically.',
  },
  {
    icon: BarChart3Icon,
    title: 'Event streaming & analytics',
    desc: 'Every click and event is published once and fanned out to real-time dashboards, data warehouses, and ML pipelines — each at its own pace.',
  },
  {
    icon: ServerIcon,
    title: 'Microservice decoupling',
    desc: 'Services talk through queues instead of direct calls. If one service is down, messages wait safely instead of cascading failures across the system.',
  },
  {
    icon: BellIcon,
    title: 'Traffic buffering',
    desc: 'During flash sales or viral spikes, the queue absorbs the load. Consumers work through the backlog steadily instead of the database melting down.',
  },
]

export function UseCases() {
  return (
    <section id="use-cases" className="border-y border-border/70 bg-surface/40 py-20 lg:py-28">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-400">
            Where queues shine
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Real-world use cases
          </h2>
          <p className="mt-4 text-lg text-slate-400">
            Anywhere work can happen later, in the background, or in parallel, a queue makes the
            system faster to respond and harder to break.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cases.map((c, i) => (
            <motion.div
              key={c.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (i % 3) * 0.06 }}
              className="rounded-2xl border border-border bg-bg p-6 transition-colors hover:border-slate-600"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/[.12] text-indigo-400 ring-1 ring-indigo-500/25">
                <c.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-semibold text-white">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{c.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
