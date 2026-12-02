// src/main.tsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { DuezyProvider } from './context/DuezyContext'
import App from './App'
import { verifySupabaseConnection } from './lib/supabase'
import './index.css'

if (import.meta.env.DEV) {
  void verifySupabaseConnection().then((result) => {
    if (result.ok) {
      console.info(`[Duezy][Supabase] ${result.message}`)
    } else {
      console.warn(`[Duezy][Supabase] ${result.message}`)
    }
  })
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <DuezyProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </DuezyProvider>
  </React.StrictMode>,
)
