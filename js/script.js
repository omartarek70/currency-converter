let amount = document.getElementById("num");
let from = document.getElementById("from");
let to = document.getElementById("to");
let result = document.getElementById("res");
let btn = document.querySelector(".btn button");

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
    let res = await fetch(`https://open.er-api.com/v6/latest/${fromValue}`);

    if (!res.ok) throw new Error("rates request failed");

    let data = await res.json();

    if (data.result !== "success" || !data.rates || typeof data.rates[toValue] !== "number") {
      throw new Error("no rate for " + toValue);
    }

    let converted = Number(amtValue) * data.rates[toValue];

    result.innerHTML = `${amtValue} ${fromValue} = ${converted.toFixed(2)} ${toValue}`;
  } catch (error) {
    console.error(error);
    result.innerHTML = "Could not get the rate right now. Try again.";
  }
}

btn.addEventListener("click", convert);

amount.addEventListener("keydown", function (event) {
  if (event.key === "Enter") {
    convert();
  }
});
