/* =====================================================
   TaskTrack - Task & Category Workspace
   Part 1: DATA        (in-memory state & defaults)
   Part 2: BACKEND     (storage & business logic)
   Part 3: FRONTEND    (DOM rendering & tab views)
   Part 4: EVENTS      (user interactions)
   ===================================================== */


/* =====================================================
   PART 1: DATA
   ===================================================== */

let tasks = [];
let categories = [];
let editingId = null;
let activeTab = "track";
let returnTabAfterEdit = "track";

const VALID_TABS = ["track", "add-task", "add-category", "search"];

const DEFAULT_CATEGORIES = [
  { id: 1, name: "School", color: "#2563eb" },
  { id: 2, name: "Personal", color: "#16a34a" },
  { id: 3, name: "Work", color: "#b45309" }
];

const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 };
const PRIORITY_LABEL = { high: "High priority", medium: "Medium priority", low: "Low priority" };


/* =====================================================
   PART 2: BACKEND (logic & storage)
   ===================================================== */

function saveData() {
  localStorage.setItem("tasktrack_tasks", JSON.stringify(tasks));
  localStorage.setItem("tasktrack_categories", JSON.stringify(categories));
}

function loadData() {
  const savedTasks = localStorage.getItem("tasktrack_tasks");
  const savedCategories = localStorage.getItem("tasktrack_categories");

  tasks = savedTasks ? JSON.parse(savedTasks) : [];
  categories = savedCategories
    ? JSON.parse(savedCategories)
    : DEFAULT_CATEGORIES.map(function (cat) {
        return { id: cat.id, name: cat.name, color: cat.color };
      });
}

function getToday() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return now.getFullYear() + "-" + month + "-" + day;
}

function isOverdue(task) {
  return !task.done && task.due !== "" && task.due < getToday();
}

function findCategory(id) {
  return categories.find(function (cat) {
    return cat.id === id;
  });
}

function validateTask(title) {
  if (title.trim() === "") {
    return "Please enter a task title";
  }
  if (title.length > 80) {
    return "Title is too long (max 80 characters)";
  }
  return "";
}

