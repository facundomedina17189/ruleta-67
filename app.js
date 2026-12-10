const EUROPEAN_ORDER = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26
];
const RED_NUMBERS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const PAYOUTS = { straight: 35, split: 17, street: 11, corner: 8, line: 5 };
const REQUIRED_NUMBERS = { straight: 1, split: 2, street: 3, corner: 4, line: 6 };
const TYPE_NAMES = {
  straight: "Pleno",
  split: "Medio-pleno",
  street: "Calle",
  corner: "Cuadro",
  line: "Línea"
};
const OUTSIDE_BETS = {
  low: { label: "Menor · 1–18", payout: 1, numbers: range(1, 18) },
  even: { label: "Pares", payout: 1, numbers: range(1, 36).filter(n => n % 2 === 0) },
  red: { label: "Colorado", payout: 1, numbers: [...RED_NUMBERS] },
  black: { label: "Negro", payout: 1, numbers: range(1, 36).filter(n => !RED_NUMBERS.has(n)) },
  odd: { label: "Nones", payout: 1, numbers: range(1, 36).filter(n => n % 2 === 1) },
  high: { label: "Mayor · 19–36", payout: 1, numbers: range(19, 36) },
  dozen1: { label: "1.ª docena", payout: 2, numbers: range(1, 12) },
  dozen2: { label: "2.ª docena", payout: 2, numbers: range(13, 24) },
  dozen3: { label: "3.ª docena", payout: 2, numbers: range(25, 36) },
  column1: { label: "1.ª columna", payout: 2, numbers: range(1, 34).filter(n => (n - 1) % 3 === 0) },
  column2: { label: "2.ª columna", payout: 2, numbers: range(2, 35).filter(n => (n - 2) % 3 === 0) },
  column3: { label: "3.ª columna", payout: 2, numbers: range(3, 36).filter(n => (n - 3) % 3 === 0) }
};

const elements = {
  balance: document.querySelector("#balance"),
  chipPicker: document.querySelector("#chipPicker"),
  wheel: document.querySelector("#wheel"),
  wheelBall: document.querySelector("#wheelBall"),
  wheelNumbers: document.querySelector("#wheelNumbers"),
  resultNumber: document.querySelector("#resultNumber"),
  resultLabel: document.querySelector("#resultLabel"),
  resultDetail: document.querySelector("#resultDetail"),
  spinButton: document.querySelector("#spinButton"),
  spinLabel: document.querySelector("#spinLabel"),
  spinHint: document.querySelector("#spinHint"),
  numberBoard: document.querySelector("#numberBoard"),
  insideType: document.querySelector("#insideType"),
  addInsideBet: document.querySelector("#addInsideBet"),
  selectionMessage: document.querySelector("#selectionMessage"),
  betList: document.querySelector("#betList"),
  betCount: document.querySelector("#betCount"),
  totalStake: document.querySelector("#totalStake"),
  emptySlip: document.querySelector("#emptySlip"),
  clearBets: document.querySelector("#clearBets")
};

let balance = 1000;
let chipValue = 10;
let selectedNumbers = new Set();
let bets = [];
let isSpinning = false;
let wheelRotation = 0;
let betId = 0;

function range(start, end) {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

function formatMoney(value) {
  return `$${value.toLocaleString("es-AR")}`;
}

function getColor(number) {
  if (number === 0) return "green";
  return RED_NUMBERS.has(number) ? "red" : "black";
}

function createWheel() {
  EUROPEAN_ORDER.forEach((number, index) => {
    const label = document.createElement("span");
    const angle = index * (360 / EUROPEAN_ORDER.length);
    label.className = "wheel-number";
    label.dataset.index = index;
    label.textContent = number;
    label.style.transform = `rotate(${angle}deg) translateY(-${elements.wheel.clientWidth * 0.38}px) rotate(${-angle}deg)`;
    if (number === 0) label.style.color = "#a9e3b3";
    elements.wheelNumbers.append(label);
  });
}

function resizeWheelNumbers() {
  const radius = elements.wheel.clientWidth * 0.38;
  elements.wheelNumbers.querySelectorAll(".wheel-number").forEach(label => {
    const angle = Number(label.dataset.index) * (360 / EUROPEAN_ORDER.length);
    label.style.transform = `rotate(${angle}deg) translateY(-${radius}px) rotate(${-angle}deg)`;
  });
  elements.wheelBall.style.setProperty("--ball-orbit", `${elements.wheel.clientWidth * 0.39}px`);
}

function createBoard() {
  for (let number = 1; number <= 36; number += 1) {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = `number-cell ${getColor(number)}`;
    cell.dataset.number = number;
    cell.textContent = number;
    const column = 2 + Math.floor((number - 1) / 3);
    const row = 3 - ((number - 1) % 3);
    cell.style.gridColumn = String(column);
    cell.style.gridRow = String(row);
    cell.setAttribute("aria-label", `Número ${number}, ${getColor(number) === "red" ? "rojo" : "negro"}`);
    elements.numberBoard.append(cell);
  }

  range(1, 3).forEach(dozen => {
    const button = document.createElement("button");
    const first = (dozen - 1) * 12 + 1;
    const last = dozen * 12;
    button.type = "button";
    button.className = "outside-bet board-outside-bet";
    button.dataset.outside = `dozen${dozen}`;
    button.style.gridColumn = `${2 + (dozen - 1) * 4} / ${6 + (dozen - 1) * 4}`;
    button.style.gridRow = "4";
    button.innerHTML = `<span>${dozen}ª DOCENA</span><small>${first}–${last} · 2 A 1</small>`;
    elements.numberBoard.append(button);
  });

  range(1, 3).forEach(column => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "outside-bet board-outside-bet column-outside-bet";
    button.dataset.outside = `column${column}`;
    button.style.gridColumn = "14";
    button.style.gridRow = String(4 - column);
    button.innerHTML = "<span>2 A 1</span>";
    button.setAttribute("aria-label", `${column}ª columna, paga 2 a 1`);
    elements.numberBoard.append(button);
  });
}

