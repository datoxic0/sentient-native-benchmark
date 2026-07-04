import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { Logger } from '../utils/Logger';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    Logger.fatal('React Unhandled Exception Caught in Boundary', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack
    });
  }

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div style={{ padding: '20px', background: '#330000', color: '#ff4444', border: '1px solid #ff4444', fontFamily: 'monospace' }}>
          <h2>CRITICAL UI FAILURE (ERROR BOUNDARY)</h2>
          <p>{this.state.error?.message}</p>
          <button 
             onClick={() => this.setState({ hasError: false, error: null })}
             style={{ background: '#ff4444', color: 'white', padding: '10px', border: 'none', cursor: 'pointer', marginTop: '10px' }}>
             Attempt Recovery
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
