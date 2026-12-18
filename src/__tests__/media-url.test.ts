import { getMaskedMediaUrl as getServerMediaUrl } from '@/lib/media-url'
import { getMaskedMediaUrl as getClientMediaUrl } from '@/lib/media-url-client'

const originalR2Url = process.env.NEXT_PUBLIC_R2_URL
const originalMediaRequireSigned = process.env.MEDIA_REQUIRE_SIGNED
const originalMediaUrlSecret = process.env.MEDIA_URL_SECRET

function restoreEnv(name: string, value: string | undefined) {
  if (value === undefined) {
    delete process.env[name]
  } else {
    process.env[name] = value
  }
}

afterEach(() => {
  restoreEnv('NEXT_PUBLIC_R2_URL', originalR2Url)
  restoreEnv('MEDIA_REQUIRE_SIGNED', originalMediaRequireSigned)
  restoreEnv('MEDIA_URL_SECRET', originalMediaUrlSecret)
  jest.restoreAllMocks()
})

test('client URL helper recognizes the configured R2 custom domain', () => {
  process.env.NEXT_PUBLIC_R2_URL = 'https://media.example.test'

  expect(getClientMediaUrl('https://media.example.test/pages/issue-page.jpg?cache=1'))
    .toBe('https://media.example.test/pages/issue-page.jpg')
})

test('server URL helper signs paths from the configured R2 custom domain', () => {
  process.env.NEXT_PUBLIC_R2_URL = 'https://media.example.test'
  process.env.MEDIA_REQUIRE_SIGNED = 'true'
  process.env.MEDIA_URL_SECRET = 'unit-test-secret'

  const result = getServerMediaUrl('https://media.example.test/pages/issue-page.jpg')

  expect(result).toMatch(/^\/api\/media\/pages\/issue-page\.jpg\?token=[a-f0-9]+&expires=\d+$/)
})

test('R2 URL helper does not treat an unconfigured origin as trusted', () => {
  process.env.NEXT_PUBLIC_R2_URL = 'https://media.example.test'
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => {})
  const externalUrl = 'https://other.example.test/pages/issue-page.jpg'

  expect(getServerMediaUrl(externalUrl)).toBe(externalUrl)
  expect(warning).toHaveBeenCalledTimes(1)
})
