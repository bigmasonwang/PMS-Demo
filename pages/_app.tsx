import type { AppProps } from 'next/app'
import { Sidebar } from '@/components/Sidebar/Sidebar'
import '@/styles/globals.css'

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar />
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Component {...pageProps} />
      </main>
    </div>
  )
}
