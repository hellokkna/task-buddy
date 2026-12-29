// Shared parts: small helpers, the rail, the date pill, buttons, category discs, and the
// layers that cover the app (error banner, Delete dialog, Saving and Exporting covers).

// ---------- Helpers ----------

function createElement(tag, className, ...children) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.append(...children);
  return element;
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function readToken(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

// Milliseconds from a duration token. Movement tokens are 0 with reduced motion on.
function readTime(name) {
  const value = readToken(name);
  return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
}

// Plays an animation and resolves when its time is up. With a duration of 0 nothing moves.
// Leave out easingToken when the keyframes carry their own easing.
async function animate(element, keyframes, timeToken, easingToken) {
  const duration = readTime(timeToken);
  if (duration === 0) return;
  element.animate(keyframes, { duration, easing: easingToken ? readToken(easingToken) : "linear", fill: "both" });
  await wait(duration);
}

const fadeIn = (element, timeToken) =>
  animate(element, { opacity: [0, 1] }, timeToken, "--ease-appear");

const fadeOut = (element, timeToken) =>
  animate(element, { opacity: [1, 0] }, timeToken, "--ease-leave");

const popIn = (element, timeToken) =>
  animate(element, { opacity: [0, 1], transform: ["scale(0.8)", "scale(1)"] }, timeToken, "--ease-appear");

function createDecorativeImage(file, className) {
  const img = document.createElement("img");
  img.src = `assets/${file}`;
  img.alt = "";
  img.draggable = false;
  if (className) img.className = className;
  return img;
}

// ---------- Rail ----------

const RAIL_ITEMS = [
  { id: "wheel", name: "Home", icon: "icon-home.svg" },
  { id: "tasks", name: "All Tasks", icon: "icon-tasks.svg" },
  { id: "settings", name: "Settings", icon: "icon-settings.svg" },
];

// onSelect receives "wheel", "tasks" or "settings".
function createRail({ active, onSelect }) {
  const rail = document.createElement("nav");
  rail.className = "rail";
  rail.setAttribute("aria-label", "Screens");

  for (const item of RAIL_ITEMS) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rail-item";
    button.dataset.screen = item.id;
    button.setAttribute("aria-label", item.name);
    button.append(createDecorativeImage(item.icon));
    button.addEventListener("click", () => onSelect(item.id));
    rail.append(button);
  }

  setActiveRailItem(rail, active);
  return rail;
}

function setActiveRailItem(rail, active) {
  for (const button of rail.querySelectorAll(".rail-item")) {
    if (button.dataset.screen === active) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
}

// ---------- Date pill ----------

// Any number of pills can exist. They share one registration, so removed pills leave nothing behind.
function showDate(pill, date) {
  pill.dateTime = toISODate(date);
  pill.textContent = formatPillDate(date);
}

function refreshDatePills(date) {
  for (const pill of document.querySelectorAll(".date-pill")) showDate(pill, date);
}

function createDatePill() {
  const pill = document.createElement("time");
  pill.className = "date-pill";
  showDate(pill, new Date());
  onNewDay(refreshDatePills);
  return pill;
}

// ---------- SPIN and Add ----------

function createImageButton({ kind, name, file, onClick }) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `image-button image-button--${kind}`;
  button.setAttribute("aria-label", name);
  for (const state of ["default", "hover", "pressed", "disabled"]) {
    button.append(createDecorativeImage(`${file}-${state}.svg`, `on-${state}`));
  }
  button.addEventListener("click", onClick);
  return button;
}

function createSpinButton(onClick) {
  return createImageButton({ kind: "spin", name: "Spin the wheel", file: "button-spin", onClick });
}

function createAddButton(onClick) {
  return createImageButton({ kind: "add", name: "Add task", file: "icon-add", onClick });
}

// ---------- Text buttons and small icon buttons ----------

// tone is "normal", "secondary" or "error".
function createPrimaryButton(label, onClick, tone = "normal") {
  const button = createElement("button", `button button--${tone}`, label);
  button.type = "button";
  button.addEventListener("click", onClick);
  return button;
}

// A 40 px target around a 24 px icon.
function createIconButton(name, file, onClick) {
  const button = createElement("button", "icon-button", createDecorativeImage(file));
  button.type = "button";
  button.setAttribute("aria-label", name);
  button.addEventListener("click", onClick);
  return button;
}

function createCloseButton(name, onClick) {
  const button = createIconButton(name, "icon-close.svg", onClick);
  button.classList.add("close-button");
  return button;
}

// ---------- Category disc ----------

const CATEGORIES = {
  work: "Work",
  personal: "Personal",
  email: "Email",
  errand: "Errand",
  search: "Search",
  other: "Other",
};

// Small is the size in rows and in the category field; the wheel card uses the large one.
function createCategoryDisc(category, { small = false } = {}) {
  const disc = createElement("div", "category-disc", createDecorativeImage(`icon-${category}.svg`));
  disc.style.background = `var(--category-${category})`;
  disc.dataset.category = category;
  if (small) disc.classList.add("category-disc--small");
  return disc;
}

// ---------- Layers: everything that covers the app ----------

