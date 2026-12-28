import { MotionConfig } from 'framer-motion'
import { createRoot } from 'react-dom/client'
import App from './App'
import { AuthProvider } from './auth'
import { ThemeProvider } from './theme'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <MotionConfig reducedMotion="user">
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </MotionConfig>
)
