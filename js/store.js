// Saves in this browser only: all tasks, the open task and two small flags (D14).
// Nothing is ever written until loading has worked, so a failed load cannot lose tasks (D33).

// The test page uses its own key, so it can never touch real tasks.
const STORAGE_KEY = document.documentElement.dataset.storageKey || "task-wheel";

const store = {
  loaded: false,

  // Each task: { id, title, category, dueDate: "2026-11-12", details }. Oldest added first.
  state: { tasks: [], openTaskId: null, hasSpun: false, allDone: false },

  // Throws if the saved data cannot be read.
  load() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) {
      const { tasks, openTaskId, hasSpun, allDone } = JSON.parse(saved);
      if (!Array.isArray(tasks)) throw new Error("The saved tasks are damaged.");
      this.state = { tasks, openTaskId, hasSpun, allDone };
    }
    this.loaded = true;
  },

  // Throws if saving fails; the state then stays as it was.
  save(changes) {
    if (!this.loaded) throw new Error("Tasks have not been loaded, so nothing is saved.");
    const next = { ...this.state, ...changes };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    this.state = next;
  },

  findTask(id) {
    return this.state.tasks.find((task) => task.id === id);
  },

  // These three throw if saving fails, and return the task's id.

  addTask(values) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.save({ tasks: [...this.state.tasks, { id, ...values }], allDone: false });
    return id;
  },

  updateTask(id, values) {
    this.save({ tasks: this.state.tasks.map((task) => (task.id === id ? { ...task, ...values } : task)) });
    return id;
  },

  // Deleting the open task returns the wheel to idle (D25).
  deleteTask(id) {
    const { tasks, openTaskId } = this.state;
    this.save({
      tasks: tasks.filter((task) => task.id !== id),
      openTaskId: openTaskId === id ? null : openTaskId,
    });
    return id;
  },
};
