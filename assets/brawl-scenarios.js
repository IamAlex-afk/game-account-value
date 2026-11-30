/* The EN pilot reads the same controls and model as the existing calculator. */
document.addEventListener("DOMContentLoaded", () => {
  const lab = document.getElementById("brawl-lab");
  const root = document.getElementById("vc-brawl-stars");
  const model = window.GAVCalc?.GAMES["brawl-stars"];
  if (!lab || !root || !model) return;

  const fields = model.sliders.map(({key, fmt}) => ({
    key, fmt,
    input: document.getElementById(root.id + "-" + key),
    meter: lab.querySelector('[data-meter="' + key + '"]'),
    value: lab.querySelector('[data-value="' + key + '"]')
  }));
  if (fields.some(field => !field.input || !field.meter || !field.value)) return;

  const save = lab.querySelector("[data-save]");
  const clear = lab.querySelector("[data-clear]");
  const baseline = lab.querySelector("[data-baseline]");
  const summary = lab.querySelector("[data-summary]");
  const status = lab.querySelector("[role=status]");
  const current = lab.querySelector("[data-current]");
  const money = window.GAVCalc.formatMoney;
  const rangeLabel = range => range.map(money).join(" – ");
  let saved = null;

  function read() {
    const values = Object.fromEntries(fields.map(({key, input}) => [key, Number(input.value)]));
    return {values, range: model.compute(values, model.score(values))};
  }

  function update() {
    const state = read();
    for (const {key, fmt, input, meter, value} of fields) {
      meter.min = Number(input.min);
      meter.max = Number(input.max);
      meter.value = state.values[key];
      value.textContent = fmt(state.values[key]);
    }
    current.textContent = rangeLabel(state.range);
    baseline.textContent = saved ? rangeLabel(saved.range) : "No saved estimate";
    summary.textContent = saved
      ? saved.values.trophies.toLocaleString("en-US") + " trophies · " + saved.values.maxed + " Power 11 brawlers"
      : "Save a baseline, then move either slider.";
    clear.hidden = !saved;
    save.textContent = saved ? "Replace baseline" : "Save baseline";
  }

  root.addEventListener("input", update);
  root.addEventListener("change", event => {
    if (saved && event.target.type === "range") {
      status.textContent = "Current estimate " + rangeLabel(read().range) + ". Saved baseline " + rangeLabel(saved.range) + ".";
    }
  });
  save.addEventListener("click", () => {
    saved = read();
    update();
    status.textContent = "Baseline saved at " + rangeLabel(saved.range) + ".";
  });
  clear.addEventListener("click", () => {
    saved = null;
    update();
    save.focus();
    status.textContent = "Saved baseline cleared.";
  });

  update();
  lab.hidden = false;
});
