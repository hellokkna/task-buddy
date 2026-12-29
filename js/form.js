// The Add/Edit popup: the form, its fields and the category list, and what Save and Delete do.

const TITLE_LIMIT = 30;                // (D6)

let popupCount = 0;                    // keeps ids unique when the test page shows many popups

// ---------- Labels ----------

function createFieldLabel(tag, text, { required = false } = {}) {
  const label = createElement(tag, "field-label text-label", createElement("span", "", text));
  if (required) {
    const asterisk = createElement("span", "required-mark", "*");
    asterisk.setAttribute("aria-hidden", "true");
    label.append(asterisk);
  }
  return label;
}

// ---------- Fields ----------
// Each required field has: element, getValue, showError and focus.
// An error stays until the field is filled in. Its words sit inside the field (D58).

function createTitleField(id, value) {
  const label = createFieldLabel("label", "Title", { required: true });
  const input = createElement("input", "field text-label");
  input.type = "text";
  input.id = `${id}-title`;
  input.maxLength = TITLE_LIMIT;
  input.autocomplete = "off";
  input.placeholder = "Enter a title";
  input.value = value;
  input.setAttribute("aria-required", "true");
  input.addEventListener("input", () => input.removeAttribute("aria-invalid"));
  label.htmlFor = input.id;

  return {
    element: createElement("div", "field-group", label, input),
    error: "Enter a title",
    getValue: () => input.value.trim(),
    showError() {
      input.value = "";                // only spaces would hide the message
      input.setAttribute("aria-invalid", "true");
    },
    focus: () => input.focus(),
  };
}

// The closed field stays in place as the top of the open list.
// Focus never leaves the field; the arrow keys move a highlight through the list.
function createCategoryField(id, value) {
  const ids = Object.keys(CATEGORIES);
  let selected = value;                // a category id or ""
  let highlighted = -1;

  const label = createFieldLabel("span", "Category", { required: true });
  label.id = `${id}-category-label`;
  const content = createElement("span", "category-content");
  const button = createElement(
    "button",
    "field category-button text-label",
    content,
    createDecorativeImage("icon-chevron.svg", "category-chevron"),
  );
  button.type = "button";
  const options = ids.map((category) => {
    const option = createElement(
      "li",
      "category-option text-label",
      createCategoryDisc(category, { small: true }),
      createElement("span", "", CATEGORIES[category]),
      createDecorativeImage("icon-done.svg", "category-check"),
    );
    option.id = `${id}-category-${category}`;
    option.setAttribute("role", "option");
    option.addEventListener("click", () => choose(category));
    return option;
  });
  const list = createElement("ul", "category-options", ...options);
  list.id = `${id}-category-list`;
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-labelledby", label.id);
  const menu = createElement("div", "category-menu", list);
  menu.hidden = true;
  const box = createElement("div", "category", menu, button);

  for (const [name, setting] of Object.entries({
    role: "combobox",
    "aria-haspopup": "listbox",
    "aria-expanded": "false",
    "aria-controls": list.id,
    "aria-labelledby": label.id,
    "aria-required": "true",
  })) button.setAttribute(name, setting);

  const isOpen = () => button.getAttribute("aria-expanded") === "true";

  function showSelected() {
    button.classList.toggle("is-filled", selected !== "");
    content.replaceChildren(
      ...(selected ? [createCategoryDisc(selected, { small: true })] : []),
      createElement("span", "", selected ? CATEGORIES[selected] : "Choose a category"),
    );
    options.forEach((option, index) => option.setAttribute("aria-selected", String(ids[index] === selected)));
  }

  function highlight(index) {
    highlighted = index;
    options.forEach((option, i) => option.classList.toggle("is-highlighted", i === index));
    if (index < 0) {
      button.removeAttribute("aria-activedescendant");
      return;
    }
    button.setAttribute("aria-activedescendant", options[index].id);
    options[index].scrollIntoView({ block: "nearest" });
  }

  const growth = () => ["48px", readToken("--menu-height")];

  function open({ byKeyboard = false } = {}) {
    for (const animation of menu.getAnimations()) animation.cancel();
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    list.scrollTop = 0;
    if (byKeyboard) highlight(Math.max(ids.indexOf(selected), 0));
    else if (selected) options[ids.indexOf(selected)].scrollIntoView({ block: "nearest" });
    animate(menu, { height: growth() }, "--time-menu", "--ease-appear");
    document.addEventListener("pointerdown", closeFromOutside);
  }

  function close() {
    if (!isOpen()) return;
    button.setAttribute("aria-expanded", "false");
    highlight(-1);
    document.removeEventListener("pointerdown", closeFromOutside);
    animate(menu, { height: growth().reverse() }, "--time-menu", "--ease-leave").then(() => {
      if (!isOpen()) menu.hidden = true;
    });
  }

  function closeFromOutside(event) {
    if (!box.contains(event.target)) close();
  }

  function choose(category) {
    selected = category;
    button.removeAttribute("aria-invalid");
    showSelected();
    close();
    button.focus();
  }

  button.addEventListener("click", (event) => {
    button.focus();                    // Safari does not focus a button on click
    if (isOpen()) close();
    else open({ byKeyboard: event.detail === 0 });
  });

  button.addEventListener("keydown", (event) => {
    const { key } = event;
    if (!isOpen()) {
      if (key !== "ArrowDown" && key !== "ArrowUp") return;
      open({ byKeyboard: true });
    } else if (key === "Escape") {
      event.stopPropagation();         // closes only the list, not the popup (D28)
      close();
    } else if (key === "ArrowDown") {
      highlight(Math.min(highlighted + 1, ids.length - 1));
    } else if (key === "ArrowUp") {
      highlight(Math.max(highlighted - 1, 0));
    } else if (key === "Home") {
      highlight(0);
    } else if (key === "End") {
      highlight(ids.length - 1);
    } else if ((key === "Enter" || key === " ") && highlighted >= 0) {
      choose(ids[highlighted]);
    } else {
      if (key === "Tab") close();
      return;
    }
    event.preventDefault();
  });

  label.addEventListener("click", () => button.focus());
  showSelected();

  return {
    element: createElement("div", "field-group", label, box),
    error: "Choose a category",
    getValue: () => selected,
    showError: () => button.setAttribute("aria-invalid", "true"),
    focus: () => button.focus(),
    open,
  };
}