function currentType() {
  return elements.insideType.value;
}

function selectionIsValid(type, numbers) {
  const sorted = [...numbers].sort((a, b) => a - b);
  if (sorted.length !== REQUIRED_NUMBERS[type]) return false;
  if (type === "straight") return true;

  const positions = sorted.map(number => number === 0 ? [-1, -1] : [Math.floor((number - 1) / 3), (number - 1) % 3]);
  if (type === "split") {
    if (sorted.includes(0)) return sorted.length === 2 && [1, 2, 3].includes(sorted.find(number => number !== 0));
    const [a, b] = positions;
    return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1;
  }
  if (sorted.includes(0)) return false;

  const rows = positions.map(position => position[0]);
  const columns = positions.map(position => position[1]);
  if (type === "street") return new Set(rows).size === 1 && sorted.every((number, index) => index === 0 || number === sorted[index - 1] + 1);
  if (type === "corner") {
    return new Set(rows).size === 2 &&
      Math.max(...rows) - Math.min(...rows) === 1 &&
      new Set(columns).size === 2 &&
      Math.max(...columns) - Math.min(...columns) === 1;
  }
  if (type === "line") {
    return new Set(rows).size === 2 &&
      Math.max(...rows) - Math.min(...rows) === 1 &&
      new Set(columns).size === 3;
  }
  return false;
}

function updateSelection() {
  const type = currentType();
  const selected = [...selectedNumbers];
  const valid = selectionIsValid(type, selected);
  const required = REQUIRED_NUMBERS[type];
  const cells = elements.numberBoard.querySelectorAll(".number-cell");
  cells.forEach(cell => {
    const number = Number(cell.dataset.number);
    cell.classList.toggle("selected", selectedNumbers.has(number));
    cell.setAttribute("aria-pressed", String(selectedNumbers.has(number)));
  });

  if (selected.length === 0) {
    elements.selectionMessage.textContent = `Selecciona ${required} ${required === 1 ? "número" : "números"} para ${TYPE_NAMES[type].toLowerCase()}.`;
  } else if (valid) {
    elements.selectionMessage.textContent = `${TYPE_NAMES[type]} listo · ${selected.sort((a, b) => a - b).join(", ")} · paga ${PAYOUTS[type]} a 1`;
  } else if (selected.length === required) {
    elements.selectionMessage.textContent = `Esa combinación no corresponde a ${TYPE_NAMES[type].toLowerCase()}. Ajusta los números.`;
  } else {
    elements.selectionMessage.textContent = `${selected.length} de ${required} números seleccionados.`;
  }

  elements.addInsideBet.disabled = !valid || isSpinning;
}

