import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito'
import './styles/index.css'
import { App } from './app/App'
import { startGroups } from './data/groups'
import { captureInvite } from './data/invite'
import { startSync } from './data/sync'
import { startTheme } from './data/theme'

startTheme()
captureInvite()
startSync()
startGroups()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