// Puts a layer over the app. Everything behind it is inert until it closes, Tab stays inside it,
// and focus returns to the control that opened it. The caller moves focus into the layer.
// Returns the function that closes the layer.
function openLayer(layer, { onEscape = () => {}, timeIn = "--time-cover" } = {}) {
  const app = document.getElementById("app");
  const returnFocusTo = document.activeElement;
  const behind = [...app.children].filter((element) => !element.inert);

  function onKeyDown(event) {
    if (layer.inert) return;           // another layer is on top
    if (event.key === "Escape") {
      event.preventDefault();
      onEscape();
    } else if (event.key === "Tab") {
      const controls = [...layer.querySelectorAll("button, input, textarea")].filter(
        (control) => !control.disabled && !control.closest("[inert]") && control.checkVisibility(),
      );
      event.preventDefault();
      if (controls.length === 0) return;
      const current = controls.indexOf(document.activeElement);
      const next = event.shiftKey ? (current > 0 ? current : controls.length) - 1 : current + 1;
      controls[next % controls.length].focus();
    }
  }

  for (const element of behind) element.inert = true;
  app.append(layer);
  document.addEventListener("keydown", onKeyDown);
  fadeIn(layer, timeIn);

  return function close(timeOut = "--time-cover") {
    layer.inert = true;                // a layer that is fading out cannot be pressed
    document.removeEventListener("keydown", onKeyDown);
    for (const element of behind) element.inert = false;
    if (returnFocusTo.isConnected) returnFocusTo.focus();
    fadeOut(layer, timeOut).then(() => layer.remove());
  };
}

// The white cover over the Add/Edit popup, with something on top of it.
function createPopupCover(...content) {
  return createElement("div", "overlay", createElement("div", "popup-veil"), ...content);
}

// Adds the words and the turning icon to a cover. The words are set later; see showWords.
function addProgress(layer) {
  const label = createElement("p", "saving-label text-heading");
  label.setAttribute("role", "status");
  layer.append(label, createDecorativeImage("icon-saving.svg", "saving-icon"));
  return { layer, label };
}

const createSavingCover = () => addProgress(createPopupCover());

// Covers the whole window, rail included.
const createExportingCover = () => addProgress(createElement("div", "overlay overlay--veil"));

// Screen readers announce a status only when its text arrives after it is on the page.
function showWords(label, words) {
  requestAnimationFrame(() => { label.textContent = words; });
}

// Runs an action that may take time. The Saving cover always shows and blocks everything behind
// it, for at least 0.5 seconds and until the action is done (D98).
async function runWithSavingCover(action) {
  const popup = document.querySelector("#app .popup");
  const { layer, label } = createSavingCover();
  const close = openLayer(layer);
  popup.setAttribute("aria-busy", "true");
  const minimum = wait(readTime("--wait-cover-min"));
  showWords(label, "Saving…");
  try {
    return await action();
  } finally {
    await minimum;
    popup.removeAttribute("aria-busy");
    close();
  }
}

// "Delete this task?" over the popup. Only Delete deletes; Cancel, Esc and a click outside cancel.
function createConfirmDialog({ onCancel, onDelete }) {
  const heading = createElement("h2", "text-heading", "Delete this task?");
  heading.id = "confirm-heading";
  const buttons = createElement(
    "div",
    "dialog-buttons",
    createPrimaryButton("Cancel", onCancel, "secondary"),
    createPrimaryButton("Delete", onDelete, "error"),
  );
  const dialog = createElement("div", "dialog", heading, buttons);
  dialog.setAttribute("role", "alertdialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", heading.id);
  return dialog;
}

function openConfirmDialog(onConfirm) {
  const dialog = createConfirmDialog({
    onCancel: () => close(),
    onDelete: () => {
      close();
      onConfirm();
    },
  });
  const layer = createPopupCover(dialog);
  layer.addEventListener("click", (event) => {
    if (!dialog.contains(event.target)) close();
  });
  const close = openLayer(layer, { onEscape: () => close() });
  dialog.querySelector("button").focus();
}

// ---------- Error banner ----------

function createErrorBanner({ message, onRetry, onClose }) {
  const text = createElement("p", "banner-message text-label", message);
  text.id = "banner-message";
  const banner = createElement(
    "div",
    "banner",
    createDecorativeImage("icon-error.svg"),
    text,
    createCloseButton("Close", onClose),
  );
  const group = createElement("div", "banner-group", banner, createPrimaryButton("Try again", onRetry, "error"));
  group.setAttribute("role", "alertdialog");
  group.setAttribute("aria-modal", "true");
  group.setAttribute("aria-labelledby", text.id);
  return group;
}

// Shows the banner over the scrim, or over the Add/Edit popup when overPopup is true.
// retry throws if it fails again; then the banner stays.
function showErrorBanner({ message, retry, onSuccess, overPopup = false }) {
  async function tryAgain() {
    if (layer.inert) return;           // already trying
    try {
      await retry();
    } catch (error) {
      console.error(error);
      return;
    }
    close();
    onSuccess();
  }

  const group = createErrorBanner({ message, onRetry: tryAgain, onClose: () => close() });
  const layer = overPopup ? createPopupCover(group) : createElement("div", "overlay overlay--scrim", group);
  layer.addEventListener("click", (event) => {
    if (!group.contains(event.target)) close();
  });
  const close = openLayer(layer, { onEscape: () => close() });
  group.querySelector(".button").focus();
}

// Runs an action that may throw. A failure shows the banner, whose Try again repeats it.
function attempt(message, action, onSuccess = () => {}) {
  try {
    action();
  } catch (error) {
    console.error(error);
    showErrorBanner({ message, retry: action, onSuccess });
    return;
  }
  onSuccess();
}
