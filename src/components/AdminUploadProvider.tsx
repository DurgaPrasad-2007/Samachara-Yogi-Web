'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2, UploadCloud, X } from 'lucide-react'

type UploadTaskStatus = 'queued' | 'uploading' | 'saving' | 'completed' | 'failed'

export type UploadTaskUpdate = {
  status?: UploadTaskStatus
  progress?: number
  message?: string
  totalFiles?: number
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
}

type UploadQueueContextValue = {
  enqueueUpload: (options: { label: string; totalFiles?: number; run: UploadRunner }) => string
  tasks: UploadTask[]
  dismissTask: (id: string) => void
  activeCount: number
}

const UploadQueueContext = createContext<UploadQueueContextValue | null>(null)

export function AdminUploadProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<UploadTask[]>([])
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const runnersRef = useRef(new Map<string, UploadRunner>())

  const updateTask = useCallback((id: string, patch: UploadTaskUpdate) => {
    setTasks(prev =>
      prev.map(task =>
        task.id === id
          ? {
              ...task,
              ...patch,
              progress: patch.progress ?? task.progress,
              message: patch.message ?? task.message,
              totalFiles: patch.totalFiles ?? task.totalFiles,
              status: patch.status ?? task.status,
            }
          : task
      )
    )
  }, [])

  const enqueueUpload = useCallback(
    ({ label, totalFiles = 0, run }: { label: string; totalFiles?: number; run: UploadRunner }) => {
      const id = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      runnersRef.current.set(id, run)
      setTasks(prev => [
        ...prev,
        {
          id,
          label,
          status: 'queued',
          progress: 0,
          message: 'Queued',
          totalFiles,
          createdAt: Date.now(),
        },
      ])
      return id
    },
    []
  )

  const dismissTask = useCallback((id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id))
  }, [])

  useEffect(() => {
    if (activeTaskId) return
    const nextTask = tasks.find(task => task.status === 'queued')
    if (!nextTask) return

    const runner = runnersRef.current.get(nextTask.id)
    if (!runner) {
      updateTask(nextTask.id, {
        status: 'failed',
        message: 'Missing upload runner',
      })
      return
    }

    setActiveTaskId(nextTask.id)
    updateTask(nextTask.id, { status: 'uploading', message: 'Starting upload...' })

    runner((patch) => updateTask(nextTask.id, patch))
      .then(() => {
        updateTask(nextTask.id, { status: 'completed', progress: 100, message: 'Completed' })
      })
      .catch((error) => {
        updateTask(nextTask.id, {
          status: 'failed',
          message: error?.message || 'Upload failed',
        })
      })
      .finally(() => {
        runnersRef.current.delete(nextTask.id)
        setActiveTaskId(null)
      })
  }, [activeTaskId, tasks, updateTask])

  const activeCount = tasks.filter(task => task.status === 'queued' || task.status === 'uploading' || task.status === 'saving').length
  const activeTaskProgress = tasks.find(t => t.status === 'uploading' || t.status === 'saving')?.progress ?? 0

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
    [enqueueUpload, tasks, dismissTask, activeCount]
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
            {tasks.length === 0 ? (
              <p className="text-sm text-gray-500">No uploads yet.</p>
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
