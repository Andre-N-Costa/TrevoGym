// EmptyScreen.jsx: a card with one message, for a screen with nothing to show.
// For now every tab uses it. Each step replaces one with the real screen.

import { getText } from "../TextProperties.js";

export default function EmptyScreen({ message_key }) {
  return <p className="card muted">{getText(message_key)}</p>;
}
