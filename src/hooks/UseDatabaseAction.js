// UseDatabaseAction.js: to do things with the database: run(action), and what to show
// meanwhile (is_busy) and after it (message_key).

import { useState } from "react";
import { writeWarning } from "../logs/Log.js";

export default function useDatabaseAction() {
  const [message_key, setMessageKey] = useState(""); // "" = no message
  const [is_busy, setIsBusy] = useState(false); // true while the database answers

  // Does something with the database. It gives the key of the message to show, or nothing.
  async function run(action) {
    setMessageKey("");
    setIsBusy(true);
    try {
      setMessageKey((await action()) ?? "");
    } catch (friend_error) {
      const { code: error_code, message } = friend_error;
      writeWarning("friends: not done", { code: error_code, reason: message });
      // An error without a code never got to the database
      setMessageKey(error_code ? "account.error_other" : "account.error_no_connection");
    }
    setIsBusy(false);
  }

  return { run, message_key, setMessageKey, is_busy };
}
