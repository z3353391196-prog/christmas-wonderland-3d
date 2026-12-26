import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  scope?: string;
  onResetStorage?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * 全局与 3D 画布容错边界（防止单点 WebGL/React 异常导致整页白屏）
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || String(error) || '未知渲染异常',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[ErrorBoundary:${this.props.scope ?? 'app'}]`, error, info.componentStack);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearAndReload = () => {
    try {
      this.props.onResetStorage?.();
    } catch {
      // ignore storage cleanup errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        style={{
          width: '100%',
          height: '100%',
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: 'radial-gradient(circle at 50% 35%, #162447 0%, #070d1f 75%)',
          color: '#f9e6bc',
          fontFamily: '"Noto Serif SC", Georgia, serif',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: 'min(480px, 92vw)',
            padding: '28px 26px',
            borderRadius: '18px',
            background: 'rgba(11, 18, 36, 0.92)',
            border: '1px solid rgba(245, 200, 118, 0.52)',
            boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '36px', marginBottom: '10px' }}>❄️🎄</div>
          <h2 style={{ margin: '0 0 8px', fontSize: '20px', color: '#ffe5a8' }}>
            圣诞奇境遇到了一点小插曲
          </h2>
          <p
            style={{
              margin: '0 0 18px',
              fontSize: '13px',
              lineHeight: 1.7,
              color: 'rgba(248, 226, 178, 0.84)',
            }}
          >
            {this.props.scope ? `（${this.props.scope} 已拦截异常，已自动保护你的页面不白屏）` : ''}
            <br />
            可以点击下方按钮尝试立即恢复，或重新加载页面。
          </p>

          <details
            style={{
              marginBottom: '18px',
              padding: '10px 12px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.05)',
              border: '1px solid rgba(245, 200, 118, 0.22)',
              textAlign: 'left',
              fontSize: '12px',
              color: '#ffd0c4',
            }}
          >
            <summary style={{ cursor: 'pointer', color: '#f5d487' }}>查看错误详情</summary>
            <pre
              style={{
                margin: '8px 0 0',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                fontFamily: 'ui-monospace, Consolas, monospace',
                fontSize: '11px',
              }}
            >
              {this.state.errorMessage}
            </pre>
          </details>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={this.handleRetry}
              style={{
                padding: '9px 16px',
                borderRadius: '9px',
                border: '1px solid rgba(245, 200, 118, 0.72)',
                background: 'rgba(245, 200, 105, 0.92)',
                color: '#15141e',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✨ 尝试恢复渲染
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              style={{
                padding: '9px 16px',
                borderRadius: '9px',
                border: '1px solid rgba(245, 200, 118, 0.5)',
                background: 'rgba(255, 255, 255, 0.08)',
                color: '#f8e2b2',
                fontSize: '13px',
                cursor: 'pointer',
              }}
            >
              🔄 刷新页面
            </button>
            {this.props.onResetStorage && (
              <button
                type="button"
                onClick={this.handleClearAndReload}
                style={{
                  padding: '9px 14px',
                  borderRadius: '9px',
                  border: '1px solid rgba(255, 146, 146, 0.45)',
                  background: 'rgba(180, 42, 54, 0.25)',
                  color: '#ffd0d4',
                  fontSize: '12px',
                  cursor: 'pointer',
                }}
              >
                🧹 清除存档并刷新
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }
}
