'use client'

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { AlertCircle, CheckCircle2, UploadCloud, X } from 'lucide-react'

type UploadTaskStatus = 'queued' | 'uploading' | 'saving' | 'completed' | 'failed'

export type UploadTaskUpdate = {
  status?: UploadTaskStatus
  progress?: number
  message?: string
  totalFiles?: number
  onCancel?: () => Promise<void> | void
}

export type UploadRunner = (update: (patch: UploadTaskUpdate) => void) => Promise<void>

type UploadTask = {
  id: string
  label: string
  status: UploadTaskStatus
  progress: number
  message: string
  totalFiles: number
  createdAt: number
  onCancel?: () => Promise<void> | void
}

type ServerPdfJob = {
  id: string
  type: 'newspaper' | 'magazine'
  title: string
  period: string
  processingStatus: 'QUEUED' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED'
  pagesProcessed: number
  totalPages: number
  progress: number
  processingStartedAt: string | null
  message: string
  updatedAt: string
}

type UploadQueueContextValue = {
  enqueueUpload: (options: { label: string; totalFiles?: number; run: UploadRunner }) => Promise<void>
  tasks: UploadTask[]
  dismissTask: (id: string) => void
  activeCount: number
}

const UploadQueueContext = createContext<UploadQueueContextValue | null>(null)

// Module-level store: the queue and "is a task running" flag live outside React, so a provider
// remount (navigation, refresh, HMR) can't spawn a second queue or lose tasks of a running upload.
let tasksStore: UploadTask[] = []
const runners = new Map<string, UploadRunner>()
const completions = new Map<string, { resolve: () => void; reject: (error: Error) => void }>()
const listeners = new Set<() => void>()
let running = false

const emit = () => listeners.forEach(l => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}
const getSnapshot = () => tasksStore
const SERVER_SNAPSHOT: UploadTask[] = []

function patchTask(id: string, patch: UploadTaskUpdate) {
  tasksStore = tasksStore.map(t => (t.id === id ? { ...t, ...patch } : t))
  emit()
}

function pump() {
  if (running) return
  const next = tasksStore.find(t => t.status === 'queued')
  if (!next) return
  const runner = runners.get(next.id)
  runners.delete(next.id)
  if (!runner) {
    patchTask(next.id, { status: 'failed', message: 'Missing upload runner' })
    completions.get(next.id)?.reject(new Error('Missing upload runner'))
    completions.delete(next.id)
    return pump()
  }
  running = true
  patchTask(next.id, { status: 'uploading', message: 'Starting upload...' })
  runner(patch => patchTask(next.id, patch))
    .then(() => {
      const current = tasksStore.find(t => t.id === next.id)
      if (current?.status !== 'failed') {
        patchTask(next.id, { status: 'completed', progress: 100, message: 'Completed' })
        completions.get(next.id)?.resolve()
      } else {
        completions.get(next.id)?.reject(new Error(current.message || 'Upload failed'))
      }
    })
    .catch(error => {
      patchTask(next.id, { status: 'failed', message: error?.message || 'Upload failed' })
      completions.get(next.id)?.reject(error instanceof Error ? error : new Error('Upload failed'))
    })
    .finally(() => {
      completions.delete(next.id)
      running = false
      pump()
    })
}

const enqueueUpload: UploadQueueContextValue['enqueueUpload'] = ({ label, totalFiles = 0, run }) => {
  const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  runners.set(id, run)
  tasksStore = [
    ...tasksStore,
    { id, label, status: 'queued', progress: 0, message: 'Queued', totalFiles, createdAt: Date.now() },
  ]
  const completion = new Promise<void>((resolve, reject) => {
    completions.set(id, { resolve, reject })
  })
  emit()
  pump()
  return completion
}

const dismissTask = (id: string) => {
  tasksStore = tasksStore.filter(t => t.id !== id)
  emit()
}

