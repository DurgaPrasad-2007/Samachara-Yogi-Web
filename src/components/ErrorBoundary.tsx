'use client'

import { Component, ReactNode } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'

interface Props {
  children: ReactNode
  fallback?: ReactNode
}

interface State {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): State {
    // Check if this is a webpack module loading error
    const isModuleError = error.message?.includes('Cannot read properties of undefined') || 
                          error.message?.includes("reading 'call'") ||
                          error.name === 'ChunkLoadError'
    
    return { 
      hasError: true, 
      error: isModuleError 
        ? new Error('Module loading error. Please refresh the page.')
        : error 
    }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo)
    
    // Handle webpack module loading errors (common in Opera/Edge)
    if (error.message?.includes('Cannot read properties of undefined') || 
        error.message?.includes("reading 'call'") ||
        error.name === 'ChunkLoadError' ||
        error.name === 'TypeError') {
      console.error('Webpack module loading error detected. Attempting recovery...')
      
      // Try to reload the page after a short delay if it's a module loading error
      if (typeof window !== 'undefined' && !window.location.href.includes('_error')) {
        setTimeout(() => {
          // Only reload if we're still in an error state
          if (this.state.hasError) {
            console.log('Reloading page to recover from module loading error...')
            window.location.reload()
          }
        }, 2000)
      }
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null })
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] p-6">
          <div className="card-warm p-8 max-w-md text-center">
            <div className="flex justify-center mb-4">
              <div className="p-3 rounded-full" style={{ background: 'rgba(196, 30, 58, 0.1)' }}>
                <AlertCircle className="w-8 h-8" style={{ color: 'var(--accent-red)' }} />
              </div>
            </div>
            <h2 className="text-xl font-bold mb-2 font-serif" style={{ color: 'var(--heading)' }}>
              Something went wrong
            </h2>
            <p className="text-sm mb-6 font-sans" style={{ color: 'var(--warm-600)' }}>
              {this.state.error?.message || 'An unexpected error occurred'}
            </p>
            <button
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-sans font-medium transition-all duration-300 hover:scale-105 hover:shadow-lg touch-manipulation min-h-[48px]"
              style={{ background: 'linear-gradient(135deg, var(--accent-red) 0%, var(--accent-red-hover) 100%)', color: 'white' }}
            >
              <RefreshCw className="w-4 h-4" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}

