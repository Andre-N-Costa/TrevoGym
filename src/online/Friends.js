// Friends.js: your username, your friends, and the requests that wait for an answer
// (database/Friends.sql). They are not saved in the phone: they only appear with internet.
//
//   your username: "Trevo", which your friends write to add you (null = not chosen yet)
//   one friend: { id: "...", username: "Bruno", state: "friend" }
//     state: "received" = waits for your answer, "sent" = waits for theirs

import { create } from "zustand";
import { useAppData } from "../data/AppData.js";
import { writeLog } from "../logs/Log.js";
import { callDatabase } from "./SupabaseProject.js";

// account_id: whose friends they are, so the ones of an account are never shown in another
const useFriendData = create(() => ({ account_id: null }));

// In a component: { username, friends } of the account that is open, or null = not known yet
export function useFriends() {
  const account_id = useAppData((data) => data.account?.id);
  const friend_data = useFriendData();
  return friend_data.account_id === account_id ? friend_data : null;
}

export async function updateFriends() {
  const account_id = useAppData.getState().account.id;
  const online_friends = await callDatabase("get_friends");
  useFriendData.setState({ account_id, ...online_friends });
}

// Gives { plan_exercises, own_exercises, workout_sets } of a friend, or null if you are not
// friends any more
export function getFriendData(id) {
  return callDatabase("get_friend_data", { friend_id: id });
}

// Gives "saved", "taken" (another person has it) or "invalid"
export async function saveUsername(username) {
  const result = await callDatabase("set_username", { new_name: username });
  writeLog("friends: username", { result });
  await updateFriends();
  return result;
}

// Gives "sent", "friend" (that person had already asked you), "yourself" or "not_found"
export async function addFriend(username) {
  const result = await callDatabase("add_friend", { friend_name: username });
  writeLog("friends: request", { result });
  await updateFriends();
  return result;
}

export async function acceptFriend(id) {
  await callDatabase("accept_friend", { friend_id: id });
  writeLog("friends: accepted");
  await updateFriends();
}

export async function removeFriend(id) {
  await callDatabase("remove_friend", { friend_id: id });
  writeLog("friends: removed");
  await updateFriends();
}
