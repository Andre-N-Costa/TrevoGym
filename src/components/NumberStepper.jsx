// NumberStepper.jsx: a number with a - and a + button, from 1 to "highest".
// Each tap changes it by "step". The parent keeps the number.
//
//       Sets
//    -   3   +

import { getText } from "../texts/TextProperties.js";

export default function NumberStepper({ label, value, step = 1, highest = 99, onChange }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="muted">{label}</span>
      <button
        type="button"
        aria-label={getText("common.less")}
        disabled={value - step < 1}
        onClick={() => onChange(value - step)}
      >
        −
      </button>
      <strong>{value}</strong>
      <button
        type="button"
        aria-label={getText("common.more")}
        disabled={value + step > highest}
        onClick={() => onChange(value + step)}
      >
        +
      </button>
    </div>
  );
}
