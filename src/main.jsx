import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './journey/street-signs.css'

// Vite removes the simulator and its station coordinates from regular builds.
const Demo = import.meta.env.MODE === 'demo' ? lazy(() => import('./demo/Demo.jsx')) : null
if (Demo) document.title = '試玩版｜尋謎大角咀'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {Demo ? <Suspense fallback={null}><Demo /></Suspense> : <App />}
  </StrictMode>,
)
