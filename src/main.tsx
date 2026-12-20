import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/newsreader'
import '@fontsource-variable/figtree'
import './styles.css'
import App from './App'
import { watchSync } from './lib/sync'

watchSync()
// Ask the browser not to clear the log when it runs low on space.
void navigator.storage?.persist?.()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
