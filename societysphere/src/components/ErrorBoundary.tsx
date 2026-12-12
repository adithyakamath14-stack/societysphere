import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";

type State = { failed: boolean };

/**
 * If one page breaks, show a calm message instead of a blank screen.
 * It is keyed by the route in App, so moving to another page tries again.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Page crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="grid min-h-dvh place-items-center bg-paper px-6 text-center">
        <div className="max-w-md">
          <h1 className="text-[28px] font-semibold">Something went wrong on this page.</h1>
          <p className="mt-3 text-[15.5px] text-ink-soft">Your data is safe. Reload the page, or go back to the start and try again.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button type="button" onClick={() => location.reload()} className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-ink bg-ink px-4 text-[14px] font-medium text-paper">
              Reload the page
            </button>
            <Link to="/" onClick={() => this.setState({ failed: false })} className="inline-flex h-10 items-center rounded-xl border border-line px-4 text-[14px] font-medium hover:border-ink">
              Go to the start
            </Link>
          </div>
        </div>
      </div>
    );
  }
}
