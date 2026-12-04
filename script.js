/* =====================================================
   TaskTrack - To-Do List with Categories
   Part 1: DATA        (where we store things)
   Part 2: BACKEND     (logic only, no HTML here)
   Part 3: FRONTEND    (shows data on the screen)
   Part 4: EVENTS      (button clicks, typing, etc.)
   ===================================================== */


/* =====================================================
   PART 1: DATA
   ===================================================== */

// These arrays are the "database" of our app
let tasks = [];
let categories = [];

// Remembers which task we are editing (null = not editing)
let editingId = null;

// Default categories if the user opens the app for the first time
const DEFAULT_CATEGORIES = [
  { id: 1, name: "School", color: "#3b6cf6" },
  { id: 2, name: "Personal", color: "#9b59b6" },
  { id: 3, name: "Work", color: "#e67e22" }
];

// Used for sorting: higher number = more important
const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };


/* =====================================================
   PART 2: BACKEND (logic only)
   ===================================================== */

// ----- Saving and loading (localStorage keeps data after refresh) -----
function saveData() {
  localStorage.setItem("tasktrack_tasks", JSON.stringify(tasks));
  localStorage.setItem("tasktrack_categories", JSON.stringify(categories));
}

function loadData() {
  const savedTasks = localStorage.getItem("tasktrack_tasks");
  const savedCategories = localStorage.getItem("tasktrack_categories");

  tasks = savedTasks ? JSON.parse(savedTasks) : [];
  categories = savedCategories ? JSON.parse(savedCategories) : DEFAULT_CATEGORIES;
}

// ----- Helpers -----

// Returns today's date as "YYYY-MM-DD" so we can compare it with the due date
function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

// A task is overdue if it is not done and its due date is before today
function isOverdue(task) {
  return !task.done && task.due !== "" && task.due < getToday();
}

function findCategory(id) {
  return categories.find(function (cat) {
    return cat.id === id;
  });
}

// ----- Task functions -----

// Checks the input. Returns an error message, or "" if everything is fine
function validateTask(title) {
  if (title.trim() === "") {
    return "Please enter a task title.";
  }
  if (title.length > 80) {
    return "Title is too long (max 80 characters).";
  }
  return "";
}

function addTask(title, categoryId, priority, due) {
  const newTask = {
    id: Date.now(),          // unique number based on the current time
    title: title.trim(),
    categoryId: categoryId,
    priority: priority,
    due: due,
    done: false
  };
  tasks.push(newTask);
  saveData();
}

function updateTask(id, title, categoryId, priority, due) {
  const task = tasks.find(function (t) { return t.id === id; });
  task.title = title.trim();
  task.categoryId = categoryId;
  task.priority = priority;
  task.due = due;
  saveData();
}

function toggleTask(id) {
  const task = tasks.find(function (t) { return t.id === id; });
  task.done = !task.done;
  saveData();
}

function deleteTask(id) {
  // keep every task EXCEPT the one with this id
  tasks = tasks.filter(function (t) { return t.id !== id; });
  saveData();
}

function clearCompleted() {
  tasks = tasks.filter(function (t) { return !t.done; });
  saveData();
}

// ----- Category function -----
function addCategory(name, color) {
  const cleanName = name.trim();
  if (cleanName === "") {
    return "Please enter a category name.";
  }

  // Don't allow two categories with the same name
  const exists = categories.some(function (cat) {
    return cat.name.toLowerCase() === cleanName.toLowerCase();
  });
  if (exists) {
    return "That category already exists.";
  }

  categories.push({ id: Date.now(), name: cleanName, color: color });
  saveData();
  return "";
}

