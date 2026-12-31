// App.jsx: the whole app. It keeps which tab is active and shows the screens
// and the tab bar. Only the screens move, each one with its own top bar.
//
//   tap a tab       -> screens slide there
//   screens move    -> active tab changes -> its button lights up
//   (after a tap or with a swipe, it is the same)
//
// To add, remove or reorder a tab, change only the "tabs" array below.

import { useEffect, useRef, useState } from "react";
import { useAppData } from "./data/AppData.js";
import { useAppExercises } from "./data/AppExercises.js";
import SwipeScreens from "./components/SwipeScreens.jsx";
import TabBar from "./components/TabBar.jsx";
import { writeLog } from "./logs/Log.js";
import FriendsScreen from "./screens/FriendsScreen.jsx";
import PlansScreen from "./screens/PlansScreen.jsx";
import ProgressScreen from "./screens/ProgressScreen.jsx";
import SettingsScreen from "./screens/SettingsScreen.jsx";
import WorkoutScreen from "./screens/WorkoutScreen.jsx";

// All the tabs, from left to right. The screens and the tab bar are both drawn
// from this array, so they always match.
//
//   title_key   key of the tab's name in src/texts/Text_pt.properties (and _en)
//   icon_name   its drawing, from src/components/Icon.jsx
//   Screen      the component with what the tab shows, from src/screens/
const tabs = [
  {
    title_key: "tab.workout",
    icon_name: "dumbbell",
    Screen: WorkoutScreen,
  },
  {
    title_key: "tab.plans",
    icon_name: "calendar",
    Screen: PlansScreen,
  },
  {
    title_key: "tab.progress",
    icon_name: "chart",
    Screen: ProgressScreen,
  },
  {
    title_key: "tab.friends",
    icon_name: "people",
    Screen: FriendsScreen,
  },
  {
    title_key: "tab.settings",
    icon_name: "sliders",
    Screen: SettingsScreen,
  },
];

export default function App() {
  // State: when it changes, React draws the app again by itself.
  const [active_tab_index, setActiveTabIndex] = useState(0); // 0 = first tab
  const language = useAppData((data) => data.language);
  useAppExercises(); // draws every screen again when a new list comes
  const screens_ref = useRef(null); // the <main> that scrolls sideways

  // For the logs: the tab where you stopped, not the ones that you only passed by
  useEffect(() => {
    const { title_key } = tabs[active_tab_index];
    const timer = setTimeout(() => writeLog("app: in view", { title_key }), 500);
    return () => clearTimeout(timer);
  }, [active_tab_index]);

  // openTab("tab.plans") slides to that screen. On the way, SwipeScreens updates
  // the active tab.
  function openTab(title_key) {
    const tab_index = tabs.findIndex((tab) => tab.title_key === title_key);
    const screens_element = screens_ref.current;
    screens_element.scrollTo({
      left: tab_index * screens_element.clientWidth,
      behavior: "smooth",
    });
  }

  return (
    <>
      <SwipeScreens
        tabs={tabs}
        active_tab_index={active_tab_index}
        language={language}
        screens_ref={screens_ref}
        onTabInView={setActiveTabIndex}
        onTabOpen={openTab}
      />
      <TabBar
        tabs={tabs}
        active_tab_index={active_tab_index}
        onTabTap={openTab}
      />
    </>
  );
}
