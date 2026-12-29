// The Wheel screen: the disk with its six faces, the task card, and what the buttons do.

// ---------- Details: text, link or broken link ----------

// Details that are only a web address become a link (D21).
function getDetailsKind(details) {
  if (!/^(https?:\/\/|www\.)\S*$/i.test(details)) return { kind: "text" };
  try {
    const url = new URL(/^www\./i.test(details) ? `https://${details}` : details);
    if (/^[^.]+(\.[^.]+)+$/.test(url.hostname)) return { kind: "link", href: url.href };
  } catch {
    // Falls through: the address is malformed.
  }
  return { kind: "link-broken" };
}

function createCardDetails(details) {
  const text = details.trim();
  const { kind, href } = getDetailsKind(text);
  const box = createElement("div", "card-details");

  if (kind === "text") {
    box.append(createElement("p", "card-details-text", text));
  } else if (kind === "link") {
    const link = createElement("a", "card-link", text);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    box.append(link);
  } else {
    box.append(
      createElement("p", "card-link", text),
      createElement("p", "card-link-error", createDecorativeImage("icon-error.svg"), "Unable to open this link"),
    );
  }
  return box;
}

// ---------- Disk ----------

// An invisible button lies over the title and details and opens the task (D99). A link in the
// details lies above it, because a link cannot be inside a button.
function createTaskCard(task, onEdit) {
  const edit = createElement("button", "card-edit");
  edit.type = "button";
  edit.setAttribute("aria-label", `Edit task: ${task.title}`);
  edit.addEventListener("click", onEdit);

  const text = createElement(
    "div",
    "card-text",
    edit,
    createElement("h2", "card-title", task.title),
    createElement("p", "card-due", `Due ${formatShortDate(task.dueDate)}`),
  );
  if (task.details.trim()) text.append(createCardDetails(task.details));
  return createElement(
    "div",
    "card",
    createCategoryDisc(task.category),
    createElement("span", "visually-hidden", CATEGORIES[task.category]),
    text,
  );
}

const SPIN_TURNS = 4;   // (D97)

// The white disc appears over the record and its sheen turns under the label, which stays
// still. As the disc stops, everything on the white fades away (D83).
async function playSpin(white, sheen, mark) {
  await fadeIn(white, "--time-disc-in");
  const fadeStart = 1 - readTime("--time-mark-out") / readTime("--time-spin");
  const turn = { transform: ["rotate(0turn)", `rotate(${SPIN_TURNS}turn)`] };
  const fade = { opacity: [1, 1, 0], offset: [0, fadeStart, 1] };
  await Promise.all([
    animate(sheen, turn, "--time-spin", "--ease-spin"),
    animate(sheen, fade, "--time-spin"),
    animate(mark, fade, "--time-spin"),
  ]);
}

const LETTERING = {
  empty: "no-tasks.svg",
  complete: "task-complete.svg",
  "all-done": "all-done.svg",
};

// state is idle, spinning, landed, empty, complete or all-done.
function createDiskFace(state, { task, onPutBack, onEdit } = {}) {
  const face = createElement("div", "disk-face");
  const white = createElement("div", "disk-white");
  const label = createElement("div", "disk-label");
  const hole = createElement("div", "disk-hole");
  const lettering = () => createDecorativeImage(LETTERING[state], `disk-lettering disk-lettering--${state}`);

  if (state === "idle") face.append(label, hole);
  if (state === "spinning") {
    white.append(createElement("div", "disk-sheen"));
    face.append(white, createElement("div", "disk-mark", label, hole));
  }
  if (state === "empty") face.append(hole, lettering());
  if (state === "complete" || state === "all-done") {
    face.append(white, createElement("div", "disk-group", label, hole, lettering()));
  }
  if (state === "landed") {
    const group = createElement("div", "disk-group", createTaskCard(task, onEdit), createCloseButton("Put task back", onPutBack));
    face.append(white, group);
  }
  return face;
}

function createWheelDisk({ onPutBack, onEdit } = {}) {
  const element = createElement("div", "wheel-disk");
  let current = null;

  // Shows a face. The promise resolves when its animation has ended.
  async function show(state, { task, animated = false } = {}) {
    const previous = current;
    current = createDiskFace(state, { task, onPutBack, onEdit });

    if (animated && (state === "idle" || state === "all-done")) {
      // Cross-fade: the new face lies under the old one, which fades away.
      previous.inert = true;
      previous.before(current);
      await fadeOut(previous, "--time-card-out");
      previous.remove();
      return;
    }

    element.replaceChildren(current);
    if (!animated) return;
    if (state === "spinning") {
      await playSpin(...current.querySelectorAll(".disk-white, .disk-sheen, .disk-mark"));
    } else {
      await popIn(current.querySelector(".disk-group"), "--time-card-in");
    }
  }

  return { element, show };
}

function createHint() {
  const steps = createElement(
    "ol",
    "",
    createElement("li", "", "Click SPIN to pick a task"),
    createElement("li", "", "Complete your task!"),
  );
  return createElement("div", "hint", createDecorativeImage("hint-arrow.svg"), steps);
}

