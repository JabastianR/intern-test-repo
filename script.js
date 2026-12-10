(function () {
  "use strict";

  var STORAGE_KEY = "studyPlanner.v1";
  var COLORS = ["#3b5bdb", "#e8590c", "#2b9a6a", "#ae3ec9", "#d6336c", "#1098ad"];

  var state = load();
  var view = { scope: "today", status: "all" };
  var selectedColor = COLORS[0];

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    today: $("todayLabel"),
    total: $("statTotal"), pending: $("statPending"), done: $("statDone"),
    progress: $("progress"), fill: $("progressFill"),
    subjectForm: $("subjectForm"), subjectName: $("subjectName"),
    swatches: $("swatches"), subjectList: $("subjectList"),
    taskForm: $("taskForm"), taskTitle: $("taskTitle"),
    taskSubject: $("taskSubject"), taskDate: $("taskDate"),
    taskAddBtn: $("taskAddBtn"), taskHint: $("taskHint"),
    scopeFilter: $("scopeFilter"), statusFilter: $("statusFilter"),
    taskList: $("taskList")
  };

  /* ---------- storage ---------- */
  function load() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.subjects) && Array.isArray(data.tasks)) return data;
      }
    } catch (e) { /* storage unavailable or corrupted: start fresh */ }
    return { subjects: [], tasks: [] };
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch (e) { console.warn("Could not save to localStorage:", e); }
  }

  /* ---------- helpers ---------- */
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function toISO(d) {
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function todayISO() { return toISO(new Date()); }

  function parseISO(s) {
    var p = s.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }

  function dayLabel(iso) {
    var t = todayISO();
    var tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
    if (iso === t) return "Today";
    if (iso === toISO(tomorrow)) return "Tomorrow";
    return parseISO(iso).toLocaleDateString(undefined, { weekday: "long" });
  }

  function fullDate(iso) {
    return parseISO(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  function subjectById(id) {
    return state.subjects.find(function (s) { return s.id === id; });
  }

  /* ---------- subjects ---------- */
  function renderSwatches() {
    els.swatches.innerHTML = "";
    COLORS.forEach(function (c) {
      var b = el("button", "swatch");
      b.type = "button";
      b.style.background = c;
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", "Color " + c);
      b.setAttribute("aria-checked", String(c === selectedColor));
      b.addEventListener("click", function () { selectedColor = c; renderSwatches(); });
      els.swatches.appendChild(b);
    });
  }

  els.subjectForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = els.subjectName.value.trim();
    if (!name) return;
    var exists = state.subjects.some(function (s) { return s.name.toLowerCase() === name.toLowerCase(); });
    if (exists) { els.subjectName.setCustomValidity("That subject already exists."); els.subjectName.reportValidity(); return; }
    state.subjects.push({ id: uid(), name: name, color: selectedColor });
    els.subjectName.value = "";
    // move to the next color so subjects look different by default
    selectedColor = COLORS[state.subjects.length % COLORS.length];
    save(); render();
  });
  els.subjectName.addEventListener("input", function () { els.subjectName.setCustomValidity(""); });

  function deleteSubject(id) {
    var count = state.tasks.filter(function (t) { return t.subjectId === id; }).length;
    var msg = count
      ? "Delete this subject and its " + count + " task" + (count === 1 ? "" : "s") + "?"
      : "Delete this subject?";
    if (!window.confirm(msg)) return;
    state.subjects = state.subjects.filter(function (s) { return s.id !== id; });
    state.tasks = state.tasks.filter(function (t) { return t.subjectId !== id; });
    save(); render();
  }

  function renderSubjects() {
    els.subjectList.innerHTML = "";
    if (!state.subjects.length) {
      els.subjectList.appendChild(el("li", "hint-empty", "No subjects yet. Add your first one above."));
      els.subjectList.lastChild.style.color = "var(--ink-soft)";
    }
    state.subjects.forEach(function (s) {
      var li = el("li", "subject-item");
      var dot = el("span", "dot"); dot.style.background = s.color;
      var n = state.tasks.filter(function (t) { return t.subjectId === s.id; }).length;
      var del = el("button", "icon-btn", "\u00D7");
      del.type = "button";
      del.setAttribute("aria-label", "Delete subject " + s.name);
      del.addEventListener("click", function () { deleteSubject(s.id); });
      li.append(dot, el("span", "name", s.name), el("span", "count", String(n)), del);
      els.subjectList.appendChild(li);
    });

    // task form subject dropdown
    var prev = els.taskSubject.value;
    els.taskSubject.innerHTML = "";
    state.subjects.forEach(function (s) {
      var o = el("option", "", s.name); o.value = s.id;
      els.taskSubject.appendChild(o);
    });
    if (prev && subjectById(prev)) els.taskSubject.value = prev;

    var none = !state.subjects.length;
    els.taskTitle.disabled = els.taskSubject.disabled = els.taskDate.disabled = els.taskAddBtn.disabled = none;
    els.taskHint.hidden = !none;
  }

  /* ---------- tasks ---------- */
  els.taskForm.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = els.taskTitle.value.trim();
    var subjectId = els.taskSubject.value;
    var date = els.taskDate.value;
    if (!title || !subjectId || !date) return;
    state.tasks.push({ id: uid(), title: title, subjectId: subjectId, date: date, done: false, createdAt: Date.now() });
    els.taskTitle.value = "";
    els.taskTitle.focus();
    save(); render();
  });

  function toggleTask(id) {
    var t = state.tasks.find(function (x) { return x.id === id; });
    if (t) { t.done = !t.done; save(); render(); }
  }

  function deleteTask(id) {
    state.tasks = state.tasks.filter(function (t) { return t.id !== id; });
    save(); render();
  }

  function renderStats() {
    var total = state.tasks.length;
    var done = state.tasks.filter(function (t) { return t.done; }).length;
    els.total.textContent = total;
    els.done.textContent = done;
    els.pending.textContent = total - done;
    var pct = total ? Math.round((done / total) * 100) : 0;
    els.fill.style.width = pct + "%";
    els.progress.setAttribute("aria-valuenow", String(pct));
    els.progress.title = pct + "% completed";
  }

  function visibleTasks() {
    var today = todayISO();
    return state.tasks.filter(function (t) {
      if (view.scope === "today" && t.date !== today) return false;
      if (view.status === "pending" && t.done) return false;
      if (view.status === "done" && !t.done) return false;
      return true;
    });
  }

  function renderTasks() {
    els.taskList.innerHTML = "";
    var list = visibleTasks();

    if (!list.length) {
      var msg;
      if (!state.tasks.length) msg = "No tasks yet. Add one above to plan your study day.";
      else if (view.scope === "today" && view.status === "all") msg = "Nothing planned for today. Add a task or switch to \u201CAll days\u201D.";
      else msg = "No tasks match this filter.";
      els.taskList.appendChild(el("div", "empty", msg));
      return;
    }

    var groups = {};
    list.forEach(function (t) { (groups[t.date] = groups[t.date] || []).push(t); });
    var today = todayISO();

    Object.keys(groups).sort().forEach(function (date) {
      var g = el("div", "day-group");
      var title = el("h3", "day-title");
      title.append(document.createTextNode(dayLabel(date) + " "), el("small", "", fullDate(date)));
      var hasOpen = groups[date].some(function (t) { return !t.done; });
      if (date < today && hasOpen) title.appendChild(el("span", "overdue", "Overdue"));
      g.appendChild(title);

      groups[date]
        .sort(function (a, b) { return a.done - b.done || a.createdAt - b.createdAt; })
        .forEach(function (t) {
          var s = subjectById(t.subjectId);
          var row = el("div", "task" + (t.done ? " done" : ""));
          row.style.setProperty("--c", s ? s.color : "#999");

          var cb = document.createElement("input");
          cb.type = "checkbox"; cb.checked = t.done;
          cb.setAttribute("aria-label", "Mark \u201C" + t.title + "\u201D as " + (t.done ? "pending" : "completed"));
          cb.addEventListener("change", function () { toggleTask(t.id); });

          var body = el("div", "body");
          body.append(el("div", "title", t.title), el("div", "sub", s ? s.name : "Unknown subject"));

          var del = el("button", "icon-btn", "\u00D7");
          del.type = "button";
          del.setAttribute("aria-label", "Delete task " + t.title);
          del.addEventListener("click", function () { deleteTask(t.id); });

          row.append(cb, body, del);
          g.appendChild(row);
        });
      els.taskList.appendChild(g);
    });
  }

  /* ---------- filters ---------- */
  function bindSeg(container, key, attr) {
    container.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      view[key] = b.dataset[attr];
      Array.prototype.forEach.call(container.children, function (c) { c.classList.toggle("active", c === b); });
      renderTasks();
    });
  }
  bindSeg(els.scopeFilter, "scope", "scope");
  bindSeg(els.statusFilter, "status", "status");

  /* ---------- init ---------- */
  function render() {
    renderSubjects();
    renderStats();
    renderTasks();
  }

  els.today.textContent = new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  els.taskDate.value = todayISO();
  selectedColor = COLORS[state.subjects.length % COLORS.length];
  renderSwatches();
  render();
})();
