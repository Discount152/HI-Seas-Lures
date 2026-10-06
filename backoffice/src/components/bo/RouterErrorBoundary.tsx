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
    if (this.state.error) {
      return (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          <p className="font-medium">Something went wrong in {this.props.name}.</p>
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="mt-2 text-xs underline text-red-600 hover:text-red-800"
          >
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
