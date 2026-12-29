// The All Tasks screen: three tabs, the rows and the Add button.

const TABS = {
  overdue: { name: "Overdue", empty: "Nothing overdue." },
  today: { name: "Today", empty: "Nothing today. Nice!" },
  upcoming: { name: "Upcoming", empty: "Nothing coming up." },
};

// More rows than this do not fit in the window: they scroll, and Add floats over a white fade.
const ROWS_THAT_FIT = 5;

// Which tab a task belongs to. ISO dates sort like text.
function getTabFor(task, today) {
  if (task.dueDate < today) return "overdue";
  return task.dueDate === today ? "today" : "upcoming";
}

// The tasks of one tab, earliest due date first, then oldest added (D23).
// Tasks are saved oldest first, and sorting keeps that order for equal dates.
function getTasksInTab(tasks, tab) {
  const today = toISODate(new Date());
  return tasks
    .filter((task) => getTabFor(task, today) === tab)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

// ---------- Parts ----------

// Every tab can be reached with the Tab key, so these are toggle buttons rather than ARIA tabs.
function createTabs({ selected, onSelect }) {
  const tabs = createElement("div", "tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Show tasks");

  for (const [id, { name }] of Object.entries(TABS)) {
    const button = createElement("button", "tab", name);
    button.type = "button";
    button.dataset.tab = id;
    button.addEventListener("click", () => onSelect(id));
    tabs.append(button);
  }

  setSelectedTab(tabs, selected);
  return tabs;
}

function setSelectedTab(tabs, selected) {
  for (const button of tabs.querySelectorAll(".tab")) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === selected));
  }
}

function createTaskRow(task, onEdit) {
  const title = createElement("span", "row-title", task.title);
  title.id = `row-title-${task.id}`;

  const edit = createElement("button", "edit-button", createDecorativeImage("icon-edit.svg"));
  edit.type = "button";
  edit.setAttribute("aria-label", "Edit task");
  edit.dataset.task = task.id;
  edit.setAttribute("aria-describedby", title.id);
  edit.addEventListener("click", () => onEdit(task));

  const pill = createElement(
    "div",
    "row-pill",
    createCategoryDisc(task.category, { small: true }),
    createElement("span", "visually-hidden", `${CATEGORIES[task.category]}: `),
    title,
  );
  return createElement("li", "row", pill, edit);
}

// The rows of one tab. A long list scrolls under a white fade.
function createTaskList(tasks, onEdit) {
  const rows = createElement("ul", "rows", ...tasks.map((task) => createTaskRow(task, onEdit)));
  rows.setAttribute("role", "list");   // Safari forgets it is a list once the bullets are hidden
  const list = createElement("div", "task-list", rows);
  if (tasks.length > ROWS_THAT_FIT) {
    list.classList.add("task-list--long");
    list.append(createElement("div", "bottom-fade"));
  }
  return list;
}

// ---------- Screen ----------

// onLoad is called when loading worked here after it had failed on the Wheel.
function createTasksScreen(screen, { onAdd, onEdit, onLoad }) {
  let selected = "today";              // (D24)
  let list = createTaskList([], onEdit);
  const tabs = createTabs({ selected, onSelect: select });
  const message = createElement("p", "tasks-message text-button");
  message.setAttribute("role", "status");
  const addButton = createAddButton(onAdd);
  screen.append(createStars("tasks"), createElement("h1", "visually-hidden", "All Tasks"), tabs, list, message, addButton);

  // Shows the saved tasks of the selected tab. Before loading has worked there is nothing to show.
  function show({ animated = false } = {}) {
    const tasks = getTasksInTab(store.state.tasks, selected);
    const isEmpty = store.loaded && tasks.length === 0;
    const previous = list;
    list = createTaskList(tasks, onEdit);

    setSelectedTab(tabs, selected);
    message.textContent = isEmpty ? TABS[selected].empty : "";
    addButton.hidden = !store.loaded;
    screen.classList.toggle("is-empty", isEmpty);
    screen.style.setProperty("--rows-shown", Math.min(tasks.length, ROWS_THAT_FIT));

    if (!animated) {
      previous.replaceWith(list);
      return;
    }
    previous.inert = true;
    previous.after(list);
    fadeOut(previous, "--time-tab").then(() => previous.remove());
    fadeIn(list, "--time-tab");
    if (isEmpty) fadeIn(message, "--time-tab");
  }

  function load({ animated }) {
    if (store.loaded) {
      show({ animated });
      return;
    }
    show();
    attempt("Unable to load your tasks.", () => store.load(), () => {
      show();
      onLoad();
    });
  }

  function select(tab) {
    if (tab === selected && store.loaded) return;
    selected = tab;
    load({ animated: true });
  }

  // Tasks move between tabs at midnight.
  onNewDay(() => {
    if (!screen.hidden) show();
  });

  // Shows the rows again after a save or delete, where the list was scrolled to.
  // The pencil that opened the popup was replaced, so focus goes to its successor, or to Add.
  function refresh(taskId) {
    const { scrollTop } = list.querySelector(".rows");
    show();
    list.querySelector(".rows").scrollTop = scrollTop;
    if (document.activeElement !== document.body) return;
    (list.querySelector(`[data-task="${taskId}"]`) || addButton).focus();
  }

  return { open: () => load({ animated: false }), refresh };
}
