import {
  VALID_FILTERS,
  buildSearchWithFilter,
  countByFilter,
  createSeedTasks,
  createTask,
  deleteTask,
  filterTasks,
  getTodayIso,
  isOverdue,
  loadTasks,
  parseFilterFromSearch,
  restoreTask,
  saveTasks,
  toggleTask,
} from "./store.js";

const FILTER_LABELS = {
  all: "All",
  active: "Active",
  done: "Done",
};

const EMPTY_COPY = {
  all: {
    title: "No tasks yet",
    body: "Add a task above to start tracking your list.",
  },
  active: {
    title: "No active tasks",
    body: "Everything is complete. Add a new task or view all tasks.",
  },
  done: {
    title: "No done tasks yet",
    body: "Mark an active task complete to see it under Done.",
  },
};

const UNDO_TIMEOUT_MS = 8000;

function getSafeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/* Reusable design-system component builders */

function createButton({ label, variant = "ghost", onClick, ariaLabel, pressed, className }) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = className || `ds-btn ds-btn-${variant}`;
  btn.textContent = label;
  if (ariaLabel) {
    btn.setAttribute("aria-label", ariaLabel);
  }
  if (typeof pressed === "boolean") {
    btn.setAttribute("aria-pressed", String(pressed));
  }
  btn.addEventListener("click", onClick);
  return btn;
}

function createBadge(text, variant = "neutral") {
  const span = document.createElement("span");
  span.className = `ds-badge ds-badge-${variant}`;
  span.textContent = text;
  return span;
}

function createFilterButton({ filter, label, count, isSelected, onSelect }) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ds-filter-btn";
  btn.dataset.filter = filter;
  btn.setAttribute("aria-pressed", String(isSelected));

  const labelEl = document.createElement("span");
  labelEl.textContent = label;

  const countEl = document.createElement("span");
  countEl.className = "ds-filter-count";
  countEl.textContent = String(count);

  btn.append(labelEl, countEl);
  btn.addEventListener("click", () => onSelect(filter));
  return btn;
}

function createTaskRow({ task, overdue, onToggle, onDelete }) {
  const li = document.createElement("li");
  li.className = "ds-task-row";
  li.dataset.taskId = task.id;
  if (task.done) {
    li.classList.add("is-done");
  } else if (overdue) {
    li.classList.add("is-overdue");
  }

  const checkboxId = `task-toggle-${task.id}`;
  const checkbox = document.createElement("input");
  checkbox.id = checkboxId;
  checkbox.type = "checkbox";
  checkbox.className = "ds-checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute(
    "aria-label",
    task.done
      ? `Mark "${task.title}" as active`
      : `Mark "${task.title}" as done`
  );
  checkbox.addEventListener("change", () => onToggle(task.id));

  const content = document.createElement("div");
  content.className = "task-content";

  const titleLabel = document.createElement("label");
  titleLabel.className = "task-title";
  titleLabel.setAttribute("for", checkboxId);
  titleLabel.textContent = task.title;
  content.appendChild(titleLabel);

  if (task.dueDate || overdue || task.done) {
    const meta = document.createElement("div");
    meta.className = "task-meta";

    if (overdue) {
      meta.appendChild(createBadge("Overdue", "overdue"));
    } else if (task.done) {
      meta.appendChild(createBadge("Done", "done"));
    }

    if (task.dueDate) {
      meta.appendChild(createBadge(`Due ${task.dueDate}`, "neutral"));
    }

    content.appendChild(meta);
  }

  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.appendChild(
    createButton({
      label: "Delete",
      variant: "danger",
      ariaLabel: `Delete "${task.title}"`,
      onClick: () => onDelete(task.id),
    })
  );

  li.append(checkbox, content, actions);
  return li;
}

function createEmptyState({ filter, onShowAll }) {
  const copy = EMPTY_COPY[filter] || EMPTY_COPY.all;
  const box = document.createElement("div");
  box.className = "ds-empty-state";
  box.setAttribute("role", "status");

  const title = document.createElement("h2");
  title.className = "ds-empty-title";
  title.textContent = copy.title;

  const body = document.createElement("p");
  body.className = "ds-empty-body";
  body.textContent = copy.body;

  box.append(title, body);

  if (filter !== "all") {
    box.appendChild(
      createButton({
        label: "Show all tasks",
        variant: "ghost",
        onClick: onShowAll,
      })
    );
  }

  return box;
}

