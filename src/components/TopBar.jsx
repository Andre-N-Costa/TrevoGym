// TopBar.jsx: the coloured bar at the top, always in place,
// with the name of the active tab.

import { getText } from "../TextProperties.js";

export default function TopBar({ title_key }) {
  return (
    <header className="top_bar">
      {/* A new key makes React create a new <h1>, so the title fades in again */}
      <h1 key={title_key}>{getText(title_key)}</h1>
    </header>
  );
}
