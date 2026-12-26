import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { clearWonderlandSave } from './utils/saveStorage.ts'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary scope="应用根保护" onResetStorage={clearWonderlandSave}>
      <App />
    </ErrorBoundary>
  </StrictMode>,
)
