const STORAGE_KEY = "schedule-calendar-events";
const formatter = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "long"
});
const dateFormatter = new Intl.DateTimeFormat("ja-JP", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "short"
});

const calendarGrid = document.querySelector("#calendar-grid");
const monthLabel = document.querySelector("#month-label");
const selectedDateLabel = document.querySelector("#selected-date-label");
const eventForm = document.querySelector("#event-form");
const eventIdInput = document.querySelector("#event-id");
const formMode = document.querySelector("#form-mode");
const saveButton = document.querySelector("#save-button");
const titleInput = document.querySelector("#event-title");
const startInput = document.querySelector("#event-start");
const endInput = document.querySelector("#event-end");
const noteInput = document.querySelector("#event-note");
const eventList = document.querySelector("#event-list");
const eventCount = document.querySelector("#event-count");
const template = document.querySelector("#event-template");

const today = new Date();
let viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
let selectedDate = toDateKey(today);
let events = loadEvents();

function loadEvents() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveEvents() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function fromDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function createId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function getEventsForDate(dateKey) {
  return events
    .filter((event) => event.date === dateKey)
    .sort((a, b) => a.start.localeCompare(b.start));
}

function renderCalendar() {
  calendarGrid.innerHTML = "";
  monthLabel.textContent = formatter.format(viewDate);

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const start = new Date(year, month, 1 - firstDay.getDay());

  for (let index = 0; index < 42; index += 1) {
    const cellDate = new Date(start);
    cellDate.setDate(start.getDate() + index);
    const dateKey = toDateKey(cellDate);
    const dayEvents = getEventsForDate(dateKey);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "day-cell";
    button.setAttribute("role", "gridcell");
    button.setAttribute(
      "aria-label",
      `${dateFormatter.format(cellDate)}\u3092\u9078\u629E`
    );
    button.dataset.date = dateKey;

    if (cellDate.getMonth() !== month) button.classList.add("is-muted");
    if (dateKey === selectedDate) button.classList.add("is-selected");
    if (dateKey === toDateKey(today)) button.classList.add("is-today");

    const dayNumber = document.createElement("span");
    dayNumber.className = "day-number";
    dayNumber.textContent = String(cellDate.getDate());

    const chips = document.createElement("span");
    chips.className = "day-events";

    dayEvents.slice(0, 2).forEach((event) => {
      const chip = document.createElement("span");
      chip.className = "day-event-chip";
      chip.textContent = `${event.start} ${event.title}`;
      chips.append(chip);
    });

    if (dayEvents.length > 2) {
      const more = document.createElement("span");
      more.className = "more-events";
      more.textContent = `+${dayEvents.length - 2}\u4EF6`;
      chips.append(more);
    }

    button.append(dayNumber, chips);
    button.addEventListener("click", () => selectDate(dateKey));
    calendarGrid.append(button);
  }
}

function renderEventList() {
  const selectedEvents = getEventsForDate(selectedDate);
  selectedDateLabel.textContent = dateFormatter.format(fromDateKey(selectedDate));
  eventCount.textContent = `${selectedEvents.length}\u4EF6`;
  eventList.innerHTML = "";

  if (selectedEvents.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "\u307E\u3060\u4E88\u5B9A\u306F\u3042\u308A\u307E\u305B\u3093\u3002";
    eventList.append(empty);
    return;
  }

  selectedEvents.forEach((event) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelector(".event-time").textContent = event.end
      ? `${event.start} - ${event.end}`
      : event.start;
    card.querySelector(".event-title").textContent = event.title;

    const note = card.querySelector(".event-note");
    note.textContent = event.note;
    note.hidden = !event.note;

    card.querySelector(".edit-event").addEventListener("click", () => editEvent(event.id));
    card.querySelector(".delete-event").addEventListener("click", () => deleteEvent(event.id));
    eventList.append(card);
  });
}

function render() {
  renderCalendar();
  renderEventList();
}

function selectDate(dateKey) {
  selectedDate = dateKey;
  const date = fromDateKey(dateKey);
  viewDate = new Date(date.getFullYear(), date.getMonth(), 1);
  clearForm();
  render();
}

function clearForm() {
  eventIdInput.value = "";
  titleInput.value = "";
  startInput.value = "09:00";
  endInput.value = "";
  endInput.setCustomValidity("");
  noteInput.value = "";
  formMode.textContent = "\u65B0\u3057\u3044\u4E88\u5B9A\u3092\u8FFD\u52A0";
  saveButton.textContent = "\u4FDD\u5B58";
  titleInput.focus();
}

function editEvent(id) {
  const event = events.find((item) => item.id === id);
  if (!event) return;

  eventIdInput.value = event.id;
  titleInput.value = event.title;
  startInput.value = event.start;
  endInput.value = event.end;
  noteInput.value = event.note;
  formMode.textContent = "\u4E88\u5B9A\u3092\u7DE8\u96C6\u4E2D";
  saveButton.textContent = "\u66F4\u65B0";
  titleInput.focus();
}

function deleteEvent(id) {
  const event = events.find((item) => item.id === id);
  if (!event) return;

  const ok = window.confirm(
    `\u300C${event.title}\u300D\u3092\u524A\u9664\u3057\u307E\u3059\u304B\uFF1F`
  );
  if (!ok) return;

  events = events.filter((item) => item.id !== id);
  saveEvents();
  clearForm();
  render();
}

eventForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const title = titleInput.value.trim();
  const start = startInput.value;
  const end = endInput.value;
  const note = noteInput.value.trim();
  const editingId = eventIdInput.value;

  if (!title || !start) return;
  if (end && end < start) {
    endInput.setCustomValidity("\u7D42\u4E86\u6642\u523B\u306F\u958B\u59CB\u6642\u523B\u3088\u308A\u5F8C\u306B\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
    endInput.reportValidity();
    return;
  }

  endInput.setCustomValidity("");

  if (editingId) {
    events = events.map((item) =>
      item.id === editingId
        ? { ...item, title, start, end, note }
        : item
    );
  } else {
    events.push({
      id: createId(),
      date: selectedDate,
      title,
      start,
      end,
      note
    });
  }

  saveEvents();
  clearForm();
  render();
});

document.querySelector("#prev-month").addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
  renderCalendar();
});

document.querySelector("#next-month").addEventListener("click", () => {
  viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
  renderCalendar();
});

document.querySelector("#today-button").addEventListener("click", () => {
  selectedDate = toDateKey(today);
  viewDate = new Date(today.getFullYear(), today.getMonth(), 1);
  clearForm();
  render();
});

document.querySelector("#reset-form").addEventListener("click", clearForm);
endInput.addEventListener("input", () => endInput.setCustomValidity(""));

startInput.value = "09:00";
render();