// onOpenCalendar is called when Pick date is pressed.
function createDateField(id, value, onOpenCalendar) {
  let dueDate = value;                 // an ISO date or ""

  const label = createFieldLabel("span", "Due date", { required: true });
  label.id = `${id}-date-label`;
  const words = label.firstElementChild;
  label.append(createElement("span", "visually-hidden", ", required"));   // a group cannot be marked as required
  const createPill = (name, onClick) => {
    const pill = createElement("button", "tab", name);
    pill.type = "button";
    pill.addEventListener("click", onClick);
    return pill;
  };
  const dayFromToday = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return toISODate(date);
  };
  const today = createPill("Today", () => set(dayFromToday(0)));
  const tomorrow = createPill("Tomorrow", () => set(dayFromToday(1)));
  const pick = createPill("Pick date", onOpenCalendar);
  const pills = createElement("div", "date-pills", today, tomorrow, pick);
  pills.setAttribute("role", "group");
  pills.setAttribute("aria-labelledby", label.id);

  function set(isoDate) {
    dueDate = isoDate;
    const isToday = dueDate === dayFromToday(0);
    const isTomorrow = dueDate === dayFromToday(1);
    const isOther = dueDate !== "" && !isToday && !isTomorrow;
    today.setAttribute("aria-pressed", String(isToday));
    tomorrow.setAttribute("aria-pressed", String(isTomorrow));
    pick.setAttribute("aria-pressed", String(isOther));
    pick.textContent = isOther ? formatShortDate(dueDate) : "Pick date";
    if (dueDate) showError(false);
  }

  function showError(on = true) {
    group.classList.toggle("has-error", on);
    words.textContent = on ? "Due date: choose a day" : "Due date";
  }

  const group = createElement("div", "field-group", label, pills);
  set(value);

  return {
    element: group,
    error: "Due date: choose a day",
    getValue: () => dueDate,
    showError,
    focus: () => today.focus(),
    set,
    focusPick: () => pick.focus(),
  };
}

function createDetailsField(id, value) {
  const label = createFieldLabel("label", "Details");
  const input = createElement("textarea", "field field--tall text-label");
  input.id = `${id}-details`;
  input.placeholder = "Add details, URLs, notes...";
  input.value = value;
  label.htmlFor = input.id;
  return { element: createElement("div", "field-group", label, input), getValue: () => input.value.trim() };
}

// ---------- Popup ----------

