// Account.js: your account, by email and password. It is optional: without one, the app
// works the same, with the data only in this phone.
//
//   create, sign in -> your data comes from the account. What you made without an account
//                      goes to it; what is of another account does not.
//   sign out        -> your data stays in the account, and leaves this phone
//   delete          -> your data leaves the account, and your phones
//
// While you are signed in, AppData.js has account: { id, email }, and OnlineData.js keeps
// the data the same in all your devices.

import { clearData, closeAccount, useAppData } from "../data/AppData.js";
import { writeLog, writeWarning } from "../logs/Log.js";
import { joinOnlineData, startSync, stopSync, syncData } from "./OnlineData.js";
import { callDatabase, supabase } from "./SupabaseProject.js";

// Called once, when the app opens
export function startAccount() {
  onAccountChange(useAppData.getState(), {});
  useAppData.subscribe(onAccountChange);
  supabase.auth.onAuthStateChange((event_name, session) => {
    const { account } = useAppData.getState();
    // The link of an email can be of another account
    const is_other = session && account && session.user.id !== account.id;
    if (event_name === "SIGNED_OUT" || is_other) onSessionEnd(session?.user.id);
  });
}

function onAccountChange({ account }, { account: old_account }) {
  if (account?.id === old_account?.id) return;
  if (account) startSync(account.id);
  else stopSync();
}

// The session also ends in another tab, or when the password changes in another device
async function onSessionEnd(new_id) {
  await useAppData.persist.rehydrate(); // the other tab may have changed the data
  const { account } = useAppData.getState();
  if (account && account.id !== new_id) closeAccount();
}

// Supabase gives { data, error }: this gives the data, or stops with the error
async function getData(answer) {
  const { data, error } = await answer;
  if (error) throw error;
  return data;
}

// Where the links of the emails open: this app, also when it is not at the start of the
// address (.../TrevoGym/). Supabase only accepts the ones in its "Redirect URLs".
const getAppAddress = () => window.location.origin + window.location.pathname;

export async function createAccount(email, password) {
  const { user, session } = await getData(
    supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: getAppAddress() },
    }),
  );
  // Only if "Confirm email" is on, in Supabase
  if (!session)
    throw Object.assign(new Error("no session"), {
      code: "email_not_confirmed",
    });
  await openAccount(user);
}

export async function signIn(email, password) {
  const { user } = await getData(
    supabase.auth.signInWithPassword({ email, password }),
  );
  await openAccount(user);
}

async function openAccount({ id, email }) {
  try {
    await joinOnlineData({ id, email });
  } catch (join_error) {
    await endSession(); // or it would be signed in without the data
    throw join_error;
  }
  writeLog("account: opened");
}

// "local" = only in this device
const endSession = () => supabase.auth.signOut({ scope: "local" });

// false: something is still to be sent, or there is no internet, so nothing was done
export async function leaveAccount() {
  if (!(await syncData())) {
    writeWarning("account: still open, there are changes to send");
    return false;
  }
  clearData();
  await endSession();
  writeLog("account: left");
  return true;
}

// The password is asked again before this
export async function deleteAccount(password) {
  const { email } = useAppData.getState().account;
  await getData(supabase.auth.signInWithPassword({ email, password }));
  await callDatabase("delete_my_account");
  clearData();
  await endSession();
  writeLog("account: deleted");
}

// The link of the email opens the app again (is_password_link, in SupabaseProject.js)
export async function sendNewPasswordEmail(email) {
  const redirectTo = getAppAddress();
  await getData(supabase.auth.resetPasswordForEmail(email, { redirectTo }));
  writeLog("account: password email asked");
}

export async function saveNewPassword(password) {
  const { user } = await getData(supabase.auth.updateUser({ password }));
  await openAccount(user);
}
