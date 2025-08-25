let chart; // Global chart instance

// ---------------- API Helpers ----------------
async function fetchTasks() {
  const res = await fetch("/tasks/");
  const data = await res.json();
  return data;
}

async function createTask(task) {
  await fetch("/tasks/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task),
  });
}

async function updateTask(id, task) {
  await fetch(`/tasks/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task),
  });
}

async function removeTask(id) {
  await fetch(`/tasks/${id}`, { method: "DELETE" });
}

async function fetchInsights() {
  const res = await fetch("/insights/");
  return await res.json();
}

// ---------------- UI Actions ----------------
async function addTask() {
  const id = document.getElementById("taskId").value;
  const title = document.getElementById("taskTitle").value;
  const tags = document.getElementById("taskTags").value.split(",");
  if (!id || !title) return alert("ID and Title required!");

  const newTask = {
    id: parseInt(id),
    title: title,
    tags: tags,
    is_completed: false,
  };

  await createTask(newTask);
  await renderTasks();
}

async function toggleTask(id) {
  const res = await fetch(`/tasks/${id}`);
  const task = await res.json();
  if (task.error) return alert(task.error);

  task.is_completed = !task.is_completed;
  await updateTask(id, task);
  await renderTasks();
}

async function editTask(id) {
  const res = await fetch(`/tasks/${id}`);
  const task = await res.json();
  if (task.error) return alert(task.error);

  const newTitle = prompt("Edit Title:", task.title);
  const newTags = prompt("Edit Tags (comma separated):", task.tags.join(","));

  if (newTitle !== null) task.title = newTitle;
  if (newTags !== null) task.tags = newTags.split(",");

  await updateTask(id, task);
  await renderTasks();
}

async function deleteTask(id) {
  await removeTask(id);
  await renderTasks();
}

// ---------------- Rendering ----------------
async function renderTasks() {
  const tasks = await fetchTasks();
  const container = document.getElementById("tasks");
  container.innerHTML = "";

  tasks.forEach(t => {
    const div = document.createElement("div");
    div.className = "task" + (t.is_completed ? " done" : "");
    div.innerHTML = `
      <span>[${t.id}] ${t.title} (tags: ${t.tags.join(",")})</span>
      <button onclick="toggleTask('${t.id}')">${t.is_completed ? "Undo" : "Complete"}</button>
      <button onclick="editTask('${t.id}')">✏️</button>
      <button onclick="deleteTask('${t.id}')">❌</button>
    `;
    container.appendChild(div);
  });

  await updateDashboard();
}

async function updateDashboard() {
  const data = await fetchInsights();

  document.getElementById("totalTasks").textContent = data.total_tasks;
  document.getElementById("completedTasks").textContent = data.completed_tasks;
  document.getElementById("pendingTasks").textContent = data.pending_tasks;
  document.getElementById("streak").textContent = data.streak_days;
  document.getElementById("timeLeft").textContent = data.time_estimate_mins + " mins";

  updateChart(data.completed_tasks, data.pending_tasks);
}

function updateChart(completed, pending) {
  const ctx = document.getElementById("taskChart").getContext("2d");
  if (chart) chart.destroy(); 
  chart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Completed", "Pending"],
      datasets: [{
        data: [completed, pending],
        backgroundColor: ["#60a5fa", "#fcd34d"]
      }]
    },
    options: {
      responsive: false,
      plugins: {
        legend: { position: "bottom" }
      }
    }
  });
}

// ---------------- Init ----------------
window.onload = renderTasks;
