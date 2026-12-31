// FriendsScreen.jsx: the "Friends" screen. It needs an account and internet.
//
//   [ Your username ]  choose it, or change it. First of all, because you need one
//   [ Add a friend ]   the username of that person
//   Requests           the ones you received: accept or refuse
//   Your friends       tap the name to see the highlights (FriendProgress.jsx), or remove
//   Sent requests      the ones that wait for an answer: cancel
//
// The list is updated every time this screen comes into view.

import { useEffect, useState } from "react";
import FriendProgress from "../components/FriendProgress.jsx";
import Icon from "../components/Icon.jsx";
import ScreenFrame from "../components/ScreenFrame.jsx";
import { useAppData } from "../data/AppData.js";
import useDatabaseAction from "../hooks/UseDatabaseAction.js";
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

  if (account) return <Friends key={account.id} is_in_view={is_in_view} />;
  return (
    <ScreenFrame title={getText("tab.friends")}>
      <section className="card settings_card">
        <p className="muted">{getText("friends.no_account")}</p>
        <button className="primary" type="button" onClick={() => onTabOpen("tab.settings")}>
          {getText("friends.open_settings")}
        </button>
      </section>
    </ScreenFrame>
  );
}

function Friends({ is_in_view }) {
  const friend_data = useFriends(); // null = not known yet
  const [friend_name, setFriendName] = useState(""); // of who you want to add
  const [open_id, setOpenId] = useState(null); // the friend whose page is open
  const { run, message_key, is_busy } = useDatabaseAction();
  const username = friend_data?.username;
  const friends = friend_data?.friends ?? [];
  // If you are not friends any more, the page closes by itself
  const open_friend = friends.find(({ id, state }) => id === open_id && state === "friend");

  useEffect(() => {
    if (!is_in_view) {
      setOpenId(null); // another tab is open: next time, this one starts on the list
      return;
    }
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

  if (open_friend) return <FriendProgress friend={open_friend} onClose={() => setOpenId(null)} />;

  const makeList = (state, makeButtons, onNameTap) => (
    <FriendList
      title={getText(`friends.title_${state}`)}
      friends={friends.filter((friend) => friend.state === state)}
      makeButtons={makeButtons}
      onNameTap={onNameTap}
    />
  );
  const makeButton = (text_key, onTap) => (
    <button className="link" type="button" disabled={is_busy} onClick={onTap}>
      {getText(text_key)}
    </button>
  );

  return (
    <ScreenFrame title={getText("tab.friends")}>
      {friend_data && <UsernameCard username={username} />}
      {username && (
        <form className="card settings_card friend_form" onSubmit={onAdd}>
          <h2>{getText("friends.add")}</h2>
          <p className="muted">{getText("friends.privacy")}</p>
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
      {makeList(
        "friend",
        (friend) => makeButton("friends.remove", () => onRemove(friend)),
        (friend) => setOpenId(friend.id),
      )}
      {makeList("sent", ({ id }) =>
        makeButton("common.cancel", () => run(() => removeFriend(id))),
      )}
    </ScreenFrame>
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

// onNameTap: only for who is already a friend. Without it, the name is just a text.
function FriendList({ title, friends, makeButtons, onNameTap }) {
  if (friends.length === 0) return null;
  return (
    <>
      <h2>{title}</h2>
      <ul className="card list">
        {friends.map((friend) => (
          <li className="row friend" key={friend.id}>
            <FriendName friend={friend} onNameTap={onNameTap} />
            {makeButtons(friend)}
          </li>
        ))}
      </ul>
    </>
  );
}

function FriendName({ friend, onNameTap }) {
  const name = friend.username ?? getText("friends.no_username");
  if (!onNameTap) return <span className="row_main">{name}</span>;
  return (
    <button
      className="friend_name"
      type="button"
      aria-label={getText("friends.see_progress", name)}
      onClick={() => onNameTap(friend)}
    >
      <span>{name}</span>
      <Icon name="chevron" />
    </button>
  );
}
