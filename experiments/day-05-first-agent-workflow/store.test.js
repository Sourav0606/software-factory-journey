import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSearchWithFilter,
  countByFilter,
  createTask,
  deleteTask,
  filterTasks,
  isOverdue,
  loadTasks,
  parseFilterFromSearch,
  restoreTask,
  saveTasks,
  toggleTask,
} from "./store.js";

function makeMemoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
  };
}

test("filter happy path: Active returns only active tasks", () => {
  const tasks = [
    { id: "1", title: "Write spec", done: false, dueDate: "" },
    { id: "2", title: "Ship MVP", done: true, dueDate: "" },
    { id: "3", title: "Review PR", done: false, dueDate: "" },
  ];

  const active = filterTasks(tasks, "active");
  assert.deepEqual(
    active.map((t) => t.id),
    ["1", "3"]
  );
});

test("no-match case: Done returns empty array when no tasks are done", () => {
  const tasks = [{ id: "1", title: "Only active", done: false, dueDate: "" }];
  assert.deepEqual(filterTasks(tasks, "done"), []);
});

test("switching filters never loses or duplicates tasks", () => {
  const tasks = [
    { id: "a", title: "Same title", done: false, dueDate: "" },
    { id: "b", title: "Same title", done: true, dueDate: "" },
    { id: "c", title: "Unique", done: false, dueDate: "2026-12-01" },
  ];

  const active = filterTasks(tasks, "active");
  const done = filterTasks(tasks, "done");
  const all = filterTasks(tasks, "all");

  const combinedIds = [...active, ...done].map((t) => t.id).sort();
  const originalIds = tasks.map((t) => t.id).sort();
  assert.deepEqual(combinedIds, originalIds);
  assert.deepEqual(
    all.map((t) => t.id),
    tasks.map((t) => t.id)
  );
  assert.deepEqual(countByFilter(tasks), { all: 3, active: 2, done: 1 });
});

test("duplicate titles are allowed and tracked by unique id", () => {
  let counter = 0;
  const nextId = () => `id-${++counter}`;

  const first = createTask([], { title: "Follow up" }, nextId);
  assert.equal(first.ok, true);

  const second = createTask(first.tasks, { title: "Follow up" }, nextId);
  assert.equal(second.ok, true);
  assert.equal(second.tasks.length, 2);
  assert.notEqual(second.tasks[0].id, second.tasks[1].id);
  assert.equal(second.tasks[0].title, "Follow up");
  assert.equal(second.tasks[1].title, "Follow up");

  // Deleting one duplicate leaves the other untouched
  const afterDelete = deleteTask(second.tasks, "id-1");
  assert.deepEqual(
    afterDelete.tasks.map((t) => t.id),
    ["id-2"]
  );
});

test("empty or whitespace-only title is rejected", () => {
  const res = createTask([], { title: "   " }, () => "id-1");
  assert.equal(res.ok, false);
  assert.equal(res.tasks.length, 0);
  assert.ok(res.error.length > 0);
});

test("overdue highlights only active tasks with due date before today", () => {
  const today = "2026-12-28";
  assert.equal(
    isOverdue({ id: "1", title: "Late", done: false, dueDate: "2026-12-27" }, today),
    true
  );
  assert.equal(
    isOverdue({ id: "2", title: "Today", done: false, dueDate: "2026-12-28" }, today),
    false
  );
  assert.equal(
    isOverdue({ id: "3", title: "Future", done: false, dueDate: "2026-12-29" }, today),
    false
  );
  assert.equal(
    isOverdue({ id: "4", title: "Completed late", done: true, dueDate: "2026-12-01" }, today),
    false
  );
  assert.equal(
    isOverdue({ id: "5", title: "No date", done: false, dueDate: "" }, today),
    false
  );
});

test("URL filter parsing handles valid reload values and invalid fallback", () => {
  assert.equal(parseFilterFromSearch("?status=active"), "active");
  assert.equal(parseFilterFromSearch("?status=DONE"), "done");
  assert.equal(parseFilterFromSearch("?status=all"), "all");
  assert.equal(parseFilterFromSearch("?status=invalid"), "all");
  assert.equal(parseFilterFromSearch(""), "all");

  assert.equal(buildSearchWithFilter("?foo=1", "done"), "?foo=1&status=done");
  assert.equal(buildSearchWithFilter("?foo=1&status=done", "all"), "?foo=1");
  assert.equal(buildSearchWithFilter("?status=active", "all"), "");
});

test("delete returns undo payload and restore reinserts at original index", () => {
  const tasks = [
    { id: "1", title: "First", done: false, dueDate: "" },
    { id: "2", title: "Second", done: false, dueDate: "" },
    { id: "3", title: "Third", done: true, dueDate: "" },
  ];

  const { tasks: afterDelete, deleted } = deleteTask(tasks, "2");
  assert.deepEqual(
    afterDelete.map((t) => t.id),
    ["1", "3"]
  );
  assert.equal(deleted.index, 1);

  const restored = restoreTask(afterDelete, deleted);
  assert.deepEqual(
    restored.map((t) => t.id),
    ["1", "2", "3"]
  );

  // Calling restore twice must not duplicate the task
  const restoredAgain = restoreTask(restored, deleted);
  assert.deepEqual(
    restoredAgain.map((t) => t.id),
    ["1", "2", "3"]
  );
});

test("toggle flips task status immutably", () => {
  const tasks = [{ id: "1", title: "A", done: false, dueDate: "" }];
  const next = toggleTask(tasks, "1");
  assert.equal(tasks[0].done, false);
  assert.equal(next[0].done, true);
});

test("storage load/save falls back cleanly on corrupt JSON", () => {
  const fallback = [{ id: "seed", title: "Seed", done: false, dueDate: "" }];
  const corrupt = makeMemoryStorage({ "task-tracker-day05:v1": "{not json" });
  assert.deepEqual(loadTasks(corrupt, fallback), fallback);

  const good = makeMemoryStorage();
  const sample = [{ id: "x", title: "Saved", done: true, dueDate: "2026-12-30" }];
  saveTasks(good, sample);
  assert.deepEqual(loadTasks(good, fallback), sample);
});
