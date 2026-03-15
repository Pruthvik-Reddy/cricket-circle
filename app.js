const STORAGE_KEY = "cricket-circle-phase1";

const initialState = {
  sessionUserId: null,
  users: [],
  groups: [],
  memberships: [],
  matchRooms: [],
  selectedGroupId: null,
};

const state = loadState();

const elements = {
  authCard: document.querySelector("#auth-card"),
  appShell: document.querySelector("#app-shell"),
  signInForm: document.querySelector("#sign-in-form"),
  createGroupForm: document.querySelector("#create-group-form"),
  joinGroupForm: document.querySelector("#join-group-form"),
  matchRoomForm: document.querySelector("#match-room-form"),
  groupList: document.querySelector("#group-list"),
  memberList: document.querySelector("#member-list"),
  workspaceEmpty: document.querySelector("#workspace-empty"),
  workspaceContent: document.querySelector("#workspace-content"),
  groupTitle: document.querySelector("#group-title"),
  groupDescription: document.querySelector("#group-description"),
  inviteCodeValue: document.querySelector("#invite-code-value"),
  copyInviteButton: document.querySelector("#copy-invite-button"),
  profileName: document.querySelector("#profile-name"),
  profileEmail: document.querySelector("#profile-email"),
  signOutButton: document.querySelector("#sign-out-button"),
  upcomingRooms: document.querySelector("#upcoming-rooms"),
  liveRooms: document.querySelector("#live-rooms"),
  completedRooms: document.querySelector("#completed-rooms"),
  upcomingCount: document.querySelector("#upcoming-count"),
  liveCount: document.querySelector("#live-count"),
  completedCount: document.querySelector("#completed-count"),
  toast: document.querySelector("#toast"),
  groupItemTemplate: document.querySelector("#group-item-template"),
  memberTemplate: document.querySelector("#member-template"),
  roomCardTemplate: document.querySelector("#room-card-template"),
};

bindEvents();
seedDemoData();
render();

function bindEvents() {
  elements.signInForm.addEventListener("submit", handleSignIn);
  elements.createGroupForm.addEventListener("submit", handleCreateGroup);
  elements.joinGroupForm.addEventListener("submit", handleJoinGroup);
  elements.matchRoomForm.addEventListener("submit", handleCreateRoom);
  elements.signOutButton.addEventListener("click", handleSignOut);
  elements.copyInviteButton.addEventListener("click", copyInviteCode);
}

