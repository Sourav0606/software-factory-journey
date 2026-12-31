export const VALID_FILTERS = Object.freeze(["all", "active", "done"]);
export const STORAGE_KEY = "task-tracker-day05:v1";

/**
 * Return local calendar date as YYYY-MM-DD.
 */
export function getTodayIso(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Shift a YYYY-MM-DD date string by `days`.
 */
export function addDaysIso(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getTodayIso(dt);
}

/**
 * Parse `?status=` from a URL search string.
 * Falls back to `"all"` when missing or invalid without throwing.
 */
export function parseFilterFromSearch(search) {
  try {
    const params = new URLSearchParams(search || "");
    const raw = (params.get("status") || "").trim().toLowerCase();
    return VALID_FILTERS.includes(raw) ? raw : "all";
  } catch {
    return "all";
  }
}

/**
 * Build an updated query string with `status=<filter>`, preserving other params.
 */
export function buildSearchWithFilter(search, filter) {
  const next = VALID_FILTERS.includes(filter) ? filter : "all";
  const params = new URLSearchParams(search || "");
  if (next === "all") {
    params.delete("status");
  } else {
    params.set("status", next);
  }
  const str = params.toString();
  return str ? `?${str}` : "";
}

/**
 * Only active tasks with a due date strictly before today are overdue.
 */
export function isOverdue(task, todayIso = getTodayIso()) {
  if (!task || task.done || !task.dueDate) {
    return false;
  }
  return task.dueDate < todayIso;
}

/**
 * Filter tasks by status without mutating, losing, or duplicating items.
 */
export function filterTasks(tasks, filter) {
  const activeFilter = VALID_FILTERS.includes(filter) ? filter : "all";
  if (activeFilter === "active") {
    return tasks.filter((task) => !task.done);
  }
  if (activeFilter === "done") {
    return tasks.filter((task) => task.done);
  }
  return [...tasks];
}

/**
 * Return task counts for each filter option.
 */
export function countByFilter(tasks) {
  let active = 0;
  let done = 0;
  for (const task of tasks) {
    if (task.done) {
      done += 1;
    } else {
      active += 1;
    }
  }
  return {
    all: tasks.length,
    active,
    done,
  };
}

function defaultIdGenerator() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Add a new task. Duplicate titles are explicitly allowed because tasks are
 * identified by `id`, never by `title`.
 */
export function createTask(
  tasks,
  { title, dueDate = "" },
  idGenerator = defaultIdGenerator
) {
  const trimmed = String(title ?? "").trim();
  if (!trimmed) {
    return {
      ok: false,
      tasks,
      task: null,
      error: "Enter a task title before adding.",
    };
  }

  const normalizedDue = /^\d{4}-\d{2}-\d{2}$/.test(String(dueDate || ""))
    ? String(dueDate)
    : "";

  const task = {
    id: idGenerator(),
    title: trimmed,
    done: false,
    dueDate: normalizedDue,
  };

  return {
    ok: true,
    tasks: [task, ...tasks],
    task,
    error: "",
  };
}

/**
 * Toggle a task's completion status immutably.
 */
export function toggleTask(tasks, id) {
  return tasks.map((task) =>
    task.id === id ? { ...task, done: !task.done } : task
  );
}

/**
 * Remove a task by id and return an undo payload with its original index.
 */
export function deleteTask(tasks, id) {
  const index = tasks.findIndex((task) => task.id === id);
  if (index === -1) {
    return { tasks: [...tasks], deleted: null };
  }
  const task = tasks[index];
  const next = [...tasks.slice(0, index), ...tasks.slice(index + 1)];
  return {
    tasks: next,
    deleted: { task, index },
  };
}

/**
 * Restore a previously deleted task at its original index without duplicating.
 */
export function restoreTask(tasks, deleted) {
  if (!deleted || !deleted.task) {
    return [...tasks];
  }
  if (tasks.some((item) => item.id === deleted.task.id)) {
    return [...tasks];
  }
  const targetIndex = Math.max(0, Math.min(deleted.index, tasks.length));
  return [
    ...tasks.slice(0, targetIndex),
    deleted.task,
    ...tasks.slice(targetIndex),
  ];
}

export function createSeedTasks(todayIso = getTodayIso()) {
  return [
    {
      id: "seed-1",
      title: "Review status filter scenarios against spec",
      done: false,
      dueDate: addDaysIso(todayIso, -2),
    },
    {
      id: "seed-2",
      title: "Follow up on API error message",
      done: false,
      dueDate: addDaysIso(todayIso, 2),
    },
    {
      id: "seed-3",
      title: "Follow up on API error message",
      done: false,
      dueDate: "",
    },
    {
      id: "seed-4",
      title:
        "Document keyboard-only focus order and wrap behavior for an unusually long task title that should never hide controls or overflow horizontally on narrow screens",
      done: false,
      dueDate: addDaysIso(todayIso, 5),
    },
    {
      id: "seed-5",
      title: "Draft day 03 status filter spec",
      done: true,
      dueDate: addDaysIso(todayIso, -4),
    },
  ];
}

function isValidTaskShape(value) {
  return (
    value &&
    typeof value === "object" &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.done === "boolean" &&
    (value.dueDate === "" ||
      value.dueDate === undefined ||
      typeof value.dueDate === "string")
  );
}

export function loadTasks(storage, fallbackTasks) {
  if (!storage) {
    return [...fallbackTasks];
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return [...fallbackTasks];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [...fallbackTasks];
    }
    const seen = new Set();
    const cleaned = [];
    for (const item of parsed) {
      if (!isValidTaskShape(item) || seen.has(item.id)) {
        continue;
      }
      seen.add(item.id);
      cleaned.push({
        id: item.id,
        title: item.title,
        done: item.done,
        dueDate: item.dueDate || "",
      });
    }
    return cleaned;
  } catch {
    return [...fallbackTasks];
  }
}

export function saveTasks(storage, tasks) {
  if (!storage) {
    return;
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
