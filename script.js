const form = document.getElementById("task-form");
const input = document.getElementById("task-input");
const dateInput = document.getElementById("task-date");
const taskList = document.getElementById("task-list");
const calendar = document.getElementById("calendar");
const monthYear = document.getElementById("month-year");

let tasks = JSON.parse(localStorage.getItem("tasks")) || [];
dateInput.value = new Date().toISOString().split("T")[0];

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();

// Request Notification permission
if ("Notification" in window && Notification.permission !== "granted") {
  Notification.requestPermission();
}

// Save tasks to localStorage
function save() {
  localStorage.setItem("tasks", JSON.stringify(tasks));
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function dueStatus(date) {
  if (date < todayStr()) return "overdue";
  if (date === todayStr()) return "today";
  return "upcoming";
}

// Send notification
function notifyTask(task) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Task Due Today!", {
      body: task.text,
      icon: "https://cdn-icons-png.flaticon.com/512/2921/2921222.png",
    });
  }
}

/* Add Task */
form.addEventListener("submit", (e) => {
  e.preventDefault();
  tasks.push({
    text: input.value,
    date: dateInput.value,
    completed: false,
    notified: false,
  });
  input.value = "";
  save();
  render();
});

/* Render Tasks */
function renderTasks(filtered = null) {
  taskList.innerHTML = "";
  const list = filtered || tasks;

  ["overdue", "today", "upcoming"].forEach((group) => {
    const groupTasks = list.filter((t) => dueStatus(t.date) === group);
    if (!groupTasks.length) return;

    const section = document.createElement("div");
    section.className = "task-group fade-in";
    section.innerHTML = `<h3>${group.toUpperCase()}</h3>`;
    const ul = document.createElement("ul");

    groupTasks.forEach((task, index) => {
      const li = document.createElement("li");
      li.className = `task-item ${dueStatus(task.date)}`;
      if (task.completed) li.classList.add("completed");

      li.innerHTML = `
        <span>${task.text} <small>(${task.date})</small></span>
        <button>Del</button>
      `;

      // Fade-in stagger
      li.style.animationDelay = `${index * 0.05}s`;
      li.classList.add("fade-in");

      // Toggle completion
      li.addEventListener("click", (e) => {
        if (e.target.tagName === "BUTTON") return;
        task.completed = !task.completed;
        save();
        render();
      });

      // Delete button
      li.querySelector("button").onclick = () => {
        tasks = tasks.filter((t) => t !== task);
        save();
        render();
      };

      // Notify if due today
      if (dueStatus(task.date) === "today" && !task.notified) {
        notifyTask(task);
        task.notified = true;
        save();
      }

      ul.appendChild(li);
    });

    section.appendChild(ul);
    taskList.appendChild(section);
  });
}

/* Calendar */
function renderCalendar() {
  calendar.innerHTML = "";
  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const days = new Date(currentYear, currentMonth + 1, 0).getDate();

  monthYear.textContent = new Date(
    currentYear,
    currentMonth
  ).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  for (let i = 0; i < firstDay; i++) {
    calendar.appendChild(document.createElement("div"));
  }

  for (let d = 1; d <= days; d++) {
    const date = `${currentYear}-${String(currentMonth + 1).padStart(
      2,
      "0"
    )}-${String(d).padStart(2, "0")}`;
    const cell = document.createElement("div");
    cell.className = "calendar-day fade-in";
    cell.textContent = d;

    const dayTasks = tasks.filter((t) => t.date === date);
    if (dayTasks.length) {
      cell.classList.add("has-tasks");
      cell.innerHTML += `<span>${dayTasks.length} task(s)</span>`;
    }
    if (date === todayStr()) cell.classList.add("today");
    if (date < todayStr() && dayTasks.length) cell.classList.add("overdue");

    cell.onclick = () => renderTasks(dayTasks);
    calendar.appendChild(cell);
  }
}

/* Calendar navigation */
document.getElementById("prev").onclick = () => {
  currentMonth--;
  if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }
  render();
};

document.getElementById("next").onclick = () => {
  currentMonth++;
  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  }
  render();
};

/* Render all */
function render() {
  renderCalendar();
  renderTasks();
}

render();

/* Register Service Worker */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("service-worker.js")
      .then((reg) => console.log("Service Worker registered", reg))
      .catch((err) => console.error("Service Worker registration failed", err));
  });
}
