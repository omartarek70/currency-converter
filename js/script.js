let amount = document.getElementById("num");
let from = document.getElementById("from");
let to = document.getElementById("to");
let result = document.getElementById("res");
let btn = document.querySelector(".btn button");

const RATE_URL = "https://open.er-api.com/v6/latest/";
const DEFAULT_FROM = "USD";
const DEFAULT_TO = "EGP";
const FALLBACK_CODES = ["USD", "EGP", "EUR"];

let namesEn = null;
let namesAr = null;
try { namesEn = new Intl.DisplayNames(["en"], { type: "currency" }); } catch (error) { namesEn = null; }
try { namesAr = new Intl.DisplayNames(["ar"], { type: "currency" }); } catch (error) { namesAr = null; }

function nameOf(displayNames, code) {
  if (!displayNames) return "";
  try {
    let name = displayNames.of(code);
    return !name || name === code ? "" : name;
  } catch (error) {
    return "";
  }
}

const pickers = {};

function buildPicker(hidden) {
  let root = hidden.closest(".pick");
  let picker = {
    hidden: hidden,
    root: root,
    button: root.querySelector(".pick__btn"),
    code: root.querySelector(".pick__code"),
    panel: root.querySelector(".pick__panel"),
    search: root.querySelector(".pick__search"),
    list: root.querySelector(".pick__list"),
    empty: root.querySelector(".pick__empty"),
    items: []
  };

  picker.button.addEventListener("click", function (event) {
    event.stopPropagation();
    if (picker.panel.hidden) {
      openPicker(picker);
    } else {
      closePicker(picker);
    }
  });

  picker.search.addEventListener("input", function () {
    filterPicker(picker, picker.search.value);
  });

  picker.search.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      event.preventDefault();
      let first = picker.list.querySelector(".pick__item");
      if (first) choose(picker, first.dataset.code);
    } else if (event.key === "Escape") {
      closePicker(picker);
      picker.button.focus();
    }
  });

  picker.root.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closePicker(picker);
  });

  pickers[hidden.id] = picker;
  return picker;
}

function choose(picker, code) {
  setPickerValue(picker, code);
  closePicker(picker);
  convert();
}

function setPickerValue(picker, code) {
  picker.hidden.value = code;
  picker.code.textContent = code;
  Array.prototype.forEach.call(picker.list.children, function (item) {
    item.setAttribute("aria-selected", item.dataset.code === code ? "true" : "false");
  });
}

function openPicker(picker) {
  Object.keys(pickers).forEach(function (key) {
    if (pickers[key] !== picker) closePicker(pickers[key]);
  });
  picker.panel.hidden = false;
  picker.button.setAttribute("aria-expanded", "true");
  picker.search.value = "";
  filterPicker(picker, "");
  picker.search.focus();
}

function closePicker(picker) {
  picker.panel.hidden = true;
  picker.button.setAttribute("aria-expanded", "false");
}

function filterPicker(picker, term) {
  let query = term.trim().toLowerCase();
  let matches = [];

  picker.items.forEach(function (item) {
    let code = item.dataset.code.toLowerCase();
    let score = -1;
    if (query === "") score = 3;
    else if (code === query) score = 0;
    else if (code.indexOf(query) === 0) score = 1;
    else if (item.dataset.search.indexOf(query) !== -1) score = 2;
    if (score >= 0) matches.push([score, item]);
  });

  matches.sort(function (a, b) {
    return a[0] - b[0] || a[1].dataset.code.localeCompare(b[1].dataset.code);
  });

  picker.list.textContent = "";
  matches.forEach(function (pair) {
    picker.list.appendChild(pair[1]);
  });
  picker.empty.hidden = matches.length > 0;
}

function fillPickers(codes) {
  ["from", "to"].forEach(function (id) {
    let picker = pickers[id];
    let keep = picker.hidden.value;
    picker.list.textContent = "";
    picker.items = [];

    codes.forEach(function (code) {
      let english = nameOf(namesEn, code);
      let arabic = nameOf(namesAr, code);
      let item = document.createElement("li");
      item.className = "pick__item";
      item.setAttribute("role", "option");
      item.dataset.code = code;
      item.dataset.search = (code + " " + english + " " + arabic).toLowerCase();

      let codeSpan = document.createElement("span");
      codeSpan.className = "pick__item-code";
      codeSpan.textContent = code;

      let nameSpan = document.createElement("span");
      nameSpan.className = "pick__item-name";
      nameSpan.textContent = english || arabic || "";

      item.appendChild(codeSpan);
      item.appendChild(nameSpan);
      item.addEventListener("click", function () {
        choose(picker, code);
      });

      picker.items.push(item);
      picker.list.appendChild(item);
    });

    setPickerValue(picker, codes.indexOf(keep) !== -1 ? keep : (id === "from" ? DEFAULT_FROM : DEFAULT_TO));
  });
}

async function loadCurrencies() {
  try {
    let res = await fetch(RATE_URL + DEFAULT_FROM);
    if (!res.ok) throw new Error("currency list request failed");
    let data = await res.json();
    if (data.result !== "success" || !data.rates) throw new Error("no currency list in the response");

    let codes = Object.keys(data.rates);
    if (codes.indexOf(DEFAULT_FROM) === -1) codes.push(DEFAULT_FROM);
    codes = Array.from(new Set(codes)).sort();
    if (codes.length < 10) throw new Error("currency list came back too short");

    fillPickers(codes);
  } catch (error) {
    console.error(error);
    result.innerHTML = "Could not load the full currency list. Check your connection and reload.";
  }
}

async function convert() {
  let amtValue = amount.value;
  let fromValue = from.value;
  let toValue = to.value;

  if (amtValue === "" || isNaN(amtValue)) {
    result.innerHTML = "Enter the correct value";
    return;
  }

  if (fromValue === toValue) {
    result.innerHTML = `${amtValue} ${fromValue} = ${Number(amtValue).toFixed(2)} ${toValue}`;
    return;
  }

  result.innerHTML = "Converting...";

  try {
    let res = await fetch(RATE_URL + fromValue);
    if (!res.ok) throw new Error("rates request failed");
    let data = await res.json();
    if (data.result !== "success" || !data.rates) throw new Error("no rates in the response");

    if (typeof data.rates[toValue] !== "number") {
      result.innerHTML = `${fromValue} to ${toValue} is not supported by the rate source.`;
      return;
    }

    let converted = Number(amtValue) * data.rates[toValue];
    result.innerHTML = `${amtValue} ${fromValue} = ${converted.toFixed(2)} ${toValue}`;
  } catch (error) {
    console.error(error);
    result.innerHTML = "Could not get the rate right now. Try again.";
  }
}

function swapCurrencies() {
  let fromValue = from.value;
  let toValue = to.value;
  setPickerValue(pickers.from, toValue);
  setPickerValue(pickers.to, fromValue);
  convert();
}

btn.addEventListener("click", convert);
amount.addEventListener("keydown", function (event) {
  if (event.key === "Enter") convert();
});

let swapButton = document.getElementById("swap");
swapButton.addEventListener("click", swapCurrencies);
swapButton.addEventListener("keydown", function (event) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    swapCurrencies();
  }
});

document.addEventListener("click", function (event) {
  Object.keys(pickers).forEach(function (key) {
    let picker = pickers[key];
    if (!picker.root.contains(event.target)) closePicker(picker);
  });
});

buildPicker(from);
buildPicker(to);
fillPickers(FALLBACK_CODES);
loadCurrencies();