export function AdminUploadProvider({ children }: { children: React.ReactNode }) {
  const tasks = useSyncExternalStore(subscribe, getSnapshot, () => SERVER_SNAPSHOT)
  const [panelOpen, setPanelOpen] = useState(false)
  const [serverJobs, setServerJobs] = useState<ServerPdfJob[]>([])
  const [dismissedServerJobs, setDismissedServerJobs] = useState<Set<string>>(new Set())

  useEffect(() => {
    let mounted = true
    const refreshServerJobs = async () => {
      try {
        const response = await fetch('/api/admin/process-pdf', { cache: 'no-store' })
        if (!response.ok) return
        const data = await response.json()
        if (mounted && Array.isArray(data.jobs)) setServerJobs(data.jobs)
      } catch {
        // Keep showing the latest known server job status if polling is temporarily unavailable.
      }
    }

    void refreshServerJobs()
    const interval = window.setInterval(() => void refreshServerJobs(), 3000)
    return () => {
      mounted = false
      window.clearInterval(interval)
    }
  }, [])

  const visibleServerJobs = serverJobs.filter(job => !dismissedServerJobs.has(`${job.type}:${job.id}`))
  const activeLocalCount = tasks.filter(task => task.status === 'queued' || task.status === 'uploading' || task.status === 'saving').length
  const activeServerJobs = visibleServerJobs.filter(job => job.processingStatus === 'QUEUED' || job.processingStatus === 'PROCESSING')
  const activeCount = activeLocalCount + activeServerJobs.length
  const activeTaskProgress = tasks.find(t => t.status === 'uploading' || t.status === 'saving')?.progress
    ?? activeServerJobs[0]?.progress
    ?? 0

  // Auto-open the panel when a new upload starts
  useEffect(() => {
    if (activeCount > 0) setPanelOpen(true)
  }, [activeCount])

  const value = useMemo(
    () => ({
      enqueueUpload,
      tasks,
      dismissTask,
      activeCount,
    }),
    [tasks, activeCount]
  )

  return (
    <UploadQueueContext.Provider value={value}>
      {children}
      <div className="fixed top-4 right-4 z-[70] flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => setPanelOpen(prev => !prev)}
          className={`relative flex items-center justify-center w-12 h-12 rounded-full bg-white shadow-lg hover:shadow-xl transition-shadow ${activeCount === 0 ? 'border border-gray-200' : ''}`}
          aria-label="Upload progress"
        >
          {activeCount > 0 && (
            <svg
              className="absolute inset-0 w-12 h-12 -rotate-90"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <circle cx="24" cy="24" r="19" fill="none" stroke="#dbeafe" strokeWidth="3" />
              <circle
                cx="24" cy="24" r="19" fill="none"
                stroke="#2563eb" strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="119.38"
                strokeDashoffset={119.38 * (1 - activeTaskProgress / 100)}
                style={{ transition: 'stroke-dashoffset 0.4s ease' }}
              />
            </svg>
          )}
          <UploadCloud className={`w-6 h-6 ${activeCount > 0 ? 'text-blue-600' : 'text-gray-700'}`} />
          {activeCount > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-medium">
              {activeCount}
            </span>
          )}
        </button>

        {panelOpen && (
          <div className="w-80 max-w-[90vw] bg-white border border-gray-200 rounded-xl shadow-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-gray-800">Upload Progress</h3>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="p-1 rounded hover:bg-gray-100"
                aria-label="Close upload panel"
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
            {tasks.length === 0 && visibleServerJobs.length === 0 ? (
              <p className="text-sm text-gray-500">No uploads or server jobs yet.</p>
            ) : (
              <div className="space-y-3">
                {tasks.map(task => (
                  <div key={task.id} className="border border-gray-200 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-800 truncate">{task.label}</p>
                      {task.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-green-600" />}
                      {task.status === 'failed' && <AlertCircle className="w-4 h-4 text-red-600" />}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">{task.message}</p>
                    <div className="mt-2 h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full ${
                          task.status === 'failed' ? 'bg-red-500' : task.status === 'completed' ? 'bg-green-500' : 'bg-blue-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, task.progress))}%`, transition: 'width 0.4s ease' }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                      <span>{task.status.toUpperCase()}</span>
                      {task.totalFiles > 0 && <span>{Math.round(task.progress)}%</span>}
                      {(task.status === 'queued' || task.status === 'uploading' || task.status === 'saving') && task.onCancel && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await task.onCancel?.()
                            } finally {
                              patchTask(task.id, { status: 'failed', message: 'Cancelled by user' })
                            }
                          }}
                          className="text-red-600 hover:text-red-700 font-medium"
                        >
                          Cancel
                        </button>
                      )}
                      {(task.status === 'completed' || task.status === 'failed') && (
                        <button
                          type="button"
                          onClick={() => dismissTask(task.id)}
                          className="text-red-600 hover:text-red-700"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {visibleServerJobs.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Server PDF jobs</p>
                    {visibleServerJobs.map(job => {
                      const finished = job.processingStatus === 'COMPLETED'
                      const failed = job.processingStatus === 'FAILED' || job.processingStatus === 'CANCELLED'
                      return (
                        <div key={`${job.type}:${job.id}`} className="border border-gray-200 rounded-lg p-3">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-gray-800 truncate">{job.title}</p>
                            {finished
                              ? <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600" />
                              : failed
                                ? <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                                : <UploadCloud className="w-4 h-4 shrink-0 animate-pulse text-blue-600" />}
                          </div>
                          <p className="text-xs text-gray-500 mt-1 capitalize">{job.type} · {job.period}</p>
                          <p className="text-xs text-gray-600 mt-1">{job.message}</p>
                          <div className="mt-2 h-2 rounded-full bg-gray-100 overflow-hidden">
                            <div
                              className={`h-full ${failed ? 'bg-red-500' : finished ? 'bg-green-500' : 'bg-blue-500'}`}
                              style={{ width: `${Math.min(100, Math.max(0, job.progress))}%`, transition: 'width 0.4s ease' }}
                            />
                          </div>
                          <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                            <span>{job.processingStatus}</span>
                            <span>{job.totalPages > 0 ? `${job.pagesProcessed}/${job.totalPages} pages` : `${job.progress}%`}</span>
                            {(finished || failed) && (
                              <button
                                type="button"
                                onClick={() => setDismissedServerJobs(previous => new Set(previous).add(`${job.type}:${job.id}`))}
                                className="text-red-600 hover:text-red-700"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </UploadQueueContext.Provider>
  )
}

export function useUploadQueue() {
  const ctx = useContext(UploadQueueContext)
  if (!ctx) {
    throw new Error('useUploadQueue must be used within AdminUploadProvider')
  }
  return ctx
}