function updateSlip() {
  elements.betList.replaceChildren();
  const total = bets.reduce((sum, bet) => sum + bet.amount, 0);
  elements.balance.textContent = formatMoney(balance);
  elements.betCount.textContent = bets.length;
  elements.totalStake.textContent = `Total: ${formatMoney(total)}`;
  elements.emptySlip.hidden = bets.length > 0;
  elements.spinButton.disabled = bets.length === 0 || isSpinning;
  elements.clearBets.disabled = bets.length === 0 || isSpinning;
  elements.spinHint.textContent = bets.length === 0 ? "Coloca una apuesta para habilitar el giro" : `${bets.length} ${bets.length === 1 ? "apuesta lista" : "apuestas listas"} · ${formatMoney(total)} en juego`;

  bets.forEach(bet => {
    const item = document.createElement("li");
    item.className = "bet-item";
    const main = document.createElement("div");
    main.className = "bet-item-main";
    const chip = document.createElement("i");
    chip.className = `chip ${chipClass(bet.amount)}`;
    const description = document.createElement("div");
    const name = document.createElement("div");
    name.className = "bet-item-name";
    name.textContent = bet.label;
    const odds = document.createElement("div");
    odds.className = "bet-item-odds";
    odds.textContent = `${bet.payout} a 1`;
    description.append(name, odds);
    main.append(chip, description);
    const amount = document.createElement("span");
    amount.className = "bet-item-amount";
    amount.textContent = formatMoney(bet.amount);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-bet";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Retirar apuesta: ${bet.label}`);
    remove.addEventListener("click", () => removeBet(bet.id));
    item.append(main, amount, remove);
    elements.betList.append(item);
  });

  const numberBets = new Set(bets.flatMap(bet => bet.numbers));
  elements.numberBoard.querySelectorAll(".number-cell").forEach(cell => {
    cell.classList.toggle("in-slip", numberBets.has(Number(cell.dataset.number)));
  });
  renderBetMarkers();
}

function chipClass(amount) {
  return amount === 25 ? "chip-blue" : amount === 50 ? "chip-purple" : amount === 100 ? "chip-gold" : "";
}

function createBetMarker(bet, extraClass = "") {
  const marker = document.createElement("span");
  marker.className = `bet-marker ${extraClass}`.trim();
  marker.setAttribute("aria-label", `Ficha de ${formatMoney(bet.amount)}`);
  marker.title = `${bet.label}: ${formatMoney(bet.amount)}`;
  const chip = document.createElement("i");
  chip.className = `chip ${chipClass(bet.amount)}`;
  const amount = document.createElement("small");
  amount.textContent = formatMoney(bet.amount);
  marker.append(chip, amount);
  return marker;
}

function renderBetMarkers() {
  elements.numberBoard.querySelectorAll(".bet-marker").forEach(marker => marker.remove());
  document.querySelectorAll(".outside-bet .bet-marker").forEach(marker => marker.remove());

  const positions = bets.filter(bet => bet.type !== "outside");
  const stacks = new Map();
  positions.forEach(bet => {
    const coords = bet.numbers.map(number => {
      if (number === 0) {
        const pairedNumber = bet.numbers.find(value => value !== 0);
        const row = pairedNumber === undefined ? 2 : 3 - ((pairedNumber - 1) % 3);
        return { column: 1, row };
      }
      return { column: 2 + Math.floor((number - 1) / 3), row: 3 - ((number - 1) % 3) };
    });
    const columns = coords.map(coord => coord.column);
    const rows = coords.map(coord => coord.row);
    const touchesZero = bet.numbers.includes(0);
    const minColumn = touchesZero ? 1 : Math.min(...columns);
    const maxColumn = touchesZero ? 2 : Math.max(...columns);
    const minRow = Math.min(...rows);
    const maxRow = Math.max(...rows);
    const key = `${minColumn}:${maxColumn}:${minRow}:${maxRow}`;
    const stack = stacks.get(key) ?? 0;
    stacks.set(key, stack + 1);
    const marker = createBetMarker(bet, bet.numbers.length === 1 ? "single-marker" : "");
    marker.style.gridColumn = `${minColumn} / ${maxColumn + 1}`;
    marker.style.gridRow = `${minRow} / ${maxRow + 1}`;
    marker.style.setProperty("--stack", stack);
    elements.numberBoard.append(marker);
  });

  const outsideStacks = new Map();
  bets.filter(bet => bet.type === "outside").forEach(bet => {
    const target = document.querySelector(`[data-outside="${bet.outsideKey}"]`);
    if (!target) return;
    const stack = outsideStacks.get(bet.outsideKey) ?? 0;
    outsideStacks.set(bet.outsideKey, stack + 1);
    const marker = createBetMarker(bet, "outside-marker");
    marker.style.setProperty("--stack", stack);
    target.append(marker);
  });
}

function placeBet({ label, numbers, payout, type = "outside", outsideKey = null }) {
  if (isSpinning || chipValue > balance) return;
  balance -= chipValue;
  bets.push({
    id: ++betId,
    label,
    numbers,
    payout,
    amount: chipValue,
    type,
    outsideKey
  });
  selectedNumbers.clear();
  updateSelection();
  updateSlip();
}

function removeBet(id) {
  if (isSpinning) return;
  const index = bets.findIndex(bet => bet.id === id);
  if (index === -1) return;
  balance += bets[index].amount;
  bets.splice(index, 1);
  updateSlip();
}

