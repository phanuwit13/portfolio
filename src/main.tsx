import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import './tokyo.css'
import './morning.css'
import './play.css'

const root = document.getElementById('root')!
const app = <StrictMode><App /></StrictMode>

// The build renders the page into the HTML; pick it up rather than drawing it again.
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
