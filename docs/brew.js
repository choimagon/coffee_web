const modes = {
  hot: { ratio: 15, bloomRatio: 3, interval: 30, label: '핫' },
  ice: { ratio: 10, bloomRatio: 2, interval: 40, label: '아이스' },
};

const dose = document.querySelector('#dose');
const modeInputs = document.querySelectorAll('input[name="mode"]');
const decrease = document.querySelector('#decrease');
const increase = document.querySelector('#increase');
const ratioHint = document.querySelector('#ratio-hint');
const doseError = document.querySelector('#dose-error');
const doseHint = document.querySelector('#dose-hint');
const ratio = document.querySelector('#ratio');
const interval = document.querySelector('#interval');
const water = document.querySelector('#water');
const pourTimes = document.querySelectorAll('.pour-row time');
const pourAmounts = document.querySelectorAll('.pour-amount strong');
const pourTotals = document.querySelectorAll('.pour-total strong');
const recipeUpdate = document.querySelector('#recipe-update');
const grams = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 2 });

function readDose() {
  const hundredths = Math.round(dose.valueAsNumber * 100);
  return dose.validity.valid && Number.isSafeInteger(hundredths * modes.hot.ratio)
    ? hundredths
    : null;
}

function calculatePour(doseHundredths, mode) {
  const total = doseHundredths * mode.ratio;
  const bloom = doseHundredths * mode.bloomRatio;

  // Use the scale's tenths where possible and keep all displayed pours equal to the total.
  const increment = doseHundredths % 10 === 0 ? 10 : 1;
  const unitsToSplit = (total - bloom) / increment;
  const base = Math.floor(unitsToSplit / 3);
  const extra = unitsToSplit % 3;
  const pours = Array.from({ length: 3 }, (_, index) => (base + Number(index < extra)) * increment);

  return { total, pours: [bloom, ...pours] };
}

function showRecipe() {
  const mode = modes[document.querySelector('input[name="mode"]:checked').value];
  const doseHundredths = readDose();
  const hasDose = doseHundredths !== null;
  const hasError = !hasDose && (dose.value !== '' || dose.validity.badInput);

  dose.style.setProperty('--dose-width', `${Math.max(1.5, dose.value.length + 0.2)}ch`);
  dose.setAttribute('aria-invalid', String(hasError));
  decrease.disabled = !hasDose || doseHundredths <= 1;
  ratioHint.hidden = hasError;
  doseError.hidden = !hasError;
  doseHint.classList.toggle('is-error', hasError);
  ratio.textContent = `1:${mode.ratio}`;
  interval.textContent = `${mode.interval}초`;

  const recipe = hasDose ? calculatePour(doseHundredths, mode) : null;
  water.textContent = recipe ? grams.format(recipe.total / 100) : '–';

  let cumulative = 0;
  pourTimes.forEach((time, index) => {
    const elapsed = mode.interval * index;
    const minutes = Math.floor(elapsed / 60);
    const seconds = String(elapsed % 60).padStart(2, '0');
    time.dateTime = `PT${elapsed}S`;
    time.textContent = `${minutes}:${seconds}`;
    pourAmounts[index].textContent = recipe ? grams.format(recipe.pours[index] / 100) : '–';
    if (recipe) cumulative += recipe.pours[index];
    pourTotals[index].textContent = recipe ? grams.format(cumulative / 100) : '–';
  });

  recipeUpdate.textContent = recipe
    ? `${mode.label}, 총 ${water.textContent}그램, ${mode.interval}초 간격. 뜸 들이기 ${pourAmounts[0].textContent}그램, 이후 ${Array.from(pourAmounts).slice(1).map((amount) => `${amount.textContent}그램`).join(', ')}.`
    : '';
}

function stepDose(change) {
  const stepped = Math.max(1, (readDose() ?? 0) + change);
  if (Number.isSafeInteger(stepped * modes.hot.ratio)) {
    dose.value = String(stepped / 100);
    showRecipe();
  }
}

dose.addEventListener('input', showRecipe);
modeInputs.forEach((input) => input.addEventListener('change', showRecipe));
decrease.addEventListener('click', () => stepDose(-100));
increase.addEventListener('click', () => stepDose(100));
showRecipe();
