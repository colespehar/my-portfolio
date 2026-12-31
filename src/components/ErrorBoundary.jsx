import { Component } from "react";

/** Shows `fallback` if anything inside fails to draw, so the rest of the page stays up. */
export default class ErrorBoundary extends Component {
	state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	render() {
		return this.state.failed ? this.props.fallback : this.props.children;
	}
}
