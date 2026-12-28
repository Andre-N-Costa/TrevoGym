// App.jsx: the whole app. It keeps which tab is active and shows the
// top bar, the screens and the tab bar. Only the screens move.
//
//   tap a tab       -> screens slide there
//   screens move    -> active tab changes -> its button lights up
//                                         and the title at the top changes
//   (after a tap or with a swipe, it is the same)
//
// To add, remove or reorder a tab, change only the "tabs" array below.

import { useRef, useState } from "react";
import { useAppData } from "./AppData.js";
import SwipeScreens from "./components/SwipeScreens.jsx";
import TabBar from "./components/TabBar.jsx";
import TopBar from "./components/TopBar.jsx";
import FriendsScreen from "./screens/FriendsScreen.jsx";
import PlansScreen from "./screens/PlansScreen.jsx";
import ProgressScreen from "./screens/ProgressScreen.jsx";
import SettingsScreen from "./screens/SettingsScreen.jsx";
import WorkoutScreen from "./screens/WorkoutScreen.jsx";

// All the tabs, from left to right. The top bar, the screens and the
// tab bar are all drawn from this array, so they always match.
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
  const screens_ref = useRef(null); // the <main> that scrolls sideways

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
      <TopBar title_key={tabs[active_tab_index].title_key} />
      <SwipeScreens
        tabs={tabs}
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