function handleSignIn(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const name = formData.get("name").toString().trim();
  const email = formData.get("email").toString().trim().toLowerCase();

  if (!name || !email) {
    showToast("Enter both a display name and email.");
    return;
  }

  let user = state.users.find((entry) => entry.email === email);
  if (!user) {
    user = {
      id: createId("user"),
      name,
      email,
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
  } else {
    user.name = name;
  }

  state.sessionUserId = user.id;
  state.selectedGroupId = getUserGroups(user.id)[0]?.groupId ?? null;
  persistState();
  event.currentTarget.reset();
  render();
  showToast(`Signed in as ${user.name}.`);
}

function handleSignOut() {
  state.sessionUserId = null;
  state.selectedGroupId = null;
  persistState();
  render();
  showToast("Signed out.");
}

function handleCreateGroup(event) {
  event.preventDefault();
  const currentUser = getCurrentUser();
  if (!currentUser) {
    showToast("Sign in before creating a group.");
    return;
  }

  const formData = new FormData(event.currentTarget);
  const groupName = formData.get("groupName").toString().trim();
  const groupDescription = formData.get("groupDescription").toString().trim();

  if (!groupName) {
    showToast("Add a group name.");
    return;
  }

  const groupId = createId("group");
  state.groups.unshift({
    id: groupId,
    name: groupName,
    description: groupDescription,
    inviteCode: generateInviteCode(),
    ownerId: currentUser.id,
    createdAt: new Date().toISOString(),
  });
  state.memberships.push({
    id: createId("membership"),
    groupId,
    userId: currentUser.id,
    joinedAt: new Date().toISOString(),
  });
  state.selectedGroupId = groupId;
  persistState();
  event.currentTarget.reset();
  render();
  showToast(`Created ${groupName}.`);
}

function handleJoinGroup(event) {
  event.preventDefault();
  const currentUser = getCurrentUser();
  if (!currentUser) {
    showToast("Sign in before joining a group.");
    return;
  }

  const formData = new FormData(event.currentTarget);
  const inviteCode = formData.get("inviteCode").toString().trim().toUpperCase();
  const group = state.groups.find((entry) => entry.inviteCode === inviteCode);

  if (!group) {
    showToast("That invite code was not found.");
    return;
  }

  const membership = state.memberships.find(
    (entry) => entry.groupId === group.id && entry.userId === currentUser.id,
  );

  if (!membership) {
    state.memberships.push({
      id: createId("membership"),
      groupId: group.id,
      userId: currentUser.id,
      joinedAt: new Date().toISOString(),
    });
  }

  state.selectedGroupId = group.id;
  persistState();
  event.currentTarget.reset();
  render();
  showToast(`Joined ${group.name}.`);
}

function handleCreateRoom(event) {
  event.preventDefault();
  const currentUser = getCurrentUser();
  const group = getSelectedGroup();
  if (!currentUser || !group) {
    showToast("Select a group before creating a match room.");
    return;
  }

  const formData = new FormData(event.currentTarget);
  const room = {
    id: createId("room"),
    groupId: group.id,
    createdBy: currentUser.id,
    teamA: formData.get("teamA").toString().trim(),
    teamB: formData.get("teamB").toString().trim(),
    format: formData.get("format").toString(),
    tournament: formData.get("tournament").toString().trim(),
    venue: formData.get("venue").toString().trim(),
    startTime: formData.get("startTime").toString(),
    status: formData.get("status").toString(),
    createdAt: new Date().toISOString(),
  };

  if (
    !room.teamA ||
    !room.teamB ||
    !room.tournament ||
    !room.venue ||
    !room.startTime
  ) {
    showToast("Fill in all match room details.");
    return;
  }

  state.matchRooms.unshift(room);
  persistState();
  event.currentTarget.reset();
  render();
  showToast(`Created room for ${room.teamA} vs ${room.teamB}.`);
}

function copyInviteCode() {
  const group = getSelectedGroup();
  if (!group) {
    return;
  }

  if (!navigator.clipboard) {
    showToast(`Invite code: ${group.inviteCode}`);
    return;
  }

  navigator.clipboard
    .writeText(group.inviteCode)
    .then(() => showToast("Invite code copied."))
    .catch(() => showToast(`Invite code: ${group.inviteCode}`));
}

function render() {
  const currentUser = getCurrentUser();
  const signedIn = Boolean(currentUser);

  elements.authCard.classList.toggle("hidden", signedIn);
  elements.appShell.classList.toggle("hidden", !signedIn);

  if (!signedIn) {
    return;
  }

  elements.profileName.textContent = currentUser.name;
  elements.profileEmail.textContent = currentUser.email;

  renderGroups();
  renderWorkspace();
}

function renderGroups() {
  const currentUser = getCurrentUser();
  const memberships = getUserGroups(currentUser.id);
  elements.groupList.innerHTML = "";

  if (!memberships.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No groups yet. Create one or join with an invite code.";
    elements.groupList.append(empty);
    return;
  }

  memberships.forEach((membership) => {
    const group = state.groups.find((entry) => entry.id === membership.groupId);
    if (!group) {
      return;
    }

    const fragment = elements.groupItemTemplate.content.cloneNode(true);
    const button = fragment.querySelector(".group-item");
    const name = fragment.querySelector(".group-item__name");
    const meta = fragment.querySelector(".group-item__meta");
    const members = getGroupMembers(group.id).length;

    button.classList.toggle("is-active", group.id === state.selectedGroupId);
    name.textContent = group.name;
    meta.textContent = `${members} member${members === 1 ? "" : "s"} | ${group.inviteCode}`;
    button.addEventListener("click", () => {
      state.selectedGroupId = group.id;
      persistState();
      render();
    });
    elements.groupList.append(fragment);
  });
}

function renderWorkspace() {
  const group = getSelectedGroup();
  const hasGroup = Boolean(group);

  elements.workspaceEmpty.classList.toggle("hidden", hasGroup);
  elements.workspaceContent.classList.toggle("hidden", !hasGroup);

  if (!hasGroup) {
    return;
  }

  elements.groupTitle.textContent = group.name;
  elements.groupDescription.textContent =
    group.description || "Private friend group for planning and following cricket matches together.";
  elements.inviteCodeValue.textContent = group.inviteCode;

  renderMembers(group.id);
  renderRooms(group.id);
}

function renderMembers(groupId) {
  elements.memberList.innerHTML = "";
  const members = getGroupMembers(groupId);

  members.forEach((member) => {
    const fragment = elements.memberTemplate.content.cloneNode(true);
    fragment.querySelector(".member-card__avatar").textContent = initialsFor(member.name);
    fragment.querySelector(".member-card__name").textContent = member.name;
    fragment.querySelector(".member-card__meta").textContent = member.email;
    elements.memberList.append(fragment);
  });
}

function renderRooms(groupId) {
  const rooms = state.matchRooms
    .filter((entry) => entry.groupId === groupId)
    .sort((left, right) => new Date(left.startTime) - new Date(right.startTime));

  const buckets = {
    upcoming: [],
    live: [],
    completed: [],
  };

  rooms.forEach((room) => {
    if (buckets[room.status]) {
      buckets[room.status].push(room);
    }
  });

  fillRoomList(elements.upcomingRooms, buckets.upcoming);
  fillRoomList(elements.liveRooms, buckets.live);
  fillRoomList(elements.completedRooms, buckets.completed);

  elements.upcomingCount.textContent = String(buckets.upcoming.length);
  elements.liveCount.textContent = String(buckets.live.length);
  elements.completedCount.textContent = String(buckets.completed.length);
}

function fillRoomList(container, rooms) {
  container.innerHTML = "";

  if (!rooms.length) {
    const empty = document.createElement("p");
    empty.className = "muted";
    empty.textContent = "No rooms here yet.";
    container.append(empty);
    return;
  }

  rooms.forEach((room) => {
    const fragment = elements.roomCardTemplate.content.cloneNode(true);
    fragment.querySelector(".room-card__format").textContent = room.format;
    fragment.querySelector(".room-card__title").textContent = `${room.teamA} vs ${room.teamB}`;
    fragment.querySelector(".room-card__details").textContent = `${room.venue} • ${labelForStatus(room.status)}`;
    fragment.querySelector(".room-card__time").textContent = formatDateTime(room.startTime);
    fragment.querySelector(".room-card__tournament").textContent = room.tournament;

    const select = fragment.querySelector(".room-card__status-select");
    select.value = room.status;
    select.addEventListener("change", (event) => {
      room.status = event.target.value;
      persistState();
      render();
      showToast(`Moved ${room.teamA} vs ${room.teamB} to ${labelForStatus(room.status)}.`);
    });

    container.append(fragment);
  });
}

function getCurrentUser() {
  return state.users.find((entry) => entry.id === state.sessionUserId) ?? null;
}

function getSelectedGroup() {
  return state.groups.find((entry) => entry.id === state.selectedGroupId) ?? null;
}

function getUserGroups(userId) {
  return state.memberships.filter((entry) => entry.userId === userId);
}

function getGroupMembers(groupId) {
  const memberIds = state.memberships
    .filter((entry) => entry.groupId === groupId)
    .map((entry) => entry.userId);
  return state.users.filter((entry) => memberIds.includes(entry.id));
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return cloneInitialState();
    }
    return { ...cloneInitialState(), ...JSON.parse(raw) };
  } catch (error) {
    console.error("Failed to load state", error);
    return cloneInitialState();
  }
}

