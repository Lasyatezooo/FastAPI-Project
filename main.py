"""
TaskChef Backend - FastAPI Task Management System
Now with JSON persistence
"""

import json
import os
from fastapi import FastAPI
from pydantic import BaseModel
from fastapi.staticfiles import StaticFiles
from datetime import datetime

# Path to the JSON file for persistence
TASKS_FILE = "tasks.json"

# Initialize FastAPI application
app = FastAPI()

# ---------------- JSON Persistence Helpers ----------------
def load_tasks():
    """Load tasks from JSON file if it exists"""
    if os.path.exists(TASKS_FILE):
        with open(TASKS_FILE, "r") as f:
            return json.load(f)
    return []

def save_tasks():
    """Save current tasks to JSON file"""
    with open(TASKS_FILE, "w") as f:
        json.dump(tasks, f, indent=4)

# Load tasks initially
tasks = load_tasks()

# ---------------- Task Model ----------------
class Task(BaseModel):
    id: int
    title: str
    tags: list[str]
    is_completed: bool = False
    created_at: str = datetime.now().strftime("%Y-%m-%d")
    completed_at: str | None = None


# ---------------- CRUD ENDPOINTS ----------------
@app.get("/tasks/")
def get_tasks():
    return tasks

@app.get("/tasks/{task_id}")
def get_task(task_id: int):
    for t in tasks:
        if t["id"] == task_id:
            return t
    return {"error": "Task not found"}

@app.post("/tasks/")
def add_task(task: Task):
    tasks.append(task.model_dump())
    save_tasks()
    return {"message": "Task added!"}

@app.put("/tasks/{task_id}")
def update_task(task_id: int, task: Task):
    for i, t in enumerate(tasks):
        if t["id"] == task_id:
            updated = task.model_dump()
            if updated["is_completed"] and not updated.get("completed_at"):
                updated["completed_at"] = datetime.now().strftime("%Y-%m-%d")
            if not updated["is_completed"]:
                updated["completed_at"] = None
            tasks[i] = updated
            save_tasks()
            return {"message": "Task updated!"}
    return {"error": "Task not found"}

@app.delete("/tasks/{task_id}")
def delete_task(task_id: int):
    global tasks
    tasks = [t for t in tasks if t["id"] != task_id]
    save_tasks()
    return {"message": "Task deleted!"}


# ---------------- INSIGHTS ----------------
@app.get("/insights/")
def get_insights():
    total = len(tasks)
    completed = sum(1 for t in tasks if t["is_completed"])
    pending = total - completed
    time_estimate = pending * 30  

    priorities = [
        {"id": t["id"], "priority": len(t["tags"]) * 10 + (20 if not t["is_completed"] else 0)}
        for t in tasks
    ]

    dates = sorted({t["completed_at"] for t in tasks if t.get("completed_at")})
    streak = 0
    if dates:
        streak = 1
        for i in range(1, len(dates)):
            prev = datetime.strptime(dates[i-1], "%Y-%m-%d")
            curr = datetime.strptime(dates[i], "%Y-%m-%d")
            streak = streak + 1 if (curr - prev).days == 1 else 1

    return {
        "total_tasks": total,
        "completed_tasks": completed,
        "pending_tasks": pending,
        "time_estimate_mins": time_estimate,
        "priorities": priorities,
        "streak_days": streak,
    }

# ---------------- STATIC FILE SERVING ----------------
app.mount("/", StaticFiles(directory="static", html=True), name="static")

