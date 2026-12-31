// Starts the app and switches screens.

const app = document.getElementById("app");
const screens = {
  wheel: document.getElementById("screen-wheel"),
  tasks: document.getElementById("screen-tasks"),
  settings: document.getElementById("screen-settings"),
};
let currentScreen = "wheel";

// The largest scale at which the whole app fits the window (D103). See #app in base.css.
function fitToWindow() {
  const scale = Math.min(
    window.innerWidth / parseFloat(readToken("--app-width")),
    window.innerHeight / parseFloat(readToken("--app-height")),
  );
  document.documentElement.style.setProperty("--app-scale", scale);
}

fitToWindow();
window.addEventListener("resize", fitToWindow);

const rail = createRail({ active: currentScreen, onSelect: showScreen });

async function showScreen(name) {
  if (name === currentScreen) return;
  const leaving = screens[currentScreen];
  const entering = screens[name];
  currentScreen = name;
  setActiveRailItem(rail, name);

  if (name === "tasks") tasks.open();
  if (name === "settings") settings.open();

  for (const screen of Object.values(screens)) {
    for (const animation of screen.getAnimations()) animation.cancel();
    screen.hidden = screen !== leaving && screen !== entering;
    screen.inert = screen !== entering;
  }
  fadeIn(entering, "--time-page");
  await fadeOut(leaving, "--time-page");
  if (leaving !== screens[currentScreen]) leaving.hidden = true;
}

app.prepend(rail, createElement("header", "", createDatePill()));

// Without a task the popup adds a new one. If loading failed earlier, it is tried again first,
// because nothing can be saved until it has worked (D33).
function openForm(task) {
  if (!store.loaded) {
    wheel.load();
    return;
  }
  openTaskPopup({
    task,
    onChange(id) {
      wheel.refresh();
      if (currentScreen === "tasks") tasks.refresh(id);
    },
  });
}

const wheel = createWheelScreen(screens.wheel, { onAdd: () => openForm(), onEdit: openForm });
const tasks = createTasksScreen(screens.tasks, {
  onAdd: () => openForm(),
  onEdit: openForm,
  onLoad: () => wheel.refresh(),
});
const settings = createSettingsScreen(screens.settings, { onNotLoaded: () => wheel.load() });
wheel.load();
