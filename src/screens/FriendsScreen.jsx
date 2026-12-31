// FriendsScreen.jsx: the "Friends" screen. It needs an account and internet.
//
//   [ Your username ]  choose it, or change it. First of all, because you need one
//   [ Add a friend ]   the username of that person
//   Requests           the ones you received: accept or refuse
//   Your friends       remove
//   Sent requests      the ones that wait for an answer: cancel
//
// The list is updated every time this screen comes into view.

import { useEffect, useState } from "react";
import ScreenFrame from "../components/ScreenFrame.jsx";
import { useAppData } from "../data/AppData.js";
import { writeWarning } from "../logs/Log.js";
import {
  acceptFriend,
  addFriend,
  removeFriend,
  saveUsername,
  updateFriends,
  useFriends,
} from "../online/Friends.js";
import { getText } from "../texts/TextProperties.js";

export default function FriendsScreen({ is_in_view, onTabOpen }) {
  const account = useAppData((data) => data.account);

  return (
    <ScreenFrame title={getText("tab.friends")}>
      {account ? (
        <Friends key={account.id} is_in_view={is_in_view} />
      ) : (
        <section className="card settings_card">
          <p className="muted">{getText("friends.no_account")}</p>
          <button className="primary" type="button" onClick={() => onTabOpen("tab.settings")}>
            {getText("friends.open_settings")}
          </button>
        </section>
      )}
    </ScreenFrame>
  );
}

// To do things with the database: run(action), and what to show meanwhile and after it
function useDatabaseAction() {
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

function Friends({ is_in_view }) {
  const friend_data = useFriends(); // null = not known yet
  const [friend_name, setFriendName] = useState(""); // of who you want to add
  const { run, message_key, is_busy } = useDatabaseAction();
  const username = friend_data?.username;
  const friends = friend_data?.friends ?? [];

  useEffect(() => {
    if (!is_in_view) return;
    const update = () => document.visibilityState === "visible" && run(updateFriends);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, [is_in_view]);

  function onAdd(submit_event) {
    submit_event.preventDefault(); // or the page would open again
    run(async () => {
      const result = await addFriend(friend_name);
      if (result === "sent" || result === "friend") setFriendName("");
      return `friends.add_${result}`;
    });
  }

  function onRemove({ id, username: name }) {
    if (!window.confirm(getText("friends.remove_confirm", name))) return;
    run(() => removeFriend(id));
  }

  const makeList = (state, makeButtons) => (
    <FriendList
      title={getText(`friends.title_${state}`)}
      friends={friends.filter((friend) => friend.state === state)}
      makeButtons={makeButtons}
    />
  );
  const makeButton = (text_key, onTap) => (
    <button className="link" type="button" disabled={is_busy} onClick={onTap}>
      {getText(text_key)}
    </button>
  );

  return (
    <>
      {friend_data && <UsernameCard username={username} />}
      {username && (
        <form className="card settings_card friend_form" onSubmit={onAdd}>
          <h2>{getText("friends.add")}</h2>
          <UsernameField
            label={getText("friends.friend_username")}
            value={friend_name}
            onChange={setFriendName}
          />
          <button className="primary" disabled={is_busy}>
            {getText("friends.send")}
          </button>
        </form>
      )}
      {message_key && <p role="status">{getText(message_key)}</p>}

      {username && friends.length === 0 && <p className="muted">{getText("friends.empty")}</p>}
      {makeList("received", ({ id }) => (
        <>
          {makeButton("friends.accept", () => run(() => acceptFriend(id)))}
          {makeButton("friends.refuse", () => run(() => removeFriend(id)))}
        </>
      ))}
      {makeList("friend", (friend) => makeButton("friends.remove", () => onRemove(friend)))}
      {makeList("sent", ({ id }) =>
        makeButton("common.cancel", () => run(() => removeFriend(id))),
      )}
    </>
  );
}

// Your username, with a button to change it. Without one, it opens ready to write.
function UsernameCard({ username }) {
  const [new_name, setNewName] = useState(username ? null : ""); // null = not changing it
  const { run, message_key, setMessageKey, is_busy } = useDatabaseAction();

  // Opens the field with your username, or closes it (null)
  function changeField(name) {
    setNewName(name);
    setMessageKey("");
  }

  function onSave(submit_event) {
    submit_event.preventDefault();
    run(async () => {
      const result = await saveUsername(new_name);
      if (result === "saved") setNewName(null);
      return `friends.username_${result}`;
    });
  }

  return (
    <section className="card settings_card">
      <h2>{getText("friends.username")}</h2>
      {new_name === null ? (
        <div className="row friend">
          <strong className="row_main username">{username}</strong>
          <button className="link" type="button" onClick={() => changeField(username)}>
            {getText("friends.username_change")}
          </button>
        </div>
      ) : (
        <form className="friend_form" onSubmit={onSave}>
          <UsernameField
            label={getText("friends.username_rules")}
            value={new_name}
            onChange={setNewName}
          />
          <button className="primary" disabled={is_busy}>
            {getText("common.save")}
          </button>
          {username && (
            <button className="secondary" type="button" onClick={() => changeField(null)}>
              {getText("common.cancel")}
            </button>
          )}
        </form>
      )}
      {message_key && <p role="status">{getText(message_key)}</p>}
    </section>
  );
}

function UsernameField({ label, value, onChange }) {
  return (
    <label>
      {label}
      <input
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={value}
        onChange={(change_event) => onChange(change_event.target.value)}
        required
      />
    </label>
  );
}

function FriendList({ title, friends, makeButtons }) {
  if (friends.length === 0) return null;
  return (
    <>
      <h2>{title}</h2>
      <ul className="card list">
        {friends.map((friend) => (
          <li className="row friend" key={friend.id}>
            <span className="row_main">{friend.username ?? getText("friends.no_username")}</span>
            {makeButtons(friend)}
          </li>
        ))}
      </ul>
    </>
  );
}
