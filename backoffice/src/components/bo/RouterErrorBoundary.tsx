"use client";

import React from "react";

export class RouterErrorBoundary extends React.Component<
  { name: string; children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error(`[RouterErrorBoundary:${this.props.name}]`, error, info);
  }

  render() {
    if (this.state.error) return null;
    return this.props.children;
  }
}
