// SwipeScreens.jsx: the screens side by side. Swipe left/right to change.
//
// Every time the screens move, it tells App which tab is in view.
// Another language (key) starts every screen again, so all the texts change.
// Every screen gets onTabOpen("tab.plans"), to send you to another tab, and is_in_view.
// An error in one of them shows ErrorScreen.jsx in its place, and the others keep working.
// The sliding and the stop on one whole screen are done by Styles.css (.screens).
// Each one draws its own top bar (ScreenFrame.jsx).

import ErrorScreen from "./ErrorScreen.jsx";

export default function SwipeScreens({
  tabs,
  active_tab_index,
  language,
  screens_ref,
  onTabInView,
  onTabOpen,
}) {
  // The tab in view = the one whose screen fills most of the space
  function onScreensScroll() {
    const screens_element = screens_ref.current;
    const tab_index = Math.round(
      screens_element.scrollLeft / screens_element.clientWidth,
    );
    onTabInView(tab_index);
  }

  return (
    <main className="screens" ref={screens_ref} onScroll={onScreensScroll}>
      {tabs.map((tab, tab_index) => (
        <section className="screen" key={tab.title_key}>
          <ErrorScreen>
            <tab.Screen
              key={language}
              is_in_view={tab_index === active_tab_index}
              onTabOpen={onTabOpen}
            />
          </ErrorScreen>
        </section>
      ))}
    </main>
  );
}
