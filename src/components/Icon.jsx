// Icon.jsx: the simple line drawings of the app.
//
//   <Icon name="chart" />
//
// Each one is drawn in a square of 24 x 24: "M4 20" = go to x 4, y 20;
// "V13" = line up/down to y 13; "H20" = line sideways to x 20.
// The colour and the thickness of the lines are in Styles.css (.icon).

const icon_drawings = {
  // The bar in the middle, and two weights on each side
  dumbbell: <path d="M8 12 H16 M8 6 V18 M16 6 V18 M4 9 V15 M20 9 V15" />,
  // A sheet, the line below its top, and the two rings
  calendar: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10 H20 M8 3 V6 M16 3 V6" />
    </>
  ),
  // Three bars that grow, and the line below them
  chart: <path d="M4 20 H20 M7 16 V13 M12 16 V9 M17 16 V5" />,
  // An arrow to the right; it turns down when a FoldRow is open
  chevron: <path d="M9 6 L15 12 L9 18" />,
  // Two lines, each with a round button to slide
  sliders: (
    <>
      <path d="M4 8 H13 M18 8 H20 M4 16 H6 M11 16 H20" />
      <circle cx="15.5" cy="8" r="2.5" />
      <circle cx="8.5" cy="16" r="2.5" />
    </>
  ),
  // Two people: a head (circle) and shoulders (curve) each
  people: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 19 C3 12.5 15 12.5 15 19" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17.5 14.5 C20 14.5 21.5 16.5 21.5 19" />
    </>
  ),
};

export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      {icon_drawings[name]}
    </svg>
  );
}
