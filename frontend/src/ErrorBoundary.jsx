import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('App crashed:', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{
          position: 'fixed', inset: 0, background: '#fff5f5',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 16, padding: 32, fontFamily: 'monospace',
        }}>
          <div style={{ fontSize: 32 }}>⚠️</div>
          <h2 style={{ color: '#c0392b', margin: 0, fontFamily: 'inherit' }}>App crashed</h2>
          <pre style={{
            background: '#fff', border: '1px solid #fca5a5', borderRadius: 8,
            padding: '16px 20px', maxWidth: 700, overflow: 'auto',
            color: '#7f1d1d', fontSize: 12, lineHeight: 1.6, whiteSpace: 'pre-wrap',
          }}>
            {this.state.error.message}
            {'\n\n'}
            {this.state.error.stack}
          </pre>
          <button
            onClick={() => this.setState({ error: null })}
            style={{
              padding: '10px 24px', background: '#6366f1', color: '#fff',
              border: 'none', borderRadius: 8, cursor: 'pointer',
              fontSize: 14, fontWeight: 700,
            }}
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
