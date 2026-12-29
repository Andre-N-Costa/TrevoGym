// FriendsScreen.jsx: the "Friends" screen. Only a message, until its step is built.

import ScreenFrame from "../components/ScreenFrame.jsx";
import { getText } from "../texts/TextProperties.js";

export default function FriendsScreen() {
  return (
    <ScreenFrame title={getText("tab.friends")}>
      <p className="card muted">{getText("friends.empty")}</p>
    </ScreenFrame>
  );
}
