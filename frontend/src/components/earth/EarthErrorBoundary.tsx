import { Component, type ErrorInfo, type ReactNode } from 'react';

interface EarthErrorBoundaryProps {
  children: ReactNode;
  fallback: ReactNode;
  onWebGLError?: () => void;
}

interface EarthErrorBoundaryState {
  hasError: boolean;
}

/**
 * Automatically degrades from 3D WebGL EarthScene to the 2D Orthographic Fallback
 * if a browser GPU driver or WebGL context fails at runtime.
 */
export class EarthErrorBoundary extends Component<
  EarthErrorBoundaryProps,
  EarthErrorBoundaryState
> {
  state: EarthErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): EarthErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    this.props.onWebGLError?.();
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}
