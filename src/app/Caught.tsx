// What is shown when a screen stops working: a way back into it, in place of an empty window.
import { Component, type ReactNode } from 'react';
import './caught.css';

interface Props {
  /** The address being shown. Going to another one clears the fault. */
  at: string;
  children: ReactNode;
}

export class Caught extends Component<Props, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidUpdate({ at }: Props) {
    if (this.state.failed && at !== this.props.at) this.setState({ failed: false });
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="cc cc-night caught" id="main-content">
        <h1>This screen stopped.</h1>
        <p>Everything you have done is kept.</p>
        <div>
          {/* A full load, so whatever failed starts afresh. */}
          <a className="cc-pill is-on" href={this.props.at}>
            Open it again
          </a>
          <a className="cc-pill" href="/">
            Home
          </a>
        </div>
      </main>
    );
  }
}
