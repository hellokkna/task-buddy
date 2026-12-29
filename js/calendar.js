// The calendar view of the Add/Edit popup.

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parseISODate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Draws a day's number with its visible shape, not its text box, in the middle of the cell (D84).
// The letters of Gaegu are drawn by hand, so every number sits differently in its text box.
const numberRuler = document.createElement("canvas").getContext("2d");

function createDayNumber(day) {
  const SVG = "http://www.w3.org/2000/svg";
  const centre = parseFloat(readToken("--day-size")) / 2;
  numberRuler.font = `${readToken("--font-bold")} 16px ${readToken("--font-family")}`;
  const ink = numberRuler.measureText(day);

  const text = document.createElementNS(SVG, "text");
  text.textContent = day;
  text.setAttribute("x", centre + (ink.actualBoundingBoxLeft - ink.actualBoundingBoxRight) / 2);
  text.setAttribute("y", centre + (ink.actualBoundingBoxAscent - ink.actualBoundingBoxDescent) / 2);
  const number = document.createElementNS(SVG, "svg");
  number.setAttribute("class", "day-number");
  number.append(text);
  return number;
}

function createDayButton(date, { selected, onPick }) {
  const isoDate = toISODate(date);
  const button = createElement("button", "day", createDayNumber(date.getDate()));
  button.type = "button";
  button.dataset.date = isoDate;
  const spoken = `${DAY_NAMES[date.getDay()]}, ${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
  button.setAttribute("aria-label", spoken);
  button.setAttribute("aria-pressed", String(isoDate === selected));
  if (isoDate === toISODate(new Date())) button.setAttribute("aria-current", "date");
  button.addEventListener("click", () => onPick(isoDate));
  return button;
}

// One month, week starting on Sunday. selected is an ISO date or "".
// onMonthChange receives the number of weeks shown, because a six-week month is taller (D27).
function createMonth({ selected, onPick, onMonthChange }) {
  const heading = createElement("h3", "month-name text-heading");
  heading.setAttribute("aria-live", "polite");
  const previous = createIconButton("Previous month", "icon-chevron.svg", () => move(-1));
  previous.classList.add("month-previous");
  const next = createIconButton("Next month", "icon-chevron.svg", () => move(1));
  next.classList.add("month-next");
  const weekdays = createElement("div", "weekdays", ...WEEKDAYS.map((day) => createElement("span", "", day.toUpperCase())));
  weekdays.setAttribute("aria-hidden", "true");   // every day button says its weekday
  const days = createElement("div", "days");
  const element = createElement("div", "month", previous, heading, next, weekdays, days);

  let first;                           // the first day of the month shown

  function show(date) {
    first = new Date(date.getFullYear(), date.getMonth(), 1);
    const count = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const weeks = Math.ceil((first.getDay() + count) / 7);

    heading.textContent = `${MONTH_NAMES[first.getMonth()]} ${first.getFullYear()}`;
    days.replaceChildren(...Array.from({ length: count }, (_, index) =>
      createDayButton(new Date(first.getFullYear(), first.getMonth(), index + 1), { selected, onPick })));
    days.firstElementChild.style.gridColumnStart = first.getDay() + 1;
    onMonthChange(weeks);
  }

  function move(months) {
    show(new Date(first.getFullYear(), first.getMonth() + months, 1));
  }

  // Shows the date's month if needed and puts focus on the day.
  function focusDate(date) {
    const selector = `[data-date="${toISODate(date)}"]`;
    if (!days.querySelector(selector)) show(date);
    days.querySelector(selector).focus();
  }

  // Arrow keys are a shortcut; every day can also be reached with Tab.
  days.addEventListener("keydown", (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (!step) return;
    event.preventDefault();
    const date = parseISODate(event.target.dataset.date);
    date.setDate(date.getDate() + step);
    focusDate(date);
  });

  const start = selected ? parseISODate(selected) : new Date();
  show(start);
  return { element, focusStart: () => focusDate(start) };
}

// onPick receives an ISO date. onBack returns to the form without choosing.
function createCalendarView({ selected, onPick, onBack, onClose, onMonthChange }) {
  const heading = createElement("h2", "popup-heading text-heading", "Pick a date");
  heading.id = "calendar-heading";
  const back = createIconButton("Back", "icon-chevron.svg", onBack);
  back.classList.add("calendar-back");
  const month = createMonth({ selected, onPick, onMonthChange });
  const element = createElement(
    "div",
    "popup-view popup-view--calendar",
    back,
    heading,
    month.element,
    createCloseButton("Close", onClose),
  );
  return { element, headingId: heading.id, focusStart: month.focusStart };
}
