import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { adminRouter } from './adminRouter'
import App from './App.tsx'
import './index.css'
import { setMockMode } from './mock'

// The mock data has nothing for this site.
setMockMode(false)

const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App router={adminRouter} />
    </QueryClientProvider>
  </StrictMode>,
)
