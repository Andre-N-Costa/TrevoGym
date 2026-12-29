// AccountCard.jsx: the "Account" part of Settings.
//
//   without an account:  email and password, to sign in or to create one
//   signed in:           your email, sign out, delete the account
//   from the link in the email to choose another password: only the new password

import { useEffect, useState } from "react";
import {
  createAccount,
  deleteAccount,
  leaveAccount,
  saveNewPassword,
  sendNewPasswordEmail,
  signIn,
} from "../online/Account.js";
import { is_password_link, link_error } from "../online/SupabaseProject.js";
import { useAppData } from "../data/AppData.js";
import { writeWarning } from "../logs/Log.js";
import { getText } from "../texts/TextProperties.js";

// The errors of Supabase, and the text of each one (account.error_...)
// https://supabase.com/docs/guides/auth/debugging/error-codes
const error_names = {
  user_already_exists: "email_used",
  email_exists: "email_used",
  invalid_credentials: "wrong_password",
  validation_failed: "wrong_email",
  email_address_invalid: "wrong_email",
  weak_password: "weak_password",
  same_password: "same_password",
  email_not_confirmed: "not_confirmed",
  over_request_rate_limit: "too_many",
  over_email_send_rate_limit: "too_many",
  otp_expired: "old_link",
};

// The link of the email is only for one time. This is outside of the component, because
// another language starts it again.
let is_link_used = false;

// An error without a code never got to Supabase
function getErrorKey(code) {
  return `account.error_${code ? (error_names[code] ?? "other") : "no_connection"}`;
}

export default function AccountCard({ onTabOpen }) {
  const account = useAppData((data) => data.account);
  const [is_new_password, setIsNewPassword] = useState(is_password_link && !is_link_used);
  // "" = no message
  const [message_key, setMessageKey] = useState(link_error ? getErrorKey(link_error) : "");
  const [is_busy, setIsBusy] = useState(false); // true while Supabase answers

  // The link of the email opens the app here
  useEffect(() => {
    if (is_password_link || link_error) onTabOpen("tab.settings");
  }, []);

  // Does something with Supabase. It gives the key of the message to show, or nothing.
  async function run(action) {
    setMessageKey("");
    setIsBusy(true);
    try {
      setMessageKey((await action()) ?? "");
    } catch (account_error) {
      const { code, message } = account_error;
      writeWarning("account: refused", { code, reason: message });
      setMessageKey(getErrorKey(code));
    }
    setIsBusy(false);
  }

  function onNewPassword(password) {
    run(async () => {
      await saveNewPassword(password);
      is_link_used = true;
      setIsNewPassword(false);
      return "account.password_changed";
    });
  }

  function getContent() {
    if (is_new_password) return <NewPasswordForm is_busy={is_busy} onSave={onNewPassword} />;
    if (account) return <SignedIn email={account.email} is_busy={is_busy} run={run} />;
    return <SignInForm is_busy={is_busy} run={run} />;
  }

  return (
    <section className="card settings_card">
      <h2>{getText("account.title")}</h2>
      {getContent()}
      {message_key && <p role="status">{getText(message_key)}</p>}
    </section>
  );
}

// The same form signs in and creates an account
function SignInForm({ is_busy, run }) {
  const [is_new, setIsNew] = useState(false);
  const [email, setEmail] = useState("");

  function onSubmit(submit_event) {
    submit_event.preventDefault(); // or the page would open again
    const password = new FormData(submit_event.target).get("password");
    run(() => (is_new ? createAccount(email, password) : signIn(email, password)));
  }

  function onForgotten() {
    run(async () => {
      if (email === "") return "account.email_missing";
      await sendNewPasswordEmail(email);
      return "account.password_sent";
    });
  }

  return (
    <form className="account_form" onSubmit={onSubmit}>
      <p className="muted">{getText("account.explanation")}</p>
      <label>
        {getText("account.email")}
        <input
          type="email"
          autoComplete="username"
          value={email}
          onChange={(change_event) => setEmail(change_event.target.value)}
          required
        />
      </label>
      <PasswordField is_new={is_new} />
      <button className="primary" disabled={is_busy}>
        {getText(is_new ? "account.create" : "account.sign_in")}
      </button>
      <button className="secondary" type="button" onClick={() => setIsNew(!is_new)}>
        {getText(is_new ? "account.have_one" : "account.create")}
      </button>
      {!is_new && (
        <button className="secondary" type="button" disabled={is_busy} onClick={onForgotten}>
          {getText("account.forgotten")}
        </button>
      )}
    </form>
  );
}

function NewPasswordForm({ is_busy, onSave }) {
  function onSubmit(submit_event) {
    submit_event.preventDefault();
    onSave(new FormData(submit_event.target).get("password"));
  }

  return (
    <form className="account_form" onSubmit={onSubmit}>
      <p className="muted">{getText("account.choose_password")}</p>
      <PasswordField is_new={true} />
      <button className="primary" disabled={is_busy}>
        {getText("common.save")}
      </button>
    </form>
  );
}

function SignedIn({ email, is_busy, run }) {
  const unsent_count = useAppData((data) => Object.keys(data.unsent_changes).length);
  const [is_deleting, setIsDeleting] = useState(false);

  function onLeave() {
    if (!window.confirm(getText("account.leave_confirm"))) return;
    run(async () => ((await leaveAccount()) ? "" : "account.not_sent"));
  }

  function onDelete(submit_event) {
    submit_event.preventDefault();
    const password = new FormData(submit_event.target).get("password");
    if (!window.confirm(getText("account.delete_confirm"))) return;
    run(async () => {
      await deleteAccount(password);
      return "account.deleted";
    });
  }

  return (
    <>
      <p>{email}</p>
      <p className="muted">
        {unsent_count === 0
          ? getText("account.synced")
          : getText("account.unsent", unsent_count)}
      </p>
      <button className="secondary" type="button" disabled={is_busy} onClick={onLeave}>
        {getText("account.leave")}
      </button>
      {is_deleting ? (
        <form className="account_form" onSubmit={onDelete}>
          <PasswordField is_new={false} />
          <button className="danger" disabled={is_busy}>
            {getText("account.delete")}
          </button>
        </form>
      ) : (
        <button className="danger" type="button" onClick={() => setIsDeleting(true)}>
          {getText("account.delete")}
        </button>
      )}
    </>
  );
}

// autoComplete: tells the phone to offer the saved password, or to make a new one
function PasswordField({ is_new }) {
  return (
    <label>
      {getText(is_new ? "account.new_password" : "account.password")}
      <input
        name="password"
        type="password"
        autoComplete={is_new ? "new-password" : "current-password"}
        minLength={is_new ? 8 : undefined}
        required
      />
    </label>
  );
}