function setResult(number, label, detail) {
  elements.resultNumber.textContent = number;
  elements.resultNumber.className = `result-number ${getColor(number)}`;
  elements.resultLabel.textContent = label;
  elements.resultDetail.textContent = detail;
}

function spin() {
  if (isSpinning || bets.length === 0) return;
  isSpinning = true;
  elements.spinButton.disabled = true;
  elements.clearBets.disabled = true;
  elements.spinLabel.textContent = "GIRANDO…";
  elements.spinHint.textContent = "No va más…";
  elements.wheelBall.style.left = "50%";
  elements.wheelBall.style.top = "50%";
  elements.wheelBall.style.transform = "translate(-50%, -50%)";
  resizeWheelNumbers();
  elements.wheel.classList.add("spinning");
  selectedNumbers.clear();
  updateSelection();

  const result = Math.floor(Math.random() * 37);
  const resultIndex = EUROPEAN_ORDER.indexOf(result);
  const slotAngle = 360 / EUROPEAN_ORDER.length;
  const targetAngle = 360 * (5 + Math.floor(Math.random() * 3)) + (360 - resultIndex * slotAngle);
  wheelRotation += targetAngle;
  elements.wheelNumbers.style.transform = `rotate(${wheelRotation}deg)`;

  window.setTimeout(() => {
    elements.wheel.classList.remove("spinning");
    elements.wheelBall.style.left = "50%";
    elements.wheelBall.style.top = "10%";
    elements.wheelBall.style.transform = "translate(-50%, -50%)";
    const winners = bets.filter(bet => bet.numbers.includes(result));
    const winnings = winners.reduce((sum, bet) => sum + bet.amount * (bet.payout + 1), 0);
    const net = winnings - bets.reduce((sum, bet) => sum + bet.amount, 0);
    balance += winnings;
    const resultColor = getColor(result);
    const colorName = resultColor === "red" ? "Colorado" : resultColor === "black" ? "Negro" : "Verde";
    const summary = winners.length
      ? `${winners.length} ${winners.length === 1 ? "apuesta ganadora" : "apuestas ganadoras"} · ${net >= 0 ? "+" : ""}${formatMoney(net)}`
      : "Esta vez no hubo apuestas ganadoras";
    setResult(result, `${colorName.toUpperCase()} · ${result % 2 === 0 && result !== 0 ? "PAR" : result === 0 ? "CERO" : "IMPAR"}`, summary);
    elements.wheel.classList.remove("spinning");
    isSpinning = false;
    bets = [];
    updateSelection();
    updateSlip();
    elements.spinLabel.textContent = "GIRAR DE NUEVO";
  }, 4300);
}

elements.chipPicker.addEventListener("click", event => {
  const option = event.target.closest(".chip-option");
  if (!option) return;
  chipValue = Number(option.dataset.value);
  elements.chipPicker.querySelectorAll(".chip-option").forEach(button => {
    const selected = button === option;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
});

elements.numberBoard.addEventListener("click", event => {
  const cell = event.target.closest(".number-cell");
  if (!cell || isSpinning) return;
  const number = Number(cell.dataset.number);
  if (selectedNumbers.has(number)) {
    selectedNumbers.delete(number);
  } else {
    const required = REQUIRED_NUMBERS[currentType()];
    if (selectedNumbers.size >= required) selectedNumbers.clear();
    selectedNumbers.add(number);
  }
  updateSelection();
});

elements.insideType.addEventListener("change", () => {
  selectedNumbers.clear();
  updateSelection();
});

elements.addInsideBet.addEventListener("click", () => {
  const type = currentType();
  const numbers = [...selectedNumbers].sort((a, b) => a - b);
  if (!selectionIsValid(type, numbers)) return;
  placeBet({
    label: `${TYPE_NAMES[type]} · ${numbers.join(", ")}`,
    numbers,
    payout: PAYOUTS[type],
    type
  });
});

document.addEventListener("click", event => {
  const button = event.target.closest("[data-outside]");
  if (!button || isSpinning) return;
  const bet = OUTSIDE_BETS[button.dataset.outside];
  if (!bet) return;
  placeBet({ label: bet.label, numbers: bet.numbers, payout: bet.payout, outsideKey: button.dataset.outside });
});

elements.clearBets.addEventListener("click", () => {
  if (isSpinning) return;
  balance += bets.reduce((sum, bet) => sum + bet.amount, 0);
  bets = [];
  updateSlip();
});

elements.spinButton.addEventListener("click", spin);
createWheel();
createBoard();
resizeWheelNumbers();
window.addEventListener("resize", resizeWheelNumbers);
updateSelection();
updateSlip();
