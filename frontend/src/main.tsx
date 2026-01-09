import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { AuthProvider } from './context/AuthContext'
import { DisplayProvider } from './context/DisplayContext'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <DisplayProvider>
        <App />
      </DisplayProvider>
    </AuthProvider>
  </React.StrictMode>,
)
