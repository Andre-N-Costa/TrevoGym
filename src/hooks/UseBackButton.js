// UseBackButton.js: the back button (or gesture) of Android closes what is open,
// instead of leaving the app. On a computer, the Esc key does the same.
//
//   useBackButton(onClose)   in a component that opens on top of a screen
//
// When there are two (the form on top of the list), the last one closes first.
// The browser does it all, with CloseWatcher. The iPhone has no back button and no
// CloseWatcher, so there nothing happens.

import { useEffect, useEffectEvent } from "react";

export default function useBackButton(onBack) {
  const callOnBack = useEffectEvent(() => onBack()); // always the newest onBack

  useEffect(() => {
    if (!window.CloseWatcher) return;
    const close_watcher = new window.CloseWatcher();
    close_watcher.onclose = () => callOnBack();
    return () => close_watcher.destroy();
  }, []);
}
