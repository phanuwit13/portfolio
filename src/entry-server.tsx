import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import App from './App'

export { education, experiences, profile, selectedWork, skillGroups } from './data/profile'

/**
 * Renders the page to HTML at build time, so the words are in the file that
 * search engines and link previews read, before any script runs.
 */
export function render() {
  return renderToString(<StrictMode><App /></StrictMode>)
}
