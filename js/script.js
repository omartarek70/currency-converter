let amount = document.getElementById("num");
let from = document.getElementById("from");
let to = document.getElementById("to");
let result = document.getElementById("res");
let btn = document.querySelector(".btn button");

const RATE_URL = "https://open.er-api.com/v6/latest/";
const DEFAULT_FROM = "USD";
const DEFAULT_TO = "EGP";

let currencyNames = null;
if (typeof Intl !== "undefined" && Intl.DisplayNames) {
  try {
    currencyNames = new Intl.DisplayNames(["en"], { type: "currency" });
  } catch (error) {
    currencyNames = null;
  }
}

function currencyLabel(code) {
  let name = "";
  if (currencyNames) {
    try {
      name = currencyNames.of(code) || "";
    } catch (error) {
      name = "";
    }
  }
  if (!name || name === code) return code;
  return code + " — " + name;
}

// The closed control is narrow on a phone, so it shows only the code; the open
// list still shows every code with its full currency name.
function syncSelectedLabels() {
  [from, to].forEach(function (select) {
    Array.prototype.forEach.call(select.options, function (option) {
      option.textContent = option.selected ? option.value : currencyLabel(option.value);
    });
  });
}

// Build each list once, from the codes the rate source actually publishes.
function fillSelect(select, codes, preferred) {
  let fragment = document.createDocumentFragment();
  codes.forEach(function (code) {
    let option = document.createElement("option");
    option.value = code;
    option.textContent = currencyLabel(code);
    fragment.appendChild(option);
  });
  select.textContent = "";
  select.appendChild(fragment);
  select.value = codes.indexOf(preferred) !== -1 ? preferred : codes[0];
}

function refreshLabels() {
  syncSelectedLabels();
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

    fillSelect(from, codes, from.value || DEFAULT_FROM);
    fillSelect(to, codes, to.value || DEFAULT_TO);
    syncSelectedLabels();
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

    if (data.result !== "success" || !data.rates) {
      throw new Error("no rates in the response");
    }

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

from.addEventListener("change", refreshLabels);
to.addEventListener("change", refreshLabels);

btn.addEventListener("click", convert);

amount.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    convert();
  }
});

loadCurrencies();
