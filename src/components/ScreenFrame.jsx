// ScreenFrame.jsx: what every screen has: the coloured bar at the top, always in
// place, and below it the part that scrolls.
//
//   title      in big letters
//   subtitle   a text or a component below the title (optional)
//   action     what is on the right: a button or a number (optional)
//   children   what scrolls

export default function ScreenFrame({ title, subtitle, action, children }) {
  return (
    <>
      <header className="top_bar">
        <div className="top_bar_main">
          <h1>{title}</h1>
          {subtitle && <div className="subtitle">{subtitle}</div>}
        </div>
        {action}
      </header>
      <div className="screen_body">{children}</div>
    </>
  );
}
