import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@tabler/icons-webfont/dist/tabler-icons.min.css'
import './index.css'
import './temas.css'
import App from './App.tsx'

// Safari en iPhone no muestra el estado :active (el "apachurrado" al tocar)
// a menos que exista algún listener de touchstart en la página.
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
