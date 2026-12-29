// The Settings screen and the CSV export.

const APP_VERSION = "1.0";

// ---------- CSV ----------

const CSV_COLUMNS = ["Title", "Category", "Due date", "Details"];   // (D18)

// Quotes keep commas and line breaks inside one cell. A quote in the text is doubled.
function toCsvCell(text) {
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

// A spreadsheet would run text such as "=1+1" as a formula. A single quote in front stops it (D96).
const toPlainText = (text) => (/^[=+\-@]/.test(text) ? `'${text}` : text);

function createCsv(tasks) {
  const rows = tasks.map((task) => [
    toPlainText(task.title),
    toPlainText(CATEGORIES[task.category]),
    task.dueDate,
    toPlainText(task.details),
  ]);
  return [CSV_COLUMNS, ...rows].map((row) => `${row.map(toCsvCell).join(",")}\r\n`).join("");
}

// Hands the file to the browser, which saves it. Throws if the file cannot be made.
function downloadCsv(name, csv) {
  const BYTE_ORDER_MARK = "\uFEFF";    // tells Excel that accents and emoji are UTF-8
  const url = URL.createObjectURL(new Blob([BYTE_ORDER_MARK, csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);   // Safari still needs it after the click
}

// ---------- Screen ----------

function createDoneMessage(fileName) {
  return createElement(
    "div",
    "done-message",
    createElement("p", "done-title text-label", createDecorativeImage("icon-done.svg"), "Export done"),
    createElement("p", "done-file", fileName),
  );
}

// The Exporting cover always shows, for at least 0.5 seconds (D34). The file is made at once,
// because Safari only allows a download as the direct result of a click.
async function runWithExportingCover(action) {
  const { layer, label } = createExportingCover();
  const close = openLayer(layer);
  showWords(label, "Exporting…");
  try {
    action();
  } finally {
    await wait(readTime("--wait-cover-min"));
    close();
  }
}

// onNotLoaded is called instead of exporting when loading has failed, so the file is never
// empty by mistake.
function createSettingsScreen(screen, { onNotLoaded }) {
  const done = createElement("div", "settings-done");
  done.setAttribute("role", "status");
  screen.append(
    createStars("settings"),
    createElement("h1", "settings-heading text-heading", "Settings"),
    createElement("p", "settings-text", "Save a copy of all your tasks as a file."),
    createPrimaryButton("Export tasks", exportTasks),
    done,
    createElement("p", "settings-version", `Task Buddy, version ${APP_VERSION}`),
  );

  async function exportTasks() {
    if (screen.closest("[inert]")) return;   // already exporting
    if (!store.loaded) {
      onNotLoaded();
      return;
    }
    const message = done.firstElementChild;
    if (message) fadeOut(message, "--time-message").then(() => message.remove());

    let fileName;
    const run = () => runWithExportingCover(() => {
      fileName = `task-buddy-${toISODate(new Date())}.csv`;
      downloadCsv(fileName, createCsv(store.state.tasks));
    });
    const finish = () => {
      done.replaceChildren(createDoneMessage(fileName));
      fadeIn(done.firstElementChild, "--time-message");
    };
    try {
      await run();
    } catch (error) {
      console.error(error);
      showErrorBanner({ message: "Unable to export.", retry: run, onSuccess: finish });
      return;
    }
    finish();
  }

  // "Export done" goes away when the user leaves the screen.
  return { open: () => done.replaceChildren() };
}
