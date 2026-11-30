import { Component, type ReactNode } from 'react'
import { button, h1 } from './ui'

// A render crash would otherwise leave a blank page. Score edits are queued to this device's storage before the page
// re-renders (lib/saveQueue), so reloading is safe: anything not yet sent goes out on the next load.
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto grid max-w-md gap-4 px-4 py-16">
        <h1 className={h1}>Something went wrong</h1>
        <p>Any scores you entered are kept on this device and will save after you reload.</p>
        <button className={`${button} justify-self-start`} onClick={() => window.location.reload()}>Reload</button>
      </main>
    )
  }
}
