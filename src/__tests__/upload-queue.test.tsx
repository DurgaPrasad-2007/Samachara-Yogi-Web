/** @jest-environment jsdom */
import React, { StrictMode, useEffect } from 'react'
import { render, screen, act } from '@testing-library/react'
import { AdminUploadProvider, useUploadQueue } from '@/components/AdminUploadProvider'

let calls = 0
let release: () => void = () => {}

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
