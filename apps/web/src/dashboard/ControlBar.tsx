import { useRef, useState } from 'react'
import {
  FAILURE_SCENARIO_GUIDE,
  FAILURE_SCENARIOS,
  FailureScenario,
  isFailureScenario,
  isModerationChoice,
  MODERATION_CHOICES,
  ModerationChoice,
} from '@mqip/contracts/browser'
import { SendIcon, UploadIcon } from 'lucide-react'
import { uploadImage } from '../lib/api'

interface Props {
  ownerId: string
  onAccepted: (jobId: string, acceptedInMs: number) => void
}

export function ControlBar({ ownerId, onAccepted }: Props) {
  const [files, setFiles] = useState<FileList | null>(null)
  const [scenario, setScenario] = useState<FailureScenario>('normal')
  const [moderation, setModeration] = useState<ModerationChoice>('approve')
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  async function submit() {
    if (!files?.length) return
    setUploading(true)
    setError(null)
    try {
      for (const file of Array.from(files)) {
        const { jobId, acceptedInMs } = await uploadImage({ file, ownerId, scenario, moderation })
        onAccepted(jobId, acceptedInMs)
      }
      setFiles(null)
      if (fileInput.current) fileInput.current.value = ''
    } catch (caught) {
      setError((caught as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const selectClass =
    'rounded-lg border border-border bg-bg px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500'

  return (
    <div className="border-b border-border bg-bg/50 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-slate-200 hover:border-slate-500">
          <UploadIcon className="h-4 w-4 text-indigo-400" />
          {files?.length ? `${files.length} image${files.length > 1 ? 's' : ''}` : 'Pick images'}
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(event) => setFiles(event.target.files)}
          />
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-500">
          Failure scenario
          <select
            className={selectClass}
            value={scenario}
            onChange={(event) => {
              if (isFailureScenario(event.target.value)) setScenario(event.target.value)
            }}
          >
            {FAILURE_SCENARIOS.map((value) => (
              <option key={value} value={value}>
                {FAILURE_SCENARIO_GUIDE[value].label}
              </option>
            ))}
          </select>
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-500">
          Moderation
          <select
            className={selectClass}
            value={moderation}
            onChange={(event) => {
              if (isModerationChoice(event.target.value)) setModeration(event.target.value)
            }}
          >
            {MODERATION_CHOICES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>

        <button
          onClick={submit}
          disabled={uploading || !files?.length}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-indigo-500 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-600 disabled:opacity-40"
        >
          <SendIcon className="h-4 w-4" />
          {uploading ? 'Submitting…' : 'Send to queue'}
        </button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
        <strong className="text-slate-300">{FAILURE_SCENARIO_GUIDE[scenario].label}:</strong>{' '}
        {FAILURE_SCENARIO_GUIDE[scenario].description} Files share your owner key{' '}
        <code className="text-slate-400">{ownerId.slice(0, 8)}</code>, so Kafka keeps them on one
        partition, in order.
      </p>
      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
    </div>
  )
}