function cloneInitialState() {
  return JSON.parse(JSON.stringify(initialState));
}

function seedDemoData() {
  if (state.groups.length || state.users.length) {
    return;
  }

  const ownerId = createId("user");
  const friendId = createId("user");
  const groupId = createId("group");

  state.users.push(
    { id: ownerId, name: "Aisha", email: "aisha@example.com", createdAt: new Date().toISOString() },
    { id: friendId, name: "Rohan", email: "rohan@example.com", createdAt: new Date().toISOString() },
  );

  state.groups.push({
    id: groupId,
    name: "Night Watchers",
    description: "Close friends following India matches and ICC knockout nights together.",
    inviteCode: "NIGHT6",
    ownerId,
    createdAt: new Date().toISOString(),
  });

  state.memberships.push(
    { id: createId("membership"), groupId, userId: ownerId, joinedAt: new Date().toISOString() },
    { id: createId("membership"), groupId, userId: friendId, joinedAt: new Date().toISOString() },
  );

  state.matchRooms.push(
    {
      id: createId("room"),
      groupId,
      createdBy: ownerId,
      teamA: "India",
      teamB: "Australia",
      format: "ODI",
      tournament: "Champions Trophy",
      venue: "Lahore",
      startTime: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().slice(0, 16),
      status: "upcoming",
      createdAt: new Date().toISOString(),
    },
    {
      id: createId("room"),
      groupId,
      createdBy: friendId,
      teamA: "England",
      teamB: "Pakistan",
      format: "T20",
      tournament: "Bilateral Series",
      venue: "Karachi",
      startTime: new Date(Date.now() - 1000 * 60 * 45).toISOString().slice(0, 16),
      status: "live",
      createdAt: new Date().toISOString(),
    },
  );

  persistState();
}

function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function generateInviteCode() {
  return Math.random().toString(36).slice(2, 8).toUpperCase();
}

function initialsFor(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function labelForStatus(status) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Time not set";
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

let toastTimer = null;
function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden");

  if (toastTimer) {
    window.clearTimeout(toastTimer);
  }

  toastTimer = window.setTimeout(() => {
    elements.toast.classList.add("hidden");
  }, 2200);
}