function createUndoToast({ taskTitle, onUndo, onDismiss }) {
  const toast = document.createElement("div");
  toast.className = "ds-toast";
  toast.setAttribute("role", "status");

  const text = document.createElement("span");
  text.className = "ds-toast-text";
  text.textContent = `Deleted "${taskTitle}".`;

  const actions = document.createElement("div");
  actions.className = "ds-toast-actions";

  const undoBtn = createButton({
    label: "Undo",
    variant: "inverse",
    ariaLabel: `Undo delete of "${taskTitle}"`,
    onClick: onUndo,
  });

  const dismissBtn = createButton({
    label: "Dismiss",
    variant: "ghost",
    ariaLabel: "Dismiss undo notification",
    onClick: onDismiss,
  });

  actions.append(undoBtn, dismissBtn);
  toast.append(text, actions);

  return { toast, undoBtn };
}

/* Application controller */

const storage = getSafeStorage();
const todayIso = getTodayIso();

const state = {
  tasks: loadTasks(storage, createSeedTasks(todayIso)),
  filter: parseFilterFromSearch(window.location.search),
  lastDeleted: null,
  undoTimerId: null,
};

const formEl = document.getElementById("task-form");
const titleInputEl = document.getElementById("task-title-input");
const dueInputEl = document.getElementById("task-due-input");
const errorEl = document.getElementById("task-form-error");
const filterGroupEl = document.getElementById("filter-group");
const toolbarMetaEl = document.getElementById("toolbar-meta");
const listRegionEl = document.getElementById("task-list-region");
const toastRegionEl = document.getElementById("toast-region");
const announcerEl = document.getElementById("sr-announcer");

function announce(message) {
  announcerEl.textContent = "";
  window.requestAnimationFrame(() => {
    announcerEl.textContent = message;
  });
}

function syncUrlWithFilter(filter) {
  const nextSearch = buildSearchWithFilter(window.location.search, filter);
  const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
  window.history.replaceState({ filter }, "", nextUrl);
}

function clearUndoTimer() {
  if (state.undoTimerId !== null) {
    window.clearTimeout(state.undoTimerId);
    state.undoTimerId = null;
  }
}

function clearUndoState({ restoreFocus = false } = {}) {
  clearUndoTimer();
  state.lastDeleted = null;
  renderToast();
  if (restoreFocus) {
    titleInputEl.focus();
  }
}

function setFilter(nextFilter, { preserveFilterFocus = false } = {}) {
  state.filter = VALID_FILTERS.includes(nextFilter) ? nextFilter : "all";
  syncUrlWithFilter(state.filter);
  render();
  announce(`Showing ${FILTER_LABELS[state.filter]} tasks.`);

  if (preserveFilterFocus) {
    const targetBtn = filterGroupEl.querySelector(
      `[data-filter="${state.filter}"]`
    );
    if (targetBtn) {
      targetBtn.focus();
    }
  }
}

function handleToggle(id) {
  const existing = state.tasks.find((task) => task.id === id);
  state.tasks = toggleTask(state.tasks, id);
  saveTasks(storage, state.tasks);
  render();

  if (existing) {
    const nextStatus = existing.done ? "active" : "done";
    announce(`Marked "${existing.title}" as ${nextStatus}.`);
  }

  const nextCheckbox = listRegionEl.querySelector(
    `[data-task-id="${CSS.escape(id)}"] .ds-checkbox`
  );
  if (nextCheckbox) {
    nextCheckbox.focus();
  } else {
    const activeFilterBtn = filterGroupEl.querySelector(
      `[data-filter="${state.filter}"]`
    );
    if (activeFilterBtn) {
      activeFilterBtn.focus();
    }
  }
}

