import { drainLocalPdfQueue } from '@/lib/local-pdf-worker'

test('local PDF worker drains queued jobs through the authenticated cron route', async () => {
  const workerFetch = jest.fn()
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ processed: 'issue-1' }),
    })
    .mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({ processed: null }),
    })

  await drainLocalPdfQueue('http://localhost:3000', 'test-secret', workerFetch)

  expect(workerFetch).toHaveBeenCalledTimes(2)
  expect(workerFetch).toHaveBeenNthCalledWith(
    1,
    'http://localhost:3000/api/cron/process-pdf',
    {
      headers: { authorization: 'Bearer test-secret' },
      cache: 'no-store',
    }
  )
})
