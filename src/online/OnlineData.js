// OnlineData.js: keeps your data the same in this phone and in your account.
//
//   you change something -> AppData.js puts it in unsent_changes -> sendChanges
//   another device sends something -> it tells this one -> receiveData -> the screens
//
// The phone always has everything, and unsent_changes is saved with it: without internet,
// or with the app closed, nothing is lost, and it is sent the next time.

import {
  clearData,
  confirmSent,
  loadOnlineData,
  useAppData,
} from "../data/AppData.js";
import { getMissingItems } from "../data/DataChanges.js";
import { writeLog, writeWarning } from "../logs/Log.js";
import { callDatabase, supabase } from "./SupabaseProject.js";

let channel = null; // where your devices tell each other that something changed
let stopFunctions = []; // what to call to stop
let has_news = false; // true = something was sent, and the other devices do not know yet
let waiting_sync = null; // the syncData that is waiting for its turn

// When you sign in. What is in this phone, but not in the account, is one of these:
//   made without an account    goes to this account
//   of this account            only what was not sent yet goes
//   of another account         leaves the phone: two accounts are never mixed
export async function joinOnlineData(account) {
  const online_data = await callDatabase("get_my_data");
  if (!online_data) throw new Error("this account has no line in the table users");
  const data = useAppData.getState();
  const owner_id = data.account?.id ?? data.closed_account_id;
  let { unsent_changes } = data;
  if (!owner_id) unsent_changes = getMissingItems(online_data, data);
  else if (owner_id !== account.id) unsent_changes = {};
  loadOnlineData(online_data, { account, unsent_changes, closed_account_id: null });
}

export function startSync(account_id) {
  stopSync();
  let is_ready = false; // true after the first answer of the channel, good or bad
  channel = supabase
    .channel(`user:${account_id}`, { config: { private: true } })
    .on("broadcast", { event: "changed" }, syncData);
  // Also every time the channel connects again
  const onStatus = (status) => {
    if (status === "SUBSCRIBED" || !is_ready) syncData();
    is_ready = true;
  };
  // The channel is private: setAuth waits for the session, which says who you are
  const new_channel = channel;
  supabase.realtime.setAuth().then(() => {
    if (new_channel === channel) new_channel.subscribe(onStatus);
  });
  const onVisible = () => document.visibilityState === "visible" && syncData();
  document.addEventListener("visibilitychange", onVisible);
  window.addEventListener("online", syncData);
  // The session lasts one hour. If it ended without internet, nothing works until Supabase
  // renews it, up to a minute after the internet is back. setTimeout: Supabase asks for it.
  const { data: auth_listener } = supabase.auth.onAuthStateChange((event_name) => {
    if (event_name === "TOKEN_REFRESHED") setTimeout(syncData);
  });
  stopFunctions = [
    () => supabase.removeChannel(new_channel),
    () => document.removeEventListener("visibilitychange", onVisible),
    () => window.removeEventListener("online", syncData),
    () => auth_listener.subscription.unsubscribe(),
    useAppData.subscribe((data, old_data) => {
      if (is_ready && data.unsent_changes !== old_data.unsent_changes) waitForTurn(sendChanges);
    }),
  ];
}

export function stopSync() {
  stopFunctions.forEach((stop) => stop());
  stopFunctions = [];
  channel = null;
}

// Sends what is to be sent, and then gets what is in the account.
// true = done, and nothing is left to send.
export function syncData() {
  // If one is already waiting, it does the same
  waiting_sync ??= waitForTurn(async () => {
    waiting_sync = null;
    await sendChanges();
    tellOtherDevices();
    await receiveData();
  });
  return waiting_sync;
}

// One at a time, also with the app open in two tabs. If it fails (no internet), the
// changes stay in unsent_changes, for the next time.
function waitForTurn(doWork) {
  return navigator.locks.request("trevogym-online", async () => {
    try {
      await doWork();
    } catch (online_error) {
      writeWarning("online: not done", { reason: online_error.message });
      return false;
    }
    return Object.keys(useAppData.getState().unsent_changes).length === 0;
  });
}

// Never sends or gets data with the session of another account
async function checkSession() {
  const { data } = await supabase.auth.getSession();
  const session_id = data.session?.user.id;
  if (!session_id || session_id !== useAppData.getState().account?.id) {
    throw new Error("no session of this account");
  }
}

async function sendChanges() {
  await checkSession();
  const { unsent_changes } = useAppData.getState();
  const changes = Object.values(unsent_changes);
  if (changes.length === 0) return;
  const getItems = (table, is_removed) =>
    changes
      .filter((change) => change.table === table && Boolean(change.is_removed) === is_removed)
      .map(({ item }) => item);
  await callDatabase("save_my_data", {
    changes: {
      own_exercises: [
        ...getItems("own_exercises", false),
        // Never taken out of the database, because another device may have sets of it
        ...getItems("own_exercises", true).map((item) => ({ ...item, isDeleted: true })),
      ],
      plan_days: [
        ...getItems("plan_days", false),
        ...getItems("plan_days", true).map(({ day }) => ({ day, exercises: [] })),
      ],
      saved_sets: getItems("workout_sets", false),
      removed_sets: getItems("workout_sets", true),
    },
  });
  confirmSent(unsent_changes);
  writeLog("online: sent", { items: changes.length });
  has_news = true;
  tellOtherDevices();
}

// If the channel is not open yet, it is told when it opens (syncData)
function tellOtherDevices() {
  if (!has_news || channel?.state !== "joined") return;
  channel.send({ type: "broadcast", event: "changed" });
  has_news = false;
}

async function receiveData() {
  if (!useAppData.getState().account) return; // signed out while it was waiting
  const online_data = await callDatabase("get_my_data");
  if (online_data) return loadOnlineData(online_data);
  clearData(); // deleted in another device
}
