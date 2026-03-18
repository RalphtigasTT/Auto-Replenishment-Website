// ===== Firebase Setup =====
const firebaseConfig = {
  apiKey: "AIzaSyCfA2Q7OM3JmOQkyBP6OaPLmqIU_txSbqE",
  authDomain: "franchiseeallocation.firebaseapp.com",
  projectId: "franchiseeallocation",
  storageBucket: "franchiseeallocation.firebasestorage.app",
  messagingSenderId: "213351720167",
  appId: "1:213351720167:web:c5fafd434062dcbdd22e42",
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

let undoStack = [];
let stores = [];
let currentStoreId = null;

// BUTTON EVENTS
document.getElementById("addStoreBtn").onclick = addStore;
document.getElementById("saveStoreNamesBtn").onclick = saveStoreNames;
document.getElementById("addRowBtn").onclick = addRow;
document.getElementById("saveAllocationsBtn").onclick = saveAllocations;
document.getElementById("undoDeleteBtn").onclick = undoDelete;

// ===== FUNCTIONS =====

// LOAD STORES
async function loadStores() {
  const snapshot = await db.collection("stores").get();
  stores = [];
  snapshot.forEach((doc) => {
    const data = doc.data();
    stores.push({
      id: doc.id,
      name: data.name,
      allocations: data.allocations || [],
    });
  });
  renderStores();
}

// RENDER STORES
function renderStores() {
  const container = document.getElementById("storeButtons");
  container.innerHTML = "";

  stores.forEach((store, index) => {
    const card = document.createElement("div");
    card.className = "storeCard";

    const name = document.createElement("input");
    name.value = store.name;
    name.onchange = () => {
      store.name = name.value.trim();
    };

    const open = document.createElement("button");
    open.innerText = "Open";
    open.onclick = () => openStore(index);

    const del = document.createElement("button");
    del.innerText = "Delete";
    del.className = "deleteBtn";
    del.onclick = async () => {
      if (!confirm("Delete store?")) return;
      undoStack.push(store);
      await db.collection("stores").doc(store.id).delete();
      loadStores();
    };

    card.appendChild(name);
    card.appendChild(open);
    card.appendChild(del);
    container.appendChild(card);
  });
}

// ADD STORE
async function addStore() {
  await db.collection("stores").add({
    name: "New Store",
    allocations: [],
  });
  loadStores();
}

// OPEN STORE
function openStore(index) {
  currentStoreId = index;
  const store = stores[index];
  document.getElementById("storeTitle").innerText = store.name;

  const table = document.getElementById("allocationDB").tBodies[0];
  table.innerHTML = "";
  store.allocations.forEach((a) => createRow(a.item_name, a.qty));
}

// CREATE ROW
function createRow(item = "", qty = "") {
  const table = document.getElementById("allocationDB").tBodies[0];
  const row = table.insertRow();
  const itemCell = row.insertCell(0);
  const qtyCell = row.insertCell(1);
  itemCell.contentEditable = true;
  qtyCell.contentEditable = true;
  itemCell.style.textAlign = "center";
  qtyCell.style.textAlign = "center";
  itemCell.innerText = item;
  qtyCell.innerText = qty;
}

// ADD ROW
function addRow() {
  if (currentStoreId === null) {
    alert("Select a store first");
    return;
  }
  createRow();
}

// PASTE COLUMN
async function pasteColumn(colIndex) {
  const text = await navigator.clipboard.readText();
  const values = text.split("\n");
  const table = document.getElementById("allocationDB").tBodies[0];

  values.forEach((value, i) => {
    if (!table.rows[i]) createRow();
    table.rows[i].cells[colIndex].innerText = value.trim();
  });
}

// COPY COLUMN
function copyColumn(colIndex) {
  const table = document.getElementById("allocationDB").tBodies[0];
  let text = "";
  for (let row of table.rows) {
    text += row.cells[colIndex].innerText.trim() + "\n";
  }
  navigator.clipboard.writeText(text).then(() => {
    alert("Column copied to clipboard!");
  });
}

// SAVE ALLOCATIONS
async function saveAllocations() {
  if (currentStoreId === null) {
    alert("Select store first");
    return;
  }
  const table = document.getElementById("allocationDB").tBodies[0];
  const store = stores[currentStoreId];
  const allocations = [];

  for (let row of table.rows) {
    const item = row.cells[0].innerText.trim();
    const qty = parseInt(row.cells[1].innerText.trim()) || 0;
    if (!item) continue;
    allocations.push({ item_name: item, qty });
  }

  await db.collection("stores").doc(store.id).update({ allocations });
  alert("Allocations saved");
  loadStores();
}

// SAVE STORE NAMES
async function saveStoreNames() {
  for (let s of stores) {
    await db.collection("stores").doc(s.id).update({ name: s.name });
  }
  alert("Store names saved");
}

// UNDO DELETE
async function undoDelete() {
  if (undoStack.length === 0) {
    alert("Nothing to undo");
    return;
  }
  const store = undoStack.pop();
  await db.collection("stores").add({
    name: store.name,
    allocations: store.allocations,
  });
  loadStores();
}

// INIT
loadStores();
