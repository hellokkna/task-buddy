// Today and date formatting. Everything uses the Mac's own date and time zone.

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-11-12"
function toISODate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// "Thu, 12 Nov 2026"
function formatPillDate(date) {
  return `${WEEKDAYS[date.getDay()]}, ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

// "2026-11-12" becomes "Nov 12"
function formatShortDate(isoDate) {
  const [, month, day] = isoDate.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}`;
}

// Calls every registered callback just after midnight, and when the Mac wakes or the
// app is shown again on a new day. One timer and one set of listeners serve them all.
const newDayCallbacks = new Set();
let shownDay = "";
let midnightTimer;

function checkForNewDay() {
  const now = new Date();
  if (toISODate(now) !== shownDay) {
    shownDay = toISODate(now);
    for (const callback of newDayCallbacks) callback(now);
  }
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  clearTimeout(midnightTimer);
  midnightTimer = setTimeout(checkForNewDay, midnight - now + 1000);
}

function onNewDay(callback) {
  if (newDayCallbacks.size === 0) {
    shownDay = toISODate(new Date());
    document.addEventListener("visibilitychange", checkForNewDay);
    window.addEventListener("focus", checkForNewDay);
    checkForNewDay();
  }
  newDayCallbacks.add(callback);
}