function handleDelete(id) {
  const result = deleteTask(state.tasks, id);
  if (!result.deleted) {
    return;
  }
  state.tasks = result.tasks;
  saveTasks(storage, state.tasks);
  state.lastDeleted = result.deleted;

  clearUndoTimer();
  state.undoTimerId = window.setTimeout(() => {
    clearUndoState();
  }, UNDO_TIMEOUT_MS);

  render();

  const undoBtn = toastRegionEl.querySelector("button");
  if (undoBtn) {
    undoBtn.focus();
  }
}

function handleUndo() {
  if (!state.lastDeleted) {
    return;
  }
  const restored = state.lastDeleted.task;
  state.tasks = restoreTask(state.tasks, state.lastDeleted);
  saveTasks(storage, state.tasks);
  clearUndoTimer();
  state.lastDeleted = null;

  render();
  announce(`Restored "${restored.title}".`);

  const restoredCheckbox = listRegionEl.querySelector(
    `[data-task-id="${CSS.escape(restored.id)}"] .ds-checkbox`
  );
  if (restoredCheckbox) {
    restoredCheckbox.focus();
  } else {
    titleInputEl.focus();
  }
}

function setFormError(message) {
  if (message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
    titleInputEl.setAttribute("aria-invalid", "true");
  } else {
    errorEl.textContent = "";
    errorEl.hidden = true;
    titleInputEl.removeAttribute("aria-invalid");
  }
}

function renderFilters(counts) {
  filterGroupEl.replaceChildren();
  for (const filter of VALID_FILTERS) {
    filterGroupEl.appendChild(
      createFilterButton({
        filter,
        label: FILTER_LABELS[filter],
        count: counts[filter],
        isSelected: state.filter === filter,
        onSelect: (next) => setFilter(next, { preserveFilterFocus: true }),
      })
    );
  }
}

function renderList(visibleTasks, counts) {
  listRegionEl.replaceChildren();
  toolbarMetaEl.textContent = `Showing ${visibleTasks.length} of ${counts.all}`;

  if (visibleTasks.length === 0) {
    listRegionEl.appendChild(
      createEmptyState({
        filter: state.filter,
        onShowAll: () => setFilter("all", { preserveFilterFocus: true }),
      })
    );
    return;
  }

  const list = document.createElement("ul");
  list.className = "task-list";
  const currentToday = getTodayIso();

  for (const task of visibleTasks) {
    list.appendChild(
      createTaskRow({
        task,
        overdue: isOverdue(task, currentToday),
        onToggle: handleToggle,
        onDelete: handleDelete,
      })
    );
  }

  listRegionEl.appendChild(list);
}

function renderToast() {
  toastRegionEl.replaceChildren();
  if (!state.lastDeleted) {
    return;
  }
  const { toast } = createUndoToast({
    taskTitle: state.lastDeleted.task.title,
    onUndo: handleUndo,
    onDismiss: () => clearUndoState({ restoreFocus: true }),
  });
  toastRegionEl.appendChild(toast);
}

function render() {
  const counts = countByFilter(state.tasks);
  const visibleTasks = filterTasks(state.tasks, state.filter);
  renderFilters(counts);
  renderList(visibleTasks, counts);
  renderToast();
}

formEl.addEventListener("submit", (event) => {
  event.preventDefault();
  const result = createTask(state.tasks, {
    title: titleInputEl.value,
    dueDate: dueInputEl.value,
  });

  if (!result.ok) {
    setFormError(result.error);
    titleInputEl.focus();
    return;
  }

  setFormError("");
  state.tasks = result.tasks;
  saveTasks(storage, state.tasks);
  titleInputEl.value = "";
  dueInputEl.value = "";
  render();
  announce(`Added "${result.task.title}".`);
  titleInputEl.focus();
});

titleInputEl.addEventListener("input", () => {
  if (!errorEl.hidden && titleInputEl.value.trim()) {
    setFormError("");
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.lastDeleted) {
    event.preventDefault();
    clearUndoState({ restoreFocus: true });
  }
});

window.addEventListener("popstate", () => {
  state.filter = parseFilterFromSearch(window.location.search);
  render();
});

render();
