/** @jest-environment jsdom */
import React, { StrictMode, useEffect } from 'react'
import { render, screen, act } from '@testing-library/react'
import { AdminUploadProvider, useUploadQueue } from '@/components/AdminUploadProvider'

let calls = 0
let release: () => void = () => {}
const originalFetch = global.fetch

beforeEach(() => {
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ jobs: [] }),
  }) as unknown as typeof fetch
})

afterEach(() => {
  global.fetch = originalFetch
})

function Page() {
  const { enqueueUpload } = useUploadQueue()
  useEffect(() => {
    enqueueUpload({
      label: 'Magazine • test',
      run: async (update) => {
        calls++
        update({ status: 'uploading', progress: 50, message: 'Uploading file 1 of 2...' })
        await new Promise<void>(r => (release = r))
      },
    })
  }, [enqueueUpload])
  return null
}

test('cloud upload panel shows persisted PDF processing progress', async () => {
  ;(global.fetch as jest.Mock).mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      jobs: [{
        id: 'issue-1',
        type: 'magazine',
        title: 'Monthly Magazine',
        period: '12/2026',
        processingStatus: 'PROCESSING',
        pagesProcessed: 3,
        totalPages: 8,
        progress: 35,
        message: 'Processing page 3 of 8',
        updatedAt: new Date().toISOString(),
      }],
    }),
  })

  render(<AdminUploadProvider><div /></AdminUploadProvider>)

  expect(await screen.findByText('Server PDF jobs')).toBeTruthy()
  expect(screen.getByText('Monthly Magazine')).toBeTruthy()
  expect(screen.getByText('Processing page 3 of 8')).toBeTruthy()
  expect(screen.getByText('3/8 pages')).toBeTruthy()
})

test('single submit shows progress once, in StrictMode', async () => {
  render(
    <StrictMode>
      <AdminUploadProvider><Page /></AdminUploadProvider>
    </StrictMode>
  )
  await act(async () => {})
  void calls
  expect(screen.getAllByText('Uploading file 1 of 2...').length).toBe(1)
  await act(async () => { release() })
  expect(screen.getByText('COMPLETED')).toBeTruthy()
})
