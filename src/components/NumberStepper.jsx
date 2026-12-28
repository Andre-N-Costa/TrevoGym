// NumberStepper.jsx: a number with a - and a + button, from 1 to 99.
// The parent keeps the number.
//
//       Sets
//    -   3   +

import { getText } from "../TextProperties.js";

export default function NumberStepper({ label, value, onChange }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="muted">{label}</span>
      <button
        type="button"
        aria-label={getText("common.less")}
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
      >
        −
      </button>
      <strong>{value}</strong>
      <button
        type="button"
        aria-label={getText("common.more")}
        disabled={value >= 99}
        onClick={() => onChange(value + 1)}
      >
        +
      </button>
    </div>
  );
}
