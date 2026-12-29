// UseToday.js: today's date, as saved in the data ("2026-12-28").
// The phone keeps the app open for days, so it is checked again
// every time you come back to it.

import { useEffect, useState } from "react";
import { getDateKey } from "../texts/TextFormat.js";

export default function useToday() {
  const [today, setToday] = useState(() => getDateKey(new Date()));

  useEffect(() => {
    const checkToday = () => setToday(getDateKey(new Date()));
    document.addEventListener("visibilitychange", checkToday);
    return () => document.removeEventListener("visibilitychange", checkToday);
  }, []);

  return today;
}