// ----- Search, filter, and sort -----
function getVisibleTasks() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const categoryFilter = document.getElementById("filterCategory").value;
  const statusFilter = document.getElementById("filterStatus").value;
  const sortBy = document.getElementById("sortBy").value;

  // Step 1: filter
  let result = tasks.filter(function (task) {
    const matchesSearch = task.title.toLowerCase().includes(search);
    const matchesCategory = categoryFilter === "all" || String(task.categoryId) === categoryFilter;

    let matchesStatus = true;
    if (statusFilter === "pending") matchesStatus = !task.done;
    if (statusFilter === "done") matchesStatus = task.done;
    if (statusFilter === "overdue") matchesStatus = isOverdue(task);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Step 2: sort
  result.sort(function (a, b) {
    if (sortBy === "priority") {
      return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    }
    if (sortBy === "due") {
      // tasks without a due date go to the bottom
      const dateA = a.due || "9999-12-31";
      const dateB = b.due || "9999-12-31";
      return dateA.localeCompare(dateB);
    }
    return b.id - a.id; // newest first
  });

  return result;
}

// ----- Statistics -----
function getStats() {
  const total = tasks.length;
  const done = tasks.filter(function (t) { return t.done; }).length;
  const overdue = tasks.filter(isOverdue).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return { total: total, done: done, pending: total - done, overdue: overdue, percent: percent };
}


/* =====================================================
   PART 3: FRONTEND (draws things on the screen)
   ===================================================== */

// Fills both category dropdowns (the form one and the filter one)
function renderCategoryOptions() {
  const formSelect = document.getElementById("taskCategory");
  const filterSelect = document.getElementById("filterCategory");

  // remember what was selected so it doesn't reset
  const oldForm = formSelect.value;
  const oldFilter = filterSelect.value;

  formSelect.innerHTML = "";
  filterSelect.innerHTML = '<option value="all">All categories</option>';

  categories.forEach(function (cat) {
    formSelect.add(new Option(cat.name, cat.id));
    filterSelect.add(new Option(cat.name, cat.id));
  });

  if (oldForm) formSelect.value = oldForm;
  if (oldFilter) filterSelect.value = oldFilter;
}

function renderStats() {
  const stats = getStats();
  document.getElementById("statTotal").textContent = stats.total;
  document.getElementById("statDone").textContent = stats.done;
  document.getElementById("statPending").textContent = stats.pending;
  document.getElementById("statOverdue").textContent = stats.overdue;
  document.getElementById("progressFill").style.width = stats.percent + "%";
  document.getElementById("progressText").textContent = stats.percent + "% completed";
}

// Small helper: makes a <span class="badge"> with some text
function makeBadge(text, extraClass) {
  const badge = document.createElement("span");
  badge.className = "badge " + (extraClass || "");
  badge.textContent = text;
  return badge;
}

// Builds one task row (an <li>) from a task object
function createTaskElement(task) {
  const category = findCategory(task.categoryId);

  const li = document.createElement("li");
  li.className = "task";
  if (task.done) li.classList.add("done");
  if (isOverdue(task)) li.classList.add("overdue");
  if (category) li.style.borderLeftColor = category.color;

  // checkbox
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.addEventListener("change", function () {
    toggleTask(task.id);
    renderAll();
  });

  // title + badges
  const body = document.createElement("div");
  body.className = "task-body";

  const title = document.createElement("div");
  title.className = "task-title";
  title.textContent = task.title; // textContent is safer than innerHTML

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const catBadge = makeBadge(category ? category.name : "No category");
  if (category) catBadge.style.background = category.color;
  meta.appendChild(catBadge);

  meta.appendChild(makeBadge(task.priority + " priority", task.priority));

  if (task.due) {
    const late = isOverdue(task);
    meta.appendChild(makeBadge((late ? "Overdue: " : "Due: ") + task.due, late ? "late" : ""));
  }

  body.appendChild(title);
  body.appendChild(meta);

  // edit + delete buttons
  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editBtn = document.createElement("button");
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", function () {
    startEditing(task.id);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.textContent = "Delete";
  deleteBtn.className = "delete";
  deleteBtn.addEventListener("click", function () {
    if (confirm('Delete "' + task.title + '"?')) {
      deleteTask(task.id);
      renderAll();
    }
  });

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  li.appendChild(checkbox);
  li.appendChild(body);
  li.appendChild(actions);
  return li;
}

function renderTasks() {
  const list = document.getElementById("taskList");
  const visible = getVisibleTasks();

  list.innerHTML = "";
  visible.forEach(function (task) {
    list.appendChild(createTaskElement(task));
  });

  // show the "empty" message when nothing matches
  document.getElementById("emptyMessage").classList.toggle("hidden", visible.length > 0);
}

// Redraws everything. We call this after every change.
function renderAll() {
  renderStats();
  renderTasks();
}


/* =====================================================
   PART 4: EVENTS (connecting buttons to functions)
   ===================================================== */

// Puts a task's values back into the form so the user can change them
function startEditing(id) {
  const task = tasks.find(function (t) { return t.id === id; });
  editingId = id;

  document.getElementById("taskTitle").value = task.title;
  document.getElementById("taskCategory").value = task.categoryId;
  document.getElementById("taskPriority").value = task.priority;
  document.getElementById("taskDue").value = task.due;

  document.getElementById("formTitle").textContent = "Edit task";
  document.getElementById("saveBtn").textContent = "Save changes";
  document.getElementById("cancelBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Clears the form and goes back to "add" mode
function resetForm() {
  editingId = null;
  document.getElementById("taskTitle").value = "";
  document.getElementById("taskPriority").value = "medium";
  document.getElementById("taskDue").value = "";
  document.getElementById("formError").textContent = "";

  document.getElementById("formTitle").textContent = "Add a task";
  document.getElementById("saveBtn").textContent = "Add task";
  document.getElementById("cancelBtn").classList.add("hidden");
}

function handleSave() {
  const title = document.getElementById("taskTitle").value;
  const categoryId = Number(document.getElementById("taskCategory").value);
  const priority = document.getElementById("taskPriority").value;
  const due = document.getElementById("taskDue").value;

  const error = validateTask(title);
  if (error !== "") {
    document.getElementById("formError").textContent = error;
    return;
  }

  if (editingId === null) {
    addTask(title, categoryId, priority, due);
  } else {
    updateTask(editingId, title, categoryId, priority, due);
  }

  resetForm();
  renderAll();
}

function handleAddCategory() {
  const nameInput = document.getElementById("newCategoryName");
  const color = document.getElementById("newCategoryColor").value;

  const error = addCategory(nameInput.value, color);
  if (error !== "") {
    alert(error);
    return;
  }

  nameInput.value = "";
  renderCategoryOptions();
  renderAll();
}

// Dark mode: toggle a class on <body> and remember the choice
function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("tasktrack_dark", isDark);
  document.getElementById("themeBtn").textContent = isDark ? "Light mode" : "Dark mode";
}

function loadTheme() {
  if (localStorage.getItem("tasktrack_dark") === "true") {
    document.body.classList.add("dark");
    document.getElementById("themeBtn").textContent = "Light mode";
  }
}

// ----- Connect everything -----
document.getElementById("saveBtn").addEventListener("click", handleSave);
document.getElementById("cancelBtn").addEventListener("click", resetForm);
document.getElementById("addCategoryBtn").addEventListener("click", handleAddCategory);
document.getElementById("themeBtn").addEventListener("click", toggleTheme);

document.getElementById("clearDoneBtn").addEventListener("click", function () {
  if (confirm("Remove all completed tasks?")) {
    clearCompleted();
    renderAll();
  }
});

// Pressing Enter in the title box also saves the task
document.getElementById("taskTitle").addEventListener("keydown", function (event) {
  if (event.key === "Enter") handleSave();
});

// Search, filter, and sort all just redraw the list
["searchInput", "filterCategory", "filterStatus", "sortBy"].forEach(function (id) {
  document.getElementById(id).addEventListener("input", renderTasks);
});

// ----- Start the app -----
loadData();
loadTheme();
renderCategoryOptions();
renderAll();
