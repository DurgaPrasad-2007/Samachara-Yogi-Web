import type { AppProps } from 'next/app'
import { reportWebVitals } from '@/lib/performance'

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />
}

// Web Vitals reporting
export { reportWebVitals }
