// ---- Mock data: simulates what Supabase would return ----
const SERVICE_LABELS = {
  'tixel': 'Tixel',
  'hifu': 'HIFU',
  'fat-freezing': 'Fat freezing'
};

// Simulated already-booked slots, keyed by "YYYY-M-D"
const MOCK_BOOKED = {
  '2026-6-24': ['10:00 AM', '2:30 PM'],
  '2026-6-25': ['9:00 AM', '9:30 AM', '11:00 AM'],
  '2026-6-29': ['1:00 PM']
};

const BUSINESS_HOURS = { start: 9, end: 18 }; // 9am - 6pm
const SLOT_LENGTH_MIN = 30;
const OPEN_DAYS = [1, 2, 3, 4, 5, 6]; // Mon-Sat, 0 = Sunday closed

let state = {
  service: null,
  date: null,      // Date object
  time: null,       // string label
  calMonth: new Date(2026, 5, 1) // June 2026, matches "today" in this environment
};

function generateSlots() {
  const slots = [];
  let h = BUSINESS_HOURS.start;
  let m = 0;
  while (h < BUSINESS_HOURS.end) {
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    const ampm = h < 12 ? 'AM' : 'PM';
    const label = `${hour12}:${m === 0 ? '00' : m} ${ampm}`;
    slots.push(label);
    m += SLOT_LENGTH_MIN;
    if (m >= 60) { m = 0; h += 1; }
  }
  return slots;
}
const ALL_SLOTS = generateSlots();

function dateKey(d) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function formatDateLong(d) {
  return d.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

// ---------- Step navigation ----------
function setStep(n) {
  document.querySelectorAll('.booking-step-tab').forEach(tab => {
    const step = parseInt(tab.dataset.step);
    tab.classList.remove('active', 'done');
    if (step === n) tab.classList.add('active');
    if (step < n) tab.classList.add('done');
  });
  document.getElementById('step-1').style.display = n === 1 ? '' : 'none';
  document.getElementById('step-2').style.display = n === 2 ? '' : 'none';
  document.getElementById('step-3').style.display = n === 3 ? '' : 'none';
  window.scrollTo({ top: document.querySelector('.booking-header').offsetTop - 76, behavior: 'smooth' });
}

// ---------- Step 1: service selection ----------
document.querySelectorAll('.service-option').forEach(opt => {
  opt.addEventListener('click', () => {
    document.querySelectorAll('.service-option').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    opt.querySelector('input').checked = true;
    state.service = opt.dataset.value;
    document.getElementById('to-step-2').disabled = false;
    updateSummary();
  });
});

document.getElementById('to-step-2').addEventListener('click', () => setStep(2));
document.getElementById('back-to-1').addEventListener('click', () => setStep(1));
document.getElementById('back-to-2').addEventListener('click', () => setStep(2));

// ---------- Step 2: calendar ----------
function renderCalendar() {
  const grid = document.getElementById('cal-days');
  grid.innerHTML = '';
  const year = state.calMonth.getFullYear();
  const month = state.calMonth.getMonth();
  document.getElementById('cal-month-label').textContent =
    state.calMonth.toLocaleDateString('en-AU', { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1);
  const startOffset = firstDay.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const today = new Date(2026, 5, 21); // matches "current date" context
  today.setHours(0,0,0,0);

  for (let i = 0; i < startOffset; i++) {
    const cell = document.createElement('div');
    cell.className = 'cal-day muted';
    grid.appendChild(cell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const cellDate = new Date(year, month, day);
    const cell = document.createElement('div');
    cell.className = 'cal-day';
    cell.textContent = day;

    const isPast = cellDate < today;
    const isClosed = !OPEN_DAYS.includes(cellDate.getDay());

    if (isPast) {
      cell.classList.add('muted');
    } else if (isClosed) {
      cell.classList.add('closed');
    } else {
      cell.addEventListener('click', () => selectDate(cellDate, cell));
    }

    if (state.date && dateKey(cellDate) === dateKey(state.date)) {
      cell.classList.add('selected');
    }

    grid.appendChild(cell);
  }
}

function selectDate(d, cellEl) {
  document.querySelectorAll('.cal-day').forEach(c => c.classList.remove('selected'));
  cellEl.classList.add('selected');
  state.date = d;
  state.time = null;
  renderSlots();
  updateSummary();
}

function renderSlots() {
  const container = document.getElementById('slot-container');
  const dateLabel = document.getElementById('slots-date-label');
  if (!state.date) {
    container.innerHTML = '<p class="slot-empty">Select a date to see available times.</p>';
    dateLabel.textContent = '';
    return;
  }
  dateLabel.textContent = '— ' + state.date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' });

  const booked = MOCK_BOOKED[dateKey(state.date)] || [];
  const grid = document.createElement('div');
  grid.className = 'slot-grid';

  ALL_SLOTS.forEach(slot => {
    const btn = document.createElement('button');
    btn.className = 'slot-btn';
    btn.textContent = slot;
    btn.type = 'button';
    if (booked.includes(slot)) {
      btn.disabled = true;
    } else {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        state.time = slot;
        document.getElementById('to-step-3').disabled = false;
        updateSummary();
      });
    }
    grid.appendChild(btn);
  });

  container.innerHTML = '';
  container.appendChild(grid);
}

document.getElementById('cal-prev').addEventListener('click', () => {
  state.calMonth = new Date(state.calMonth.getFullYear(), state.calMonth.getMonth() - 1, 1);
  renderCalendar();
});
document.getElementById('cal-next').addEventListener('click', () => {
  state.calMonth = new Date(state.calMonth.getFullYear(), state.calMonth.getMonth() + 1, 1);
  renderCalendar();
});

document.getElementById('to-step-3').addEventListener('click', () => setStep(3));

// ---------- Step 3: form submit ----------
document.getElementById('booking-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const ref = 'REF-' + Math.floor(100000 + Math.random() * 900000);
  document.getElementById('confirm-ref').textContent = ref;
  document.getElementById('step-3').style.display = 'none';
  document.getElementById('step-tabs').style.display = 'none';
  document.getElementById('step-confirm').style.display = '';
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // In production: this is where Supabase insert + email trigger happens.
  console.log('Booking submitted (mock):', {
    service: state.service,
    date: state.date,
    time: state.time,
    name: document.getElementById('f-name').value,
    phone: document.getElementById('f-phone').value,
    email: document.getElementById('f-email').value,
    notes: document.getElementById('f-notes').value,
    ref
  });
});

// ---------- Summary panel updates ----------
function updateSummary() {
  const serviceText = state.service ? SERVICE_LABELS[state.service] : null;
  const dateText = state.date ? formatDateLong(state.date) : null;
  const timeText = state.time;

  setSummaryField('sum-service', serviceText, 'Not selected');
  setSummaryField('sum-service-2', serviceText, '—');
  setSummaryField('sum-service-3', serviceText, '—');

  setSummaryField('sum-date', dateText, '—');
  setSummaryField('sum-date-2', dateText, 'Not selected');
  setSummaryField('sum-date-3', dateText, '—');

  setSummaryField('sum-time', timeText, '—');
  setSummaryField('sum-time-2', timeText, 'Not selected');
  setSummaryField('sum-time-3', timeText, '—');
}

function setSummaryField(id, value, fallback) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = value || fallback;
  el.classList.toggle('empty', !value);
}

// ---------- Init ----------
renderCalendar();
updateSummary();
