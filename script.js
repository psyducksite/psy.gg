// =====================
// FIREBASE CONFIG
// =====================
const ADMIN_PASSWORD = "Keypsyduck";

firebase.initializeApp({
  apiKey: "AIzaSyD28m94YnhNi2Y1zyNl_5ncbnZlQD_bI8c",
  authDomain: "psy-gg-tournaments.firebaseapp.com",
  projectId: "psy-gg-tournaments"
});

const db = firebase.firestore();

// =====================
// DOM ELEMENTS
// =====================
const container = document.getElementById("tournaments");
const statusText = document.getElementById("site-status");
const statusDot = document.getElementById("status-dot");

const adminLocked = document.getElementById("admin-locked");
const adminUnlocked = document.getElementById("admin-unlocked");

const tNameInput = document.getElementById("t-name");
const tTimeInput = document.getElementById("t-time");
const tRulesInput = document.getElementById("t-rules");
const tStatusSelect = document.getElementById("t-status");

const toggleBtn = document.getElementById("toggle-status");
const clearBtn = document.getElementById("clear-tournaments");

// =====================
// ADMIN LOGIN
// =====================
function unlockAdmin() {
  const pass = document.getElementById("admin-password").value;
  if (pass !== ADMIN_PASSWORD) {
    alert("Wrong password");
    return;
  }
  adminLocked.classList.add("hidden");
  adminUnlocked.classList.remove("hidden");
  renderTournaments();
}

function lockAdmin() {
  adminUnlocked.classList.add("hidden");
  adminLocked.classList.remove("hidden");
}

// =====================
// SITE STATUS
// =====================
async function loadSiteStatus() {
  const doc = await db.collection("meta").doc("siteStatus").get();
  const status = doc.exists ? doc.data().status : "online";
  updateSiteStatusDisplay(status);
}

function updateSiteStatusDisplay(status) {
  if (status === "online") {
    statusText.textContent = "Online";
    statusText.style.color = "#7dffb3";
    statusDot.style.background = "#7dffb3";
  } else {
    statusText.textContent = "Offline";
    statusText.style.color = "#ff6b6b";
    statusDot.style.background = "#ff6b6b";
  }
}

// Toggle Online/Offline with admin password
toggleBtn.addEventListener("click", async () => {
  const pass = prompt("Enter admin password to toggle site status:");
  if (pass !== ADMIN_PASSWORD) {
    alert("Incorrect password. Only admins can change site status.");
    return;
  }
  const docRef = db.collection("meta").doc("siteStatus");
  const current = statusText.textContent.toLowerCase();
  const next = current === "online" ? "offline" : "online";
  await docRef.set({ status: next });
  updateSiteStatusDisplay(next);
});

// =====================
// TOURNAMENTS
// =====================
async function renderTournaments() {
  container.innerHTML = "";
  const snapshot = await db.collection("tournaments").orderBy("timestamp", "desc").get();
  snapshot.forEach(doc => {
    const t = doc.data();
    const id = doc.id;

    const card = document.createElement("div");
    card.className = "card" + (t.status === "Completed" ? " completed" : "");
    card.innerHTML = `
      <h2>${t.name}</h2>
      <p>🕒 ${t.time}</p>
      <p class="rules">📜 ${t.rules}</p>
      <span class="badge">${t.status}</span>
      <div class="admin-controls hidden" data-admin>
        <select onchange="updateTournamentStatus('${id}', this.value)">
          <option ${t.status==="Upcoming"?"selected":""}>Upcoming</option>
          <option ${t.status==="In Progress"?"selected":""}>In Progress</option>
          <option ${t.status==="Completed"?"selected":""}>Completed</option>
        </select>
        <button onclick="deleteTournament('${id}')">🗑 Delete</button>
      </div>
    `;
    container.appendChild(card);
  });

  // Show admin controls if admin unlocked
  if (!adminUnlocked.classList.contains("hidden")) {
    document.querySelectorAll("[data-admin]").forEach(el => el.classList.remove("hidden"));
  }
}

// Add tournament
async function addTournament() {
  const name = tNameInput.value.trim();
  const time = tTimeInput.value.trim();
  const rules = tRulesInput.value.trim();
  const status = tStatusSelect.value;

  if (!name || !time || !rules) {
    alert("Fill all fields");
    return;
  }

  await db.collection("tournaments").add({
    name,
    time,
    rules,
    status,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  });

  tNameInput.value = "";
  tTimeInput.value = "";
  tRulesInput.value = "";
  tStatusSelect.value = "Upcoming";

  renderTournaments();
}

// Update status
async function updateTournamentStatus(id, newStatus) {
  await db.collection("tournaments").doc(id).update({ status: newStatus });
  renderTournaments();
}

// Delete tournament
async function deleteTournament(id) {
  await db.collection("tournaments").doc(id).delete();
  renderTournaments();
}

// Clear all tournaments
clearBtn.addEventListener("click", async () => {
  const pass = prompt("Enter admin password to clear all tournaments:");
  if (pass !== ADMIN_PASSWORD) {
    alert("Incorrect password.");
    return;
  }
  if (!confirm("Are you sure you want to delete ALL tournaments?")) return;

  const snapshot = await db.collection("tournaments").get();
  const batch = db.batch();
  snapshot.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
  renderTournaments();
});

// =====================
// INIT
// =====================
loadSiteStatus();
renderTournaments();