// ---------- Screen ----------

const WHEEL_MESSAGES = {
  empty: "No tasks here. Add task to spin",
  complete: "Task complete!",
  "all-done": "All clear. Congrats!",
};

function createWheelScreen(screen, { onAdd, onEdit }) {
  const stars = createStars("wheel");
  const disk = createWheelDisk({ onPutBack: putBack, onEdit: editOpenTask });
  const spinButton = createSpinButton(spin);
  const completeButton = createPrimaryButton("Complete", complete);
  const addButton = createAddButton(onAdd);
  const controls = createElement("div", "wheel-controls", spinButton, completeButton, addButton);
  const hint = createHint();
  const message = createElement("p", "visually-hidden");
  message.setAttribute("role", "status");
  let openTask = null;

  completeButton.setAttribute("aria-describedby", "open-task-title");
  screen.append(stars, createElement("h1", "visually-hidden", "Wheel"), disk.element, controls, hint, message);

  function show(state, { task = null, animated = false } = {}) {
    const wasLanded = controls.dataset.state === "landed";
    openTask = task;
    controls.dataset.state = state;
    spinButton.hidden = state === "landed";
    spinButton.disabled = state !== "idle";
    addButton.disabled = state === "spinning" || state === "complete";
    completeButton.hidden = state !== "landed";
    hint.hidden = !(state === "idle" && store.loaded && !store.state.hasSpun);
    message.textContent = WHEEL_MESSAGES[state] || "";

    const shown = disk.show(state, { task, animated });
    if (state === "landed") disk.element.querySelector(".card-title").id = "open-task-title";
    if (animated && state === "landed") popIn(completeButton, "--time-card-in");
    if (animated && state === "idle" && wasLanded) fadeAwayComplete();
    return shown;
  }

  // A picture of Complete fades out on top of SPIN, which is already usable.
  function fadeAwayComplete() {
    const ghost = createPrimaryButton("Complete", () => {});
    ghost.classList.add("wheel-ghost");
    ghost.inert = true;
    controls.append(ghost);
    fadeOut(ghost, "--time-card-out").then(() => ghost.remove());
  }

  // The face that matches what is saved.
  function showSaved({ animated = false } = {}) {
    const { tasks, openTaskId, allDone } = store.state;
    const task = store.findTask(openTaskId);
    if (task) return show("landed", { task, animated });
    if (tasks.length > 0 || !store.loaded) return show("idle", { animated });
    return show(allDone ? "all-done" : "empty", { animated });
  }

  // When a pressed button goes away, keyboard focus moves on, unless the user has moved it.
  function passFocus(from, to) {
    const active = document.activeElement;
    if (!active || active === document.body || active === from) to.focus();
  }

  function load() {
    attempt("Unable to load your tasks.", () => store.load(), () => showSaved());
  }

  async function spin() {
    if (!store.loaded) {
      load();
      return;
    }
    const hadFocus = document.activeElement === spinButton;
    const { tasks } = store.state;
    const { id } = tasks[Math.floor(Math.random() * tasks.length)];

    await show("spinning", { animated: true });
    const task = store.findTask(id);
    if (!task) {
      showSaved();
      return;
    }
    show("landed", { task, animated: true });
    if (hadFocus) passFocus(spinButton, completeButton);
    attempt("Unable to save task.", () => store.save({ openTaskId: id, hasSpun: true }));
  }

  function editOpenTask(event) {
    event.currentTarget.focus();       // Safari does not focus a clicked button; the popup returns focus here
    onEdit(openTask);
  }

  function putBack(event) {
    const from = event.currentTarget;
    const hadFocus = document.activeElement === from;
    attempt(
      "Unable to save task.",
      () => store.save({ openTaskId: null, hasSpun: true }),
      () => {
        showSaved({ animated: true });
        if (hadFocus) passFocus(from, spinButton);
      },
    );
  }

  function complete() {
    const hadFocus = document.activeElement === completeButton;
    const tasks = store.state.tasks.filter((task) => task.id !== openTask.id);
    attempt(
      "Unable to save task.",
      () => store.save({ tasks, openTaskId: null, hasSpun: true, allDone: tasks.length === 0 }),
      () => celebrate(hadFocus),
    );
  }

  async function celebrate(hadFocus) {
    shakeStars(stars);
    await show("complete", { animated: true });
    await wait(readTime("--wait-complete"));
    showSaved({ animated: true });
    if (hadFocus) passFocus(completeButton, spinButton.disabled ? addButton : spinButton);
  }

  // Shows changes made elsewhere. A spin or Task complete in progress reads them when it ends.
  // Focus on the card moves to its new version, or on if the task is gone.
  function refresh() {
    if (["spinning", "complete"].includes(controls.dataset.state)) return;
    const hadFocus = document.activeElement?.matches(".card-edit");
    showSaved();
    if (hadFocus) (disk.element.querySelector(".card-edit") || (spinButton.disabled ? addButton : spinButton)).focus();
  }

  showSaved();
  return { load, refresh };
}
