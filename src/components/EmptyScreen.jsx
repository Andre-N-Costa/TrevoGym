// EmptyScreen.jsx: a card with one message, for a screen with nothing to show.
// Used by Friends, until its step is built, and by Progress before your first workout.

import { getText } from "../TextProperties.js";

export default function EmptyScreen({ message_key }) {
  return <p className="card muted">{getText(message_key)}</p>;
}