// The popup with its two views, the form and the calendar. Without a task it adds a new one.
// onSave receives { title, category, dueDate, details } once every required field is filled.
function createTaskPopup({ task, onSave, onDelete, onClose }) {
  const id = `popup-${(popupCount += 1)}`;
  const { title = "", category = "", dueDate = "", details = "" } = task || {};

  const heading = createElement("h2", "popup-heading text-heading", task ? "Edit your task" : "Add a task");
  heading.id = `${id}-heading`;
  const mark = createElement("span", "required-mark", "*");
  const legend = createElement("p", "popup-legend text-details", mark, "required");
  const titleField = createTitleField(id, title);
  const categoryField = createCategoryField(id, category);
  const dateField = createDateField(id, dueDate, showCalendar);
  const detailsField = createDetailsField(id, details);
  const errors = createElement("div", "visually-hidden");
  errors.setAttribute("role", "alert");
  const save = createPrimaryButton("Save", () => {});
  save.type = "submit";
  const actions = createElement("div", "popup-actions", save);
  if (task) actions.prepend(createPrimaryButton("Delete", onDelete, "error"));

  const form = createElement(
    "form",
    "popup-view",
    heading,
    legend,
    titleField.element,
    categoryField.element,
    dateField.element,
    detailsField.element,
    actions,
    createCloseButton("Close", onClose),
    errors,
  );
  form.noValidate = true;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submit();
  });

  const element = createElement("div", "popup", form);
  element.setAttribute("role", "dialog");
  element.setAttribute("aria-modal", "true");
  element.setAttribute("aria-labelledby", heading.id);
  let calendar = null;

  function submit() {
    const missing = [titleField, categoryField, dateField].filter((field) => !field.getValue());
    errors.replaceChildren();
    if (missing.length === 0) {
      onSave({
        title: titleField.getValue(),
        category: categoryField.getValue(),
        dueDate: dateField.getValue(),
        details: detailsField.getValue(),
      });
      return;
    }
    for (const field of missing) field.showError();
    missing[0].focus();
    // A moment later, so that the same errors are announced again on a second try.
    setTimeout(() => errors.append(...missing.map((field) => createElement("p", "", field.error))), 100);
  }

  // Cross-fades between the views. The popup changes size at once.
  function swap(from, to) {
    for (const animation of to.getAnimations()) animation.cancel();
    from.inert = true;
    to.inert = false;
    to.hidden = false;
    element.append(to);
    element.classList.toggle("popup--calendar", to !== form);
    fadeIn(to, "--time-calendar");
    fadeOut(from, "--time-calendar").then(() => {
      if (from !== form) from.remove();
      else if (from.inert) from.hidden = true;
    });
  }

  function showCalendar() {
    calendar = createCalendarView({
      selected: dateField.getValue(),
      onPick(isoDate) {
        dateField.set(isoDate);
        showForm();
      },
      onBack: showForm,
      onClose,
      onMonthChange: (weeks) => element.classList.toggle("popup--six-weeks", weeks === 6),
    });
    swap(form, calendar.element);
    element.setAttribute("aria-labelledby", calendar.headingId);
    calendar.focusStart();
  }

  function showForm() {
    swap(calendar.element, form);
    calendar = null;
    element.setAttribute("aria-labelledby", heading.id);
    dateField.focusPick();
  }

  return {
    element,
    fields: { title: titleField, category: categoryField, date: dateField },
    showCalendar,
    submit,
    // Esc goes back one step: from the calendar to the form, or out of the popup (D28).
    goBack: () => (calendar ? showForm() : onClose()),
  };
}

// Opens the popup over the app. onChange is called with the task's id after a save or a delete.
function openTaskPopup({ task, onChange }) {
  const popup = createTaskPopup({ task, onSave: save, onDelete: () => openConfirmDialog(remove), onClose: close });
  const overlay = createElement("div", "overlay overlay--scrim", popup.element);
  const closeLayer = openLayer(overlay, { onEscape: popup.goBack, timeIn: "--time-popup-in" });
  const rise = { transform: ["translateY(8px)", "translateY(0)"] };
  animate(popup.element, rise, "--time-popup-in", "--ease-appear");
  popup.fields.title.focus();

  function close() {
    const sink = { transform: [...rise.transform].reverse() };
    animate(popup.element, sink, "--time-popup-out", "--ease-leave");
    closeLayer("--time-popup-out");
  }

  // A failure shows the banner over the popup. What was typed is kept.
  async function change(message, action) {
    if (overlay.inert) return;         // already saving
    const run = () => runWithSavingCover(action);
    let id;
    const finish = () => {
      close();
      onChange(id);
    };
    try {
      id = await run();
    } catch (error) {
      console.error(error);
      showErrorBanner({ message, retry: async () => { id = await run(); }, onSuccess: finish, overPopup: true });
      return;
    }
    finish();
  }

  function save(values) {
    change("Unable to save task.", () => (task ? store.updateTask(task.id, values) : store.addTask(values)));
  }

  function remove() {
    change("Unable to delete.", () => store.deleteTask(task.id));
  }
}