function addTask(title, categoryId, priority, due) {
  const newTask = {
    id: Date.now(),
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
  if (!task) return;
  task.title = title.trim();
  task.categoryId = categoryId;
  task.priority = priority;
  task.due = due;
  saveData();
}

function toggleTask(id) {
  const task = tasks.find(function (t) { return t.id === id; });
  if (!task) return;
  task.done = !task.done;
  saveData();
}

function deleteTask(id) {
  tasks = tasks.filter(function (t) { return t.id !== id; });
  saveData();
}

function clearCompleted() {
  tasks = tasks.filter(function (t) { return !t.done; });
  saveData();
}

function addCategory(name, color) {
  const cleanName = name.trim();
  if (cleanName === "") {
    return "Please enter a category name";
  }

  const exists = categories.some(function (cat) {
    return cat.name.toLowerCase() === cleanName.toLowerCase();
  });
  if (exists) {
    return "That category already exists";
  }

  categories.push({ id: Date.now(), name: cleanName, color: color });
  saveData();
  return "";
}

function deleteCategory(id) {
  categories = categories.filter(function (cat) { return cat.id !== id; });
  saveData();
}

function sortTaskList(list, sortBy) {
  return list.slice().sort(function (a, b) {
    if (sortBy === "priority") {
      return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    }
    if (sortBy === "due") {
      const dateA = a.due || "9999-12-31";
      const dateB = b.due || "9999-12-31";
      return dateA.localeCompare(dateB);
    }
    return b.id - a.id;
  });
}

function getVisibleTasks() {
  const sortBy = document.getElementById("sortBy").value;

  if (activeTab !== "search") {
    return sortTaskList(tasks, sortBy);
  }

  const search = document.getElementById("searchInput").value.toLowerCase().trim();
  const categoryFilter = document.getElementById("filterCategory").value;
  const statusFilter = document.getElementById("filterStatus").value;

  const filtered = tasks.filter(function (task) {
    const matchesSearch = task.title.toLowerCase().includes(search);
    const matchesCategory = categoryFilter === "all" || String(task.categoryId) === categoryFilter;

    let matchesStatus = true;
    if (statusFilter === "pending") matchesStatus = !task.done;
    if (statusFilter === "done") matchesStatus = task.done;
    if (statusFilter === "overdue") matchesStatus = isOverdue(task);

    return matchesSearch && matchesCategory && matchesStatus;
  });

  return sortTaskList(filtered, sortBy);
}

function getStats() {
  const total = tasks.length;
  const done = tasks.filter(function (t) { return t.done; }).length;
  const overdue = tasks.filter(isOverdue).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return { total: total, done: done, pending: total - done, overdue: overdue, percent: percent };
}


/* =====================================================
   PART 3: FRONTEND (rendering & upper panel navigation)
   ===================================================== */

function setActiveTab(tabName, shouldFocus) {
  if (VALID_TABS.indexOf(tabName) === -1) {
    tabName = "track";
  }

  activeTab = tabName;
  localStorage.setItem("tasktrack_tab", tabName);

  const tabs = document.querySelectorAll(".nav-tab");
  tabs.forEach(function (btn) {
    const isMatch = btn.getAttribute("data-tab") === tabName;
    btn.classList.toggle("active", isMatch);
    btn.setAttribute("aria-selected", isMatch ? "true" : "false");
  });

  const sections = document.querySelectorAll("[data-panels]");
  sections.forEach(function (section) {
    const panels = section.getAttribute("data-panels").split(" ");
    section.classList.toggle("hidden", panels.indexOf(tabName) === -1);
  });

  const heading = document.getElementById("taskListHeading");
  if (heading) {
    heading.textContent = tabName === "search" ? "Search results" : "All tasks";
  }

  renderTasks();

  if (shouldFocus) {
    if (tabName === "add-task") document.getElementById("taskTitle").focus();
    if (tabName === "add-category") document.getElementById("newCategoryName").focus();
    if (tabName === "search") document.getElementById("searchInput").focus();
  }
}

function renderCategoryOptions() {
  const formSelect = document.getElementById("taskCategory");
  const filterSelect = document.getElementById("filterCategory");
  const deleteBtn = document.getElementById("deleteCategoryBtn");
  const categoryBadge = document.getElementById("categoryCountBadge");

  const oldForm = formSelect.value;
  const oldFilter = filterSelect.value;

  formSelect.innerHTML = "";
  filterSelect.innerHTML = '<option value="all">All categories</option>';

  if (categories.length === 0) {
    formSelect.add(new Option("No category", ""));
  } else {
    categories.forEach(function (cat) {
      formSelect.add(new Option(cat.name, cat.id));
      filterSelect.add(new Option(cat.name, cat.id));
    });
  }

  const formExists = categories.some(function (cat) { return String(cat.id) === oldForm; });
  if (formExists) {
    formSelect.value = oldForm;
  } else if (categories.length > 0) {
    formSelect.value = String(categories[0].id);
  }

  const filterExists = oldFilter === "all" || categories.some(function (cat) { return String(cat.id) === oldFilter; });
  filterSelect.value = filterExists ? oldFilter : "all";

  if (deleteBtn) {
    deleteBtn.disabled = categories.length === 0;
  }
  if (categoryBadge) {
    categoryBadge.textContent = categories.length;
  }

  renderCategoryList();
}

function renderCategoryList() {
  const list = document.getElementById("categoryList");
  if (!list) return;

  list.innerHTML = "";
  categories.forEach(function (cat) {
    const chip = document.createElement("span");
    chip.className = "category-chip";

    const dot = document.createElement("span");
    dot.className = "category-chip-dot";
    dot.style.background = cat.color;

    const label = document.createElement("span");
    label.textContent = cat.name;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "category-chip-delete";
    removeBtn.textContent = "×";
    removeBtn.title = "Delete " + cat.name;
    removeBtn.setAttribute("aria-label", "Delete category " + cat.name);
    removeBtn.addEventListener("click", function () {
      handleDeleteCategory(cat.id);
    });

    chip.appendChild(dot);
    chip.appendChild(label);
    chip.appendChild(removeBtn);
    list.appendChild(chip);
  });
}

function renderStats() {
  const stats = getStats();
  document.getElementById("statTotal").textContent = stats.total;
  document.getElementById("statDone").textContent = stats.done;
  document.getElementById("statPending").textContent = stats.pending;
  document.getElementById("statOverdue").textContent = stats.overdue;
  document.getElementById("progressFill").style.transform = "scaleX(" + (stats.percent / 100) + ")";
  document.getElementById("progressText").textContent = stats.percent + "% completed";

  const summary = document.getElementById("progressSummary");
  if (summary) {
    summary.textContent = stats.done + " of " + stats.total + (stats.total === 1 ? " task" : " tasks");
  }

  const trackBadge = document.getElementById("trackCountBadge");
  if (trackBadge) {
    trackBadge.textContent = stats.total;
  }
}

function makeBadge(text, extraClass, dotColor) {
  const badge = document.createElement("span");
  badge.className = "badge " + (extraClass || "");

  if (dotColor) {
    const dot = document.createElement("span");
    dot.className = "badge-dot";
    dot.style.background = dotColor;
    badge.appendChild(dot);
  }

  const label = document.createElement("span");
  label.textContent = text;
  badge.appendChild(label);

  return badge;
}

function createTaskElement(task) {
  const category = findCategory(task.categoryId);

  const li = document.createElement("li");
  li.className = "task";
  if (task.done) li.classList.add("done");
  if (isOverdue(task)) li.classList.add("overdue");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.done;
  checkbox.setAttribute("aria-label", 'Mark "' + task.title + '" as completed');
  checkbox.addEventListener("change", function () {
    toggleTask(task.id);
    renderAll();
  });

  const body = document.createElement("div");
  body.className = "task-body";

  const title = document.createElement("div");
  title.className = "task-title";
  title.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "task-meta";

  meta.appendChild(
    makeBadge(
      category ? category.name : "No category",
      "",
      category ? category.color : null
    )
  );

  meta.appendChild(makeBadge(PRIORITY_LABEL[task.priority] || task.priority, task.priority));

  if (task.due) {
    const late = isOverdue(task);
    meta.appendChild(makeBadge((late ? "Overdue: " : "Due: ") + task.due, late ? "late" : ""));
  }

  body.appendChild(title);
  body.appendChild(meta);

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "secondary";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", function () {
    startEditing(task.id);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.textContent = "Delete";
  deleteBtn.className = "danger-soft-btn";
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
  const emptyEl = document.getElementById("emptyMessage");
  const resultsMeta = document.getElementById("taskResultsMeta");
  const clearDoneBtn = document.getElementById("clearDoneBtn");

  list.innerHTML = "";
  visible.forEach(function (task) {
    list.appendChild(createTaskElement(task));
  });

  emptyEl.classList.toggle("hidden", visible.length > 0);
  if (visible.length === 0) {
    emptyEl.textContent = activeTab === "search" && tasks.length > 0
      ? "No tasks match your filters"
      : "No tasks yet";
  }

  if (resultsMeta) {
    if (activeTab === "search") {
      resultsMeta.textContent = visible.length + " of " + tasks.length + " matching";
    } else {
      resultsMeta.textContent = visible.length + (visible.length === 1 ? " task" : " tasks");
    }
  }

  if (clearDoneBtn) {
    const hasDone = tasks.some(function (t) { return t.done; });
    clearDoneBtn.disabled = !hasDone;
  }
}

function renderAll() {
  renderStats();
  renderTasks();
}


/* =====================================================
   PART 4: EVENTS
   ===================================================== */

function startEditing(id) {
  const task = tasks.find(function (t) { return t.id === id; });
  if (!task) return;

  returnTabAfterEdit = activeTab === "search" ? "search" : "track";
  editingId = id;

  document.getElementById("taskTitle").value = task.title;
  if (findCategory(task.categoryId)) {
    document.getElementById("taskCategory").value = String(task.categoryId);
  }
  document.getElementById("taskPriority").value = task.priority;
  document.getElementById("taskDue").value = task.due;
  document.getElementById("formError").textContent = "";
  document.getElementById("formStatus").textContent = "";

  document.getElementById("formTitle").textContent = "Edit task";
  document.getElementById("saveBtn").textContent = "Save changes";
  document.getElementById("cancelBtn").classList.remove("hidden");

  setActiveTab("add-task", true);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm(keepStatus) {
  editingId = null;
  document.getElementById("taskTitle").value = "";
  document.getElementById("taskPriority").value = "medium";
  document.getElementById("taskDue").value = "";
  document.getElementById("formError").textContent = "";
  if (!keepStatus) {
    document.getElementById("formStatus").textContent = "";
  }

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
    document.getElementById("formStatus").textContent = "";
    return;
  }

  const wasEditing = editingId !== null;
  if (!wasEditing) {
    addTask(title, categoryId, priority, due);
    resetForm(true);
    document.getElementById("formStatus").textContent = "Task added";
    renderAll();
  } else {
    updateTask(editingId, title, categoryId, priority, due);
    resetForm();
    renderAll();
    setActiveTab(returnTabAfterEdit, false);
  }
}

function handleAddCategory() {
  const nameInput = document.getElementById("newCategoryName");
  const color = document.getElementById("newCategoryColor").value;
  const errorEl = document.getElementById("categoryError");
  const statusEl = document.getElementById("categoryStatus");

  const error = addCategory(nameInput.value, color);
  if (error !== "") {
    errorEl.textContent = error;
    statusEl.textContent = "";
    return;
  }

  errorEl.textContent = "";
  statusEl.textContent = 'Added "' + nameInput.value.trim() + '"';
  nameInput.value = "";
  renderCategoryOptions();
  if (editingId === null && categories.length > 0) {
    document.getElementById("taskCategory").value = String(categories[categories.length - 1].id);
  }
  renderAll();
}

function handleDeleteCategory(categoryId) {
  const category = findCategory(categoryId);
  if (!category) return;

  const usedCount = tasks.filter(function (t) { return t.categoryId === categoryId; }).length;
  const message = usedCount > 0
    ? 'Delete category "' + category.name + '"? ' + usedCount + ' task(s) will show as "No category".'
    : 'Delete category "' + category.name + '"?';

  if (!confirm(message)) return;

  deleteCategory(categoryId);
  document.getElementById("categoryError").textContent = "";
  document.getElementById("categoryStatus").textContent = 'Deleted "' + category.name + '"';
  renderCategoryOptions();
  renderAll();
}

function resetSearchFilters() {
  document.getElementById("searchInput").value = "";
  document.getElementById("filterCategory").value = "all";
  document.getElementById("filterStatus").value = "all";
  document.getElementById("sortBy").value = "newest";
  renderTasks();
}

function updateThemeButton(isDark) {
  const btn = document.getElementById("themeBtn");
  const label = document.getElementById("themeBtnLabel");
  if (label) {
    label.textContent = isDark ? "Light mode" : "Dark mode";
  }

  const icon = btn ? btn.querySelector("svg") : null;
  if (icon) {
    icon.innerHTML = isDark
      ? '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z"></path>';
  }
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem("tasktrack_dark", isDark);
  updateThemeButton(isDark);
}

function loadTheme() {
  const isDark = localStorage.getItem("tasktrack_dark") === "true";
  document.body.classList.toggle("dark", isDark);
  updateThemeButton(isDark);
}

// ----- Connect navigation tabs -----
document.querySelectorAll(".nav-tab").forEach(function (tabBtn) {
  tabBtn.addEventListener("click", function () {
    setActiveTab(tabBtn.getAttribute("data-tab"), true);
  });
});

// ----- Connect forms & actions -----
document.getElementById("saveBtn").addEventListener("click", handleSave);
document.getElementById("cancelBtn").addEventListener("click", function () {
  resetForm();
  setActiveTab(returnTabAfterEdit, false);
});

document.getElementById("addCategoryBtn").addEventListener("click", handleAddCategory);
document.getElementById("deleteCategoryBtn").addEventListener("click", function () {
  const selectedId = Number(document.getElementById("taskCategory").value);
  if (selectedId) {
    handleDeleteCategory(selectedId);
  }
});

document.getElementById("themeBtn").addEventListener("click", toggleTheme);
document.getElementById("resetFiltersBtn").addEventListener("click", resetSearchFilters);

document.getElementById("clearDoneBtn").addEventListener("click", function () {
  if (confirm("Remove all completed tasks?")) {
    clearCompleted();
    renderAll();
  }
});

document.getElementById("taskTitle").addEventListener("keydown", function (event) {
  if (event.key === "Enter") handleSave();
});

document.getElementById("newCategoryName").addEventListener("keydown", function (event) {
  if (event.key === "Enter") handleAddCategory();
});

document.getElementById("newCategoryName").addEventListener("input", function () {
  document.getElementById("categoryError").textContent = "";
});

["searchInput", "filterCategory", "filterStatus", "sortBy"].forEach(function (id) {
  document.getElementById(id).addEventListener("input", renderTasks);
});

// ----- Start the app -----
loadData();
loadTheme();
renderCategoryOptions();
setActiveTab(localStorage.getItem("tasktrack_tab") || "track", false);
renderAll();
