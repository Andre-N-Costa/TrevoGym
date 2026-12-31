// ErrorScreen.jsx: what you see in place of a part of the app that gave an error while
// it was drawn. Without it, React takes everything away and the app is blank.
//
//   <ErrorScreen> <WorkoutScreen /> </ErrorScreen>
//     no error -> shows the WorkoutScreen
//     an error -> writes it in the logs, and shows a message, "Start again"
//                 and "Send the logs"
//
// There is one around each screen (SwipeScreens.jsx), so the other tabs keep working, and
// one around the whole app (Main.jsx).
// It is a class because React has no function (hook) that catches these errors.

import { Component, useState } from "react";
import { writeError } from "../logs/Log.js";
import { sendLogs } from "../online/LogEmail.js";
import { getText } from "../texts/TextProperties.js";
import ScreenFrame from "./ScreenFrame.jsx";

export default class ErrorScreen extends Component {
  state = { has_error: false };

  // React calls these two when something inside gives an error
  static getDerivedStateFromError() {
    return { has_error: true };
  }

  componentDidCatch(error) {
    writeError("app: screen not drawn", error);
  }

  render() {
    if (!this.state.has_error) return this.props.children;
    return (
      <ScreenFrame title={getText("error.title")}>
        <section className="card settings_card" role="alert">
          <p>{getText("error.explanation")}</p>
          {/* Opens the app again. Your data is saved, so nothing is lost */}
          <button className="primary" type="button" onClick={() => window.location.reload()}>
            {getText("error.restart")}
          </button>
          <SendLogs />
        </section>
      </ScreenFrame>
    );
  }
}

function SendLogs() {
  const [message_key, setMessageKey] = useState(""); // "" = nothing to say yet
  const [is_sending, setIsSending] = useState(false);

  async function onSend() {
    setIsSending(true);
    setMessageKey(await sendLogs());
    setIsSending(false);
  }

  return (
    <>
      <p className="muted">{getText("error.logs_explanation")}</p>
      <button
        className="secondary"
        type="button"
        disabled={is_sending || message_key === "error.logs_sent"}
        onClick={onSend}
      >
        {getText(is_sending ? "error.logs_sending" : "error.logs_send")}
      </button>
      {message_key && <p role="status">{getText(message_key)}</p>}
    </>
  );
}
