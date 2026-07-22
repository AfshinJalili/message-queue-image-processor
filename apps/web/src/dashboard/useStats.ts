import { useEffect, useState } from 'react'
import { QueueStats } from '@mqip/contracts/browser'
import { fetchStats } from '../lib/api'

export function useStats(intervalMs = 2000): QueueStats | null {
  const [stats, setStats] = useState<QueueStats | null>(null)

  useEffect(() => {
    let disposed = false
    const load = async () => {
      try {
        const next = await fetchStats()
        if (!disposed) setStats(next)
      } catch {
        // keep last known stats
      }
    }
    void load()
    const timer = setInterval(load, intervalMs)
    return () => {
      disposed = true
      clearInterval(timer)
    }
  }, [intervalMs])

  return stats
}
