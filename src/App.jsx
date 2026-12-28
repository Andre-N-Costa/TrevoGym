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
import EmptyScreen from "./components/EmptyScreen.jsx";
import SwipeScreens from "./components/SwipeScreens.jsx";
import TabBar from "./components/TabBar.jsx";
import TopBar from "./components/TopBar.jsx";
import PlansScreen from "./screens/PlansScreen.jsx";

// All the tabs, from left to right. The top bar, the screens and the
// tab bar are all drawn from this array, so they always match.
//
//   title_key   key of the tab's name in src/texts/Text_pt.properties (and _en)
//   icon_name   its drawing, from src/components/Icon.jsx
//   screen      what the tab shows (EmptyScreen until its step is built)
const tabs = [
  {
    title_key: "tab.workout",
    icon_name: "dumbbell",
    screen: <EmptyScreen message_key="workout.empty" />,
  },
  {
    title_key: "tab.plans",
    icon_name: "calendar",
    screen: <PlansScreen />,
  },
  {
    title_key: "tab.progress",
    icon_name: "chart",
    screen: <EmptyScreen message_key="progress.empty" />,
  },
  {
    title_key: "tab.friends",
    icon_name: "people",
    screen: <EmptyScreen message_key="friends.empty" />,
  },
];

export default function App() {
  // State: when it changes, React draws the app again by itself.
  const [active_tab_index, setActiveTabIndex] = useState(0); // 0 = first tab
  const screens_ref = useRef(null); // the <main> that scrolls sideways

  // Slides to a screen. On the way, SwipeScreens updates the active tab.
  function slideToTab(tab_index) {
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
        screens_ref={screens_ref}
        onTabInView={setActiveTabIndex}
      />
      <TabBar
        tabs={tabs}
        active_tab_index={active_tab_index}
        onTabTap={slideToTab}
      />
    </>
  );
}
