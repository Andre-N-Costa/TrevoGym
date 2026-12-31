// OneLineText.jsx: a text that always takes one line, whatever its size. If it does not fit,
// it ends in "..." with an arrow, and a tap shows the rest. Another tap hides it again.
//
//   Friday: Glutes, Hamstrings, Q...  >

import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";

export default function OneLineText({ text }) {
  const text_ref = useRef(null);
  const [is_cut, setIsCut] = useState(false); // true = it does not fit in one line
  const [is_open, setIsOpen] = useState(false);

  // Measures when it appears, when the text changes and when the screen turns. Not while it
  // is open: the text then has all the lines it needs, and never looks cut.
  useEffect(() => {
    if (is_open) return;
    const { current: element } = text_ref;
    const observer = new ResizeObserver(() =>
      setIsCut(element.scrollWidth > element.clientWidth),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [text, is_open]);

  return (
    <button
      className="one_line_text"
      type="button"
      aria-expanded={is_cut ? is_open : undefined}
      disabled={!is_cut}
      onClick={() => setIsOpen(!is_open)}
    >
      <span ref={text_ref}>{text}</span>
      {is_cut && <Icon name="chevron" />}
    </button>
  );
}
