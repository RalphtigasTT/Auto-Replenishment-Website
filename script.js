let selections = {};
let historyStack = [];
let currentAllocationIndex = 0;
let allocationList = [];

/* ADD ROW */

function addRow() {
  let table = document
    .getElementById("stockTable")
    .getElementsByTagName("tbody")[0];

  let row = table.insertRow();

  for (let i = 0; i < 4; i++) {
    let cell = row.insertCell(i);
    cell.contentEditable = "true";
  }
}

/* COPY */

function copyColumn(colIndex) {
  const table = document.getElementById("stockTable");
  let text = "";

  for (let row of table.tBodies[0].rows) {
    text += row.cells[colIndex].innerText + "\n";
  }

  navigator.clipboard.writeText(text.trim());
}

/* PASTE */

async function pasteColumn(colIndex) {
  const table = document.getElementById("stockTable");
  const text = await navigator.clipboard.readText();
  const lines = text.split(/\r?\n/);

  while (table.tBodies[0].rows.length < lines.length) addRow();

  for (let i = 0; i < table.tBodies[0].rows.length; i++) {
    table.tBodies[0].rows[i].cells[colIndex].innerText =
      i < lines.length ? lines[i] : "";
  }
}

/* PACK SIZE DETECTION */

function extractPackSize(name) {
  let match = name.match(/(\d+)\s*'?s/i);
  if (match) return parseInt(match[1]);
  return 1;
}

/* NUMBER COLOR */

function highlightNumbers(text) {
  let packMatch = text.match(/(\d+)\s*'?s/i);
  let packNumber = null;

  if (packMatch) packNumber = packMatch[1];

  return text.replace(/\d+/g, function (num) {
    if (num === packNumber)
      return "<span class='packNumber'>" + num + "</span>";

    return "<span class='redNumber'>" + num + "</span>";
  });
}

/* MAIN CALCULATION */

function calculate() {
  let stockTable = document
    .getElementById("stockTable")
    .getElementsByTagName("tbody")[0];

  let stocks = {};
  let allocations = {};

  for (let row of stockTable.rows) {
    let stockName = row.cells[0].innerText.trim();
    let stockQty = parseFloat(row.cells[1].innerText);

    let allocName = row.cells[2].innerText.trim();
    let allocQty = parseFloat(row.cells[3].innerText);

    if (stockName) stocks[stockName] = stockQty || 0;
    if (allocName) allocations[allocName] = allocQty || 0;
  }

  allocationList = Object.keys(allocations);

  currentAllocationIndex = 0;

  processAllocation(stocks, allocations);
}

/* PROCESS ALLOCATION */

function processAllocation(stocks, allocations) {
  if (currentAllocationIndex >= allocationList.length) {
    finishCalculation(stocks, allocations);
    return;
  }

  let name = allocationList[currentAllocationIndex];

  // Exact match check
  if (stocks[name] !== undefined) {
    // Automatically select this stock
    selections[name] = [name];
    historyStack.push(currentAllocationIndex);
    currentAllocationIndex++;
    calculateNext();
    return;
  }

  // Existing partial-match logic
  let matches = [];
  let firstWord = name.split(" ")[0].toLowerCase();

  for (let key in stocks) {
    if (key.toLowerCase().startsWith(firstWord)) {
      matches.push({ name: key, qty: stocks[key] });
    }
  }

  showStockModal(name, matches);
}

/* MODAL */

function showStockModal(allocationName, matches) {
  let modal = document.getElementById("stockModal");
  let buttons = document.getElementById("modalButtons");

  buttons.innerHTML = "";

  document.getElementById("modalTitle").innerHTML =
    highlightNumbers(allocationName);

  /* PACK INDICATOR */

  let pack = extractPackSize(allocationName);

  document.getElementById("packIndicator").innerHTML =
    "Pack Size: <span class='packNumber'>" + pack + "</span>";

  document.getElementById("progressCounter").innerText =
    currentAllocationIndex + 1 + " / " + allocationList.length;

  matches.forEach((match) => {
    let btn = document.createElement("button");

    btn.innerHTML = highlightNumbers(match.name) + " (Stock:" + match.qty + ")";

    btn.onclick = () => {
      btn.classList.toggle("selected");
    };

    buttons.appendChild(btn);
  });

  modal.style.display = "flex";
}

/* CONFIRM */

function confirmSelection() {
  let modal = document.getElementById("stockModal");

  let selected = [];
  document.querySelectorAll("#modalButtons button.selected").forEach((btn) => {
    selected.push(btn.innerText);
  });

  // Only save selection if user actually picked something
  if (selected.length > 0) {
    selections[allocationList[currentAllocationIndex]] = selected;
    localStorage.setItem("stockSelections", JSON.stringify(selections));
  }

  historyStack.push(currentAllocationIndex); // Save history even if skipped
  currentAllocationIndex++;

  modal.style.display = "none";

  calculateNext(); // Move to next allocation
}

/* NEXT */

function calculateNext() {
  let stockTable = document
    .getElementById("stockTable")
    .getElementsByTagName("tbody")[0];

  let stocks = {};
  let allocations = {};

  for (let row of stockTable.rows) {
    let stockName = row.cells[0].innerText.trim();
    let stockQty = parseFloat(row.cells[1].innerText);

    let allocName = row.cells[2].innerText.trim();
    let allocQty = parseFloat(row.cells[3].innerText);

    if (stockName) stocks[stockName] = stockQty || 0;
    if (allocName) allocations[allocName] = allocQty || 0;
  }

  processAllocation(stocks, allocations);
}

/* BACK */

function goBack() {
  if (historyStack.length === 0) return;

  currentAllocationIndex = historyStack.pop();

  calculateNext();
}

/* FINISH */

function finishCalculation(stocks, allocations) {
  let resultTable = document.getElementById("resultTable").tBodies[0];

  resultTable.innerHTML = "";

  for (let alloc in selections) {
    let selectedStocks = selections[alloc];
    let totalStock = 0;

    selectedStocks.forEach((name) => {
      let clean = name.split("(Stock")[0].trim();
      totalStock += stocks[clean] || 0;
    });

    let allocQty = allocations[alloc];
    let pack = extractPackSize(alloc);
    let required = allocQty * pack;

    if (totalStock >= required) continue;

    let missing = required - totalStock;
    let order = Math.ceil(missing / pack);

    let row = resultTable.insertRow();

    row.insertCell(0).innerText = alloc;
    row.insertCell(1).innerText = order;
  }
}

/* CONTINUE */

function continueSelection() {
  let saved = localStorage.getItem("stockSelections");

  if (!saved) return alert("No saved selection");

  selections = JSON.parse(saved);

  calculate();
}
