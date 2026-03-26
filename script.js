const taskInput = document.getElementById("taskInput");
const addBtn = document.getElementById("addBtn");
const clearAllBtn = document.getElementById("clearAllBtn");
const taskTable = document.getElementById("taskTable");
const searchInput = document.getElementById("searchInput");
const themeToggle = document.getElementById("themeToggle");
const exportBtn = document.getElementById("exportBtn");

const totalCountEl = document.getElementById("totalCount");
const pendingCountEl = document.getElementById("pendingCount");
const doneCountEl = document.getElementById("doneCount");

const dingSound = document.getElementById("dingSound");
const popSound = document.getElementById("popSound");

let currentFilter = "All";

// --- THEME MEMORY ---
function applySavedTheme() {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "light") {
        document.body.classList.add("light-mode");
        if(themeToggle) themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
}

if(themeToggle) {
    themeToggle.onclick = () => {
        const isLight = document.body.classList.toggle("light-mode");
        localStorage.setItem("theme", isLight ? "light" : "dark");
        themeToggle.innerHTML = isLight ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    };
}

// Initial Load
window.addEventListener("DOMContentLoaded", () => {
    applySavedTheme();
    if(taskTable) loadTasks();
});

// --- EXPORT PDF ---
if(exportBtn) {
    exportBtn.onclick = () => {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        doc.text("To Do Task Manager - List", 14, 15);
        doc.autoTable({
            html: '#myTable',
            startY: 25,
            columns: [ {header: '#', dataKey: 0}, {header: 'Task Description', dataKey: 1}, {header: 'Status', dataKey: 2} ],
            headStyles: { fillColor: [0, 217, 255], textColor: [0, 0, 0] }
        });
        doc.save("TaskList.pdf");
    };
}

// --- TASK CORE ---
if(addBtn) {
    addBtn.onclick = () => {
        const val = taskInput.value.trim();
        if (!val) return Swal.fire("Required", "Please enter a task.", "warning");
        addTaskRow(val, "Pending");
        taskInput.value = ""; if(popSound) popSound.play();
    };
    taskInput.onkeypress = (e) => { if (e.key === "Enter") addBtn.click(); };
}

function addTaskRow(taskValue, status = "Pending") {
    const noRow = document.getElementById("noTasks"); if (noRow) noRow.remove();
    const row = document.createElement("tr");
    row.innerHTML = `
        <td></td>
        <td style="text-align: left;">${taskValue}</td>
        <td><button class="status-btn" style="color: ${status === 'Done' ? 'lime' : 'orange'}">${status}</button></td>
        <td>
            <button class="edit-btn"><i class="fa-solid fa-pen"></i></button>
            <button class="delete-btn"><i class="fa-solid fa-trash"></i></button>
        </td>
    `;
    const sBtn = row.querySelector(".status-btn");
    sBtn.onclick = () => {
        const isD = sBtn.textContent === "Pending";
        sBtn.textContent = isD ? "Done" : "Pending";
        sBtn.style.color = isD ? "lime" : "orange";
        if (isD && dingSound) dingSound.play();
        saveTasks(); updateStats(); applyFilter(currentFilter);
    };
    row.querySelector(".edit-btn").onclick = async () => {
        const { value: newT } = await Swal.fire({ title: 'Edit Task', input: 'text', inputValue: row.children[1].textContent, showCancelButton: true });
        if (newT) { row.children[1].textContent = newT.trim(); saveTasks(); }
    };
    row.querySelector(".delete-btn").onclick = () => {
        Swal.fire({ title: 'Delete?', icon: 'warning', showCancelButton: true }).then(res => {
            if (res.isConfirmed) { row.remove(); updateNumbers(); saveTasks(); updateStats(); if (taskTable.children.length === 0) showNoTasks(); }
        });
    };
    taskTable.appendChild(row);
    updateNumbers(); saveTasks(); updateStats();
}

function updateNumbers() { if(taskTable) taskTable.querySelectorAll("tr:not(#noTasks)").forEach((r, i) => r.children[0].textContent = i + 1); }

function updateStats() {
    if(!taskTable) return;
    const rows = taskTable.querySelectorAll("tr:not(#noTasks)");
    const total = rows.length;
    const done = [...rows].filter(r => r.querySelector(".status-btn").textContent === "Done").length;
    if(totalCountEl) totalCountEl.textContent = total;
    if(pendingCountEl) pendingCountEl.textContent = total - done;
    if(doneCountEl) doneCountEl.textContent = done;
}

function saveTasks() {
    const tasks = [];
    taskTable.querySelectorAll("tr:not(#noTasks)").forEach(row => {
        tasks.push({ name: row.children[1].textContent, status: row.querySelector(".status-btn").textContent });
    });
    localStorage.setItem("simple-tasks-final", JSON.stringify(tasks));
}

function loadTasks() {
    const saved = JSON.parse(localStorage.getItem("simple-tasks-final")) || [];
    taskTable.innerHTML = "";
    if (saved.length === 0) return showNoTasks();
    saved.forEach(t => addTaskRow(t.name, t.status));
}

function showNoTasks() { if(taskTable) taskTable.innerHTML = `<tr id="noTasks"><td colspan="4">No tasks yet.</td></tr>`; updateStats(); }

function applyFilter(f) {
    currentFilter = f;
    taskTable.querySelectorAll("tr:not(#noTasks)").forEach(r => {
        const s = r.querySelector(".status-btn").textContent;
        r.style.display = (f === "All" || s === f) ? "" : "none";
    });
}

if(document.getElementById("totalBox")) document.getElementById("totalBox").onclick = () => applyFilter("All");
if(document.getElementById("pendingBox")) document.getElementById("pendingBox").onclick = () => applyFilter("Pending");
if(document.getElementById("doneBox")) document.getElementById("doneBox").onclick = () => applyFilter("Done");

if(clearAllBtn) {
    clearAllBtn.onclick = () => {
        if (taskTable.querySelector("#noTasks")) return;
        Swal.fire({ title: 'Wipe all tasks?', icon: 'warning', showCancelButton: true }).then(res => {
            if (res.isConfirmed) { taskTable.innerHTML = ""; saveTasks(); updateStats(); showNoTasks(); }
        });
    };
}
if(searchInput) {
    searchInput.onkeyup = () => {
        const v = searchInput.value.toLowerCase();
        taskTable.querySelectorAll("tr:not(#noTasks)").forEach(r => r.style.display = r.children[1].textContent.toLowerCase().includes(v) ? "" : "none");
    };
}