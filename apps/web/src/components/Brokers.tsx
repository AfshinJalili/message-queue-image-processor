import { motion } from 'framer-motion'

const brokers = [
  {
    name: 'Apache Kafka',
    tag: 'Distributed log',
    desc: 'High-throughput event streaming. Messages persist in ordered, replayable partitions — ideal for analytics and event sourcing. This demo runs on it.',
    best: 'Millions of events/sec, replay',
  },
  {
    name: 'RabbitMQ',
    tag: 'Message broker',
    desc: 'Flexible routing with exchanges and queues. Rich patterns, acknowledgements, and priorities for classic task and RPC workloads.',
    best: 'Complex routing, work queues',
  },
  {
    name: 'Amazon SQS',
    tag: 'Managed cloud',
    desc: 'Fully managed, serverless queue that scales automatically. Zero ops, pay-per-use, with standard and FIFO delivery.',
    best: 'Simple, hands-off, AWS-native',
  },
  {
    name: 'Redis Streams',
    tag: 'In-memory',
    desc: 'Lightweight streaming built on Redis. Extremely low latency with consumer groups — great when you already run Redis.',
    best: 'Low latency, lightweight',
  },
]

export function Brokers() {
  return (
    <section id="brokers" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-cyan-400">
          Popular brokers
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          The tools that run in production
        </h2>
        <p className="mt-4 text-lg text-slate-400">
          The concepts you just played with map directly onto these real systems. Pick based on
          throughput, routing needs, and how much infrastructure you want to manage.
        </p>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {brokers.map((b, i) => (
          <motion.div
            key={b.name}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: i * 0.06 }}
            className="flex flex-col rounded-2xl border border-border bg-surface p-6"
          >
            <span className="w-fit rounded-full bg-slate-800 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-300">
              {b.tag}
            </span>
            <h3 className="mt-4 text-lg font-semibold text-white">{b.name}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-400">{b.desc}</p>
            <div className="mt-4 border-t border-border pt-3">
              <div className="text-[10px] uppercase tracking-wide text-slate-500">Best for</div>
              <div className="mt-1 text-xs font-medium text-cyan-300">{b.best}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
