(function () {
  const STORAGE_KEY = "patil_lawns_bookings_v1";
  const PIN_KEY = "patil_lawns_admin_pin_v1";
  const DEFAULT_PIN = "2026";

  let bookings = loadBookings();
  let isAdminUnlocked = false;
  let currentMonthDate = new Date();
  currentMonthDate.setDate(1);
  let selectedDateISO = toLocalISO(new Date());
  let pinMode = "unlock"; // "unlock" | "change"

  // Elements
  const reminderBanner = document.getElementById("reminderBanner");
  const reminderList = document.getElementById("reminderList");
  const dismissBannerBtn = document.getElementById("dismissBannerBtn");
  const notifyPermissionBtn = document.getElementById("notifyPermissionBtn");
  const adminToggleBtn = document.getElementById("adminToggleBtn");

  const quickCheckDate = document.getElementById("quickCheckDate");
  const quickCheckResult = document.getElementById("quickCheckResult");
  const quickBookDateBtn = document.getElementById("quickBookDateBtn");

  const kpiTotal = document.getElementById("kpiTotal");
  const kpiUpcoming = document.getElementById("kpiUpcoming");
  const kpiSoon = document.getElementById("kpiSoon");
  const kpiCollected = document.getElementById("kpiCollected");
  const kpiPending = document.getElementById("kpiPending");

  const calendarMonthLabel = document.getElementById("calendarMonthLabel");
  const calendarGrid = document.getElementById("calendarGrid");
  const prevMonthBtn = document.getElementById("prevMonthBtn");
  const nextMonthBtn = document.getElementById("nextMonthBtn");
  const todayMonthBtn = document.getElementById("todayMonthBtn");

  const searchBookings = document.getElementById("searchBookings");
  const filterEventType = document.getElementById("filterEventType");
  const filterPaymentStatus = document.getElementById("filterPaymentStatus");
  const bookingList = document.getElementById("bookingList");

  const bookingModal = document.getElementById("bookingModal");
  const bookingForm = document.getElementById("bookingForm");
  const bookingModalTitle = document.getElementById("bookingModalTitle");
  const bookingModalEyebrow = document.getElementById("bookingModalEyebrow");
  const bookingIdInput = document.getElementById("bookingId");
  const eventDateInput = document.getElementById("eventDate");
  const eventSlotInput = document.getElementById("eventSlot");
  const eventTypeInput = document.getElementById("eventType");
  const venueAreaInput = document.getElementById("venueArea");
  const customerNameInput = document.getElementById("customerName");
  const customerPhoneInput = document.getElementById("customerPhone");
  const guestCountInput = document.getElementById("guestCount");
  const reminderDaysInput = document.getElementById("reminderDays");
  const totalAmountInput = document.getElementById("totalAmount");
  const paidAmountInput = document.getElementById("paidAmount");
  const balancePreviewInput = document.getElementById("balancePreview");
  const eventNotesInput = document.getElementById("eventNotes");
  const slotConflictWarning = document.getElementById("slotConflictWarning");

  const detailModal = document.getElementById("detailModal");
  const detailModalBody = document.getElementById("detailModalBody");

  const pinModal = document.getElementById("pinModal");
  const pinForm = document.getElementById("pinForm");
  const pinInput = document.getElementById("pinInput");
  const pinModalTitle = document.getElementById("pinModalTitle");
  const pinModalDesc = document.getElementById("pinModalDesc");
  const pinSubmitBtn = document.getElementById("pinSubmitBtn");

  const toast = document.getElementById("toast");

  function toLocalISO(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDaysISO(days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return toLocalISO(d);
  }

  function diffDaysFromToday(isoDate) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [y, m, d] = isoDate.split("-").map(Number);
    const target = new Date(y, m - 1, d);
    return Math.round((target - today) / 86400000);
  }

  function formatINR(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
  }

  function formatDisplayDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric"
    });
  }

  function escapeHTML(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.hidden = false;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  function getStoredPin() {
    return localStorage.getItem(PIN_KEY) || DEFAULT_PIN;
  }

  function seedSampleBookings() {
    return [
      {
        id: "PL-1001",
        date: addDaysISO(1),
        slot: "Full Day",
        eventType: "Wedding",
        venueArea: "Main Lawn + Hall",
        customerName: "Suresh Kulkarni",
        customerPhone: "9822011223",
        guestCount: 600,
        reminderDays: 2,
        totalAmount: 110000,
        paidAmount: 80000,
        notes: "Sample booking: Mandap setup by 7 AM, evening dinner.",
        locked: true,
        createdAt: new Date().toISOString()
      },
      {
        id: "PL-1002",
        date: addDaysISO(2),
        slot: "Morning",
        eventType: "Haldi",
        venueArea: "Main Lawn",
        customerName: "Sneha Jadhav",
        customerPhone: "9765044556",
        guestCount: 250,
        reminderDays: 2,
        totalAmount: 45000,
        paidAmount: 45000,
        notes: "Sample booking: Yellow floral stage decor confirmed.",
        locked: true,
        createdAt: new Date().toISOString()
      }
    ];
  }

  function loadBookings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seeded = seedSampleBookings();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        return seeded;
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveBookings() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  }

  function getDateBookings(isoDate, excludeId = "") {
    return bookings.filter((b) => b.date === isoDate && b.id !== excludeId);
  }

  function hasSlotConflict(isoDate, slot, excludeId = "") {
    const existing = getDateBookings(isoDate, excludeId);
    if (!existing.length) return [];
    if (slot === "Full Day") return existing;
    return existing.filter((b) => b.slot === "Full Day" || b.slot === slot);
  }

  function updateAdminUI() {
    adminToggleBtn.textContent = isAdminUnlocked ? "🔓 Admin Mode" : "🔒 Locked";
    adminToggleBtn.classList.toggle("btn-unlocked", isAdminUnlocked);
  }

  function updateBalancePreview() {
    const total = Number(totalAmountInput.value || 0);
    const paid = Number(paidAmountInput.value || 0);
    const bal = Math.max(0, total - paid);
    balancePreviewInput.value = formatINR(bal);
  }

  function checkFormConflict() {
    const iso = eventDateInput.value;
    const slot = eventSlotInput.value;
    const editId = bookingIdInput.value;
    if (!iso) {
      slotConflictWarning.hidden = true;
      return;
    }
    const conflicts = hasSlotConflict(iso, slot, editId);
    if (conflicts.length) {
      const names = conflicts.map((c) => `${c.eventType} (${c.customerName}, ${c.slot})`).join("; ");
      slotConflictWarning.textContent = `⚠ Date/Slot Conflict on ${formatDisplayDate(iso)}: Already booked for ${names}.`;
      slotConflictWarning.hidden = false;
    } else {
      slotConflictWarning.hidden = true;
    }
  }

  function renderReminders() {
    const upcomingSoon = bookings
      .filter((b) => {
        const diff = diffDaysFromToday(b.date);
        const windowDays = Number(b.reminderDays || 2);
        return diff >= 0 && diff <= windowDays;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    if (!upcomingSoon.length) {
      reminderBanner.hidden = true;
      return;
    }

    reminderBanner.hidden = false;
    reminderList.innerHTML = upcomingSoon
      .map((b) => {
        const diff = diffDaysFromToday(b.date);
        const whenLabel = diff === 0 ? "TODAY" : diff === 1 ? "TOMORROW (1 day left)" : `In ${diff} days`;
        const bal = Math.max(0, Number(b.totalAmount) - Number(b.paidAmount));
        return `
          <div class="reminder-item">
            <div>
              <strong>${whenLabel}: ${escapeHTML(b.eventType)} — ${escapeHTML(b.customerName)}</strong>
              <div>${formatDisplayDate(b.date)} &bull; ${escapeHTML(b.slot)} &bull; ${escapeHTML(b.venueArea)} &bull; Balance: <strong>${formatINR(bal)}</strong></div>
            </div>
            <button class="btn btn-outline btn-xs" type="button" data-view-id="${escapeHTML(b.id)}">View Details</button>
          </div>
        `;
      })
      .join("");
  }

  function renderQuickCheck(isoDate) {
    if (!isoDate) return;
    const matches = getDateBookings(isoDate);
    if (!matches.length) {
      quickCheckResult.className = "avail-result is-free";
      quickCheckResult.textContent = `✅ AVAILABLE — ${formatDisplayDate(isoDate)} is completely free for Wedding, Haldi, or any event.`;
      quickBookDateBtn.hidden = false;
      return;
    }

    const hasFullDay = matches.some((m) => m.slot === "Full Day") || matches.length >= 2;
    const summary = matches
      .map((m) => `${m.eventType} (${m.slot} — ${m.customerName}, Paid ${formatINR(m.paidAmount)} / ${formatINR(m.totalAmount)})`)
      .join(" | ");

    if (hasFullDay) {
      quickCheckResult.className = "avail-result is-booked";
      quickCheckResult.textContent = `❌ BOOKED — ${formatDisplayDate(isoDate)}: ${summary}`;
      quickBookDateBtn.hidden = true;
    } else {
      const takenSlot = matches[0].slot;
      const freeSlot = takenSlot === "Morning" ? "Evening" : "Morning";
      quickCheckResult.className = "avail-result is-partial";
      quickCheckResult.textContent = `⚠ PARTIALLY BOOKED — ${takenSlot} taken (${summary}). ${freeSlot} slot is available!`;
      quickBookDateBtn.hidden = false;
    }
  }

  function renderKPIs() {
    const todayISO = toLocalISO(new Date());
    const upcomingCount = bookings.filter((b) => b.date >= todayISO).length;
    const soonCount = bookings.filter((b) => {
      const diff = diffDaysFromToday(b.date);
      return diff >= 0 && diff <= 2;
    }).length;

    let collected = 0;
    let pending = 0;
    bookings.forEach((b) => {
      const total = Number(b.totalAmount || 0);
      const paid = Number(b.paidAmount || 0);
      collected += paid;
      pending += Math.max(0, total - paid);
    });

    kpiTotal.textContent = String(bookings.length);
    kpiUpcoming.textContent = `${upcomingCount} upcoming`;
    kpiSoon.textContent = String(soonCount);
    kpiCollected.textContent = formatINR(collected);
    kpiPending.textContent = formatINR(pending);
  }

  function renderCalendar() {
    const year = currentMonthDate.getFullYear();
    const month = currentMonthDate.getMonth();
    calendarMonthLabel.textContent = currentMonthDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric"
    });

    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push(`<div class="cal-day is-empty" aria-hidden="true"></div>`);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayBookings = getDateBookings(iso);
      const diff = diffDaysFromToday(iso);
      const isSoon = dayBookings.length > 0 && diff >= 0 && diff <= 2;
      const isFull = dayBookings.some((b) => b.slot === "Full Day") || dayBookings.length >= 2;

      const classes = ["cal-day"];
      if (iso === selectedDateISO) classes.push("is-selected");
      if (isFull) classes.push("is-booked");
      else if (dayBookings.length === 1) classes.push("is-partial");
      if (isSoon) classes.push("is-soon");

      const tag = dayBookings.length
        ? dayBookings.length > 1
          ? `${dayBookings.length} events`
          : dayBookings[0].eventType
        : "Free";

      cells.push(`
        <button class="${classes.join(" ")}" type="button" data-cal-date="${iso}" aria-label="${formatDisplayDate(iso)}, ${tag}">
          <span class="cal-day-num">${day}</span>
          <span class="cal-day-tag">${escapeHTML(tag)}</span>
        </button>
      `);
    }

    calendarGrid.innerHTML = cells.join("");
  }

  function renderBookingsList() {
    const query = (searchBookings.value || "").trim().toLowerCase();
    const typeFilter = filterEventType.value;
    const payFilter = filterPaymentStatus.value;

    const filtered = bookings
      .filter((b) => {
        if (typeFilter !== "all" && b.eventType !== typeFilter) return false;
        const bal = Math.max(0, Number(b.totalAmount) - Number(b.paidAmount));
        if (payFilter === "Paid" && bal > 0) return false;
        if (payFilter === "Pending" && bal === 0) return false;
        if (query) {
          const hay = `${b.id} ${b.customerName} ${b.customerPhone} ${b.date} ${b.eventType} ${b.notes}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    if (!filtered.length) {
      bookingList.innerHTML = `<p class="muted">No bookings match your current filter. Click <strong>+ New Booking</strong> to add one.</p>`;
      return;
    }

    bookingList.innerHTML = filtered
      .map((b) => {
        const total = Number(b.totalAmount || 0);
        const paid = Number(b.paidAmount || 0);
        const bal = Math.max(0, total - paid);
        const payBadge = bal === 0 ? `<span class="badge badge-green">Paid</span>` : `<span class="badge badge-gold">Due: ${formatINR(bal)}</span>`;
        const lockLabel = b.locked ? "🔒 Locked" : "Unlocked";

        return `
          <article class="booking-item">
            <div class="booking-item-top">
              <div>
                <span class="badge badge-red">${escapeHTML(b.eventType)} &bull; ${escapeHTML(b.slot)}</span>
                <h3>${escapeHTML(b.customerName)} (${escapeHTML(b.customerPhone)})</h3>
              </div>
              ${payBadge}
            </div>
            <p class="booking-meta">
              📅 <strong>${formatDisplayDate(b.date)}</strong> &bull; ${escapeHTML(b.venueArea)}
              ${b.guestCount ? `&bull; ~${escapeHTML(b.guestCount)} guests` : ""}
              &bull; <span>${lockLabel}</span>
            </p>
            <div class="booking-money">
              <span>Total: <strong>${formatINR(total)}</strong></span>
              <span>Paid: <strong>${formatINR(paid)}</strong></span>
              <span>Balance: <strong>${formatINR(bal)}</strong></span>
            </div>
            <div class="booking-actions">
              <button class="btn btn-outline btn-xs" type="button" data-view-id="${escapeHTML(b.id)}">Receipt / Details</button>
              <button class="btn btn-outline btn-xs" type="button" data-pay-id="${escapeHTML(b.id)}" ${bal === 0 ? "disabled" : ""}>+ Add Payment</button>
              ${
                isAdminUnlocked
                  ? `<button class="btn btn-outline btn-xs" type="button" data-edit-id="${escapeHTML(b.id)}">Edit</button>`
                  : ""
              }
              <button class="btn btn-danger btn-xs" type="button" data-delete-id="${escapeHTML(b.id)}">Cancel / Delete</button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderAll() {
    updateAdminUI();
    renderReminders();
    renderQuickCheck(quickCheckDate.value);
    renderKPIs();
    renderCalendar();
    renderBookingsList();
  }

  function openBookingModal(prefillDate = "", editBooking = null) {
    bookingForm.reset();
    if (editBooking) {
      bookingModalEyebrow.textContent = `Admin Edit • ${editBooking.id}`;
      bookingModalTitle.textContent = "Update Booking";
      bookingIdInput.value = editBooking.id;
      eventDateInput.value = editBooking.date;
      eventSlotInput.value = editBooking.slot;
      eventTypeInput.value = editBooking.eventType;
      venueAreaInput.value = editBooking.venueArea;
      customerNameInput.value = editBooking.customerName;
      customerPhoneInput.value = editBooking.customerPhone;
      guestCountInput.value = editBooking.guestCount || "";
      reminderDaysInput.value = String(editBooking.reminderDays || 2);
      totalAmountInput.value = editBooking.totalAmount;
      paidAmountInput.value = editBooking.paidAmount;
      eventNotesInput.value = editBooking.notes || "";
    } else {
      bookingModalEyebrow.textContent = "New Reservation";
      bookingModalTitle.textContent = "Add Patil Lawns Booking";
      bookingIdInput.value = "";
      eventDateInput.value = prefillDate || selectedDateISO || toLocalISO(new Date());
      reminderDaysInput.value = "2";
    }
    updateBalancePreview();
    checkFormConflict();
    bookingModal.hidden = false;
  }

  function openDetailModal(booking) {
    const bal = Math.max(0, Number(booking.totalAmount) - Number(booking.paidAmount));
    const waText = encodeURIComponent(
      `Namaste ${booking.customerName},\nPatil Lawns Booking Confirmation (${booking.id}):\nEvent: ${booking.eventType} (${booking.slot})\nDate: ${formatDisplayDate(booking.date)}\nVenue: ${booking.venueArea}\nTotal: ${formatINR(booking.totalAmount)}\nPaid: ${formatINR(booking.paidAmount)}\nBalance Due: ${formatINR(bal)}`
    );
    const cleanPhone = String(booking.customerPhone || "").replace(/\D/g, "");
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

    detailModalBody.innerHTML = `
      <table class="receipt-table">
        <tr><th>Booking ID</th><td>${escapeHTML(booking.id)} (${booking.locked ? "🔒 Protected Record" : "Unlocked"})</td></tr>
        <tr><th>Date &amp; Slot</th><td>${formatDisplayDate(booking.date)} &bull; ${escapeHTML(booking.slot)}</td></tr>
        <tr><th>Event &amp; Area</th><td>${escapeHTML(booking.eventType)} &bull; ${escapeHTML(booking.venueArea)}</td></tr>
        <tr><th>Customer</th><td>${escapeHTML(booking.customerName)} (${escapeHTML(booking.customerPhone)})</td></tr>
        <tr><th>Guests</th><td>${booking.guestCount ? escapeHTML(booking.guestCount) : "Not specified"}</td></tr>
        <tr><th>Total Package</th><td>${formatINR(booking.totalAmount)}</td></tr>
        <tr><th>Advance Paid</th><td>${formatINR(booking.paidAmount)}</td></tr>
        <tr><th>Balance Due</th><td><strong>${formatINR(bal)}</strong></td></tr>
        <tr><th>Notes</th><td>${escapeHTML(booking.notes || "—")}</td></tr>
      </table>
      <div class="modal-footer no-print">
        <button class="btn btn-danger btn-sm" type="button" data-delete-id="${escapeHTML(booking.id)}">Cancel / Delete Booking</button>
        <a class="btn btn-outline btn-sm" href="https://wa.me/${waPhone}?text=${waText}" target="_blank" rel="noopener noreferrer">WhatsApp Customer</a>
        <button class="btn btn-primary btn-sm" type="button" id="printReceiptBtn">Print Receipt</button>
      </div>
    `;
    detailModal.hidden = false;
    document.getElementById("printReceiptBtn")?.addEventListener("click", () => window.print());
  }

  function sendBrowserReminderNotifications() {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const due = bookings.filter((b) => {
      const diff = diffDaysFromToday(b.date);
      return diff >= 0 && diff <= Number(b.reminderDays || 2);
    });
    if (!due.length) return;
    const first = due[0];
    const diff = diffDaysFromToday(first.date);
    const when = diff === 0 ? "today" : diff === 1 ? "tomorrow" : `in ${diff} days`;
    new Notification("Patil Lawns Event Reminder", {
      body: `${due.length} upcoming event(s): ${first.eventType} for ${first.customerName} is ${when}.`
    });
  }

  // Event Listeners
  quickCheckDate.value = selectedDateISO;
  quickCheckDate.addEventListener("change", () => {
    selectedDateISO = quickCheckDate.value;
    renderQuickCheck(selectedDateISO);
    renderCalendar();
  });

  quickBookDateBtn.addEventListener("click", () => openBookingModal(quickCheckDate.value));
  document.getElementById("openBookingModalBtn").addEventListener("click", () => openBookingModal(selectedDateISO));
  document.getElementById("closeBookingModal").addEventListener("click", () => (bookingModal.hidden = true));
  document.getElementById("cancelBookingBtn").addEventListener("click", () => (bookingModal.hidden = true));
  document.getElementById("closeDetailModal").addEventListener("click", () => (detailModal.hidden = true));
  dismissBannerBtn.addEventListener("click", () => (reminderBanner.hidden = true));

  [eventDateInput, eventSlotInput].forEach((el) => el.addEventListener("change", checkFormConflict));
  [totalAmountInput, paidAmountInput].forEach((el) => el.addEventListener("input", updateBalancePreview));

  bookingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const editId = bookingIdInput.value;
    if (editId && !isAdminUnlocked) {
      showToast("Unlock Admin Mode to edit locked records.");
      return;
    }

    const total = Number(totalAmountInput.value || 0);
    const paid = Number(paidAmountInput.value || 0);
    if (paid > total) {
      showToast("Paid amount cannot exceed Total Package amount.");
      return;
    }

    const record = {
      id: editId || `PL-${Date.now().toString().slice(-5)}`,
      date: eventDateInput.value,
      slot: eventSlotInput.value,
      eventType: eventTypeInput.value,
      venueArea: venueAreaInput.value,
      customerName: customerNameInput.value.trim(),
      customerPhone: customerPhoneInput.value.trim(),
      guestCount: guestCountInput.value ? Number(guestCountInput.value) : null,
      reminderDays: Number(reminderDaysInput.value || 2),
      totalAmount: total,
      paidAmount: paid,
      notes: eventNotesInput.value.trim(),
      locked: true,
      createdAt: new Date().toISOString()
    };

    if (editId) {
      const idx = bookings.findIndex((b) => b.id === editId);
      if (idx !== -1) bookings[idx] = { ...bookings[idx], ...record };
      showToast("Booking updated & re-locked.");
    } else {
      bookings.push(record);
      showToast("Booking saved & locked.");
    }

    saveBookings();
    bookingModal.hidden = true;
    selectedDateISO = record.date;
    quickCheckDate.value = record.date;
    renderAll();
  });

  // Calendar navigation & day selection
  prevMonthBtn.addEventListener("click", () => {
    currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);
    renderCalendar();
  });
  nextMonthBtn.addEventListener("click", () => {
    currentMonthDate.setMonth(currentMonthDate.getMonth() + 1);
    renderCalendar();
  });
  todayMonthBtn.addEventListener("click", () => {
    currentMonthDate = new Date();
    currentMonthDate.setDate(1);
    selectedDateISO = toLocalISO(new Date());
    quickCheckDate.value = selectedDateISO;
    renderAll();
  });

  calendarGrid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-cal-date]");
    if (!btn) return;
    selectedDateISO = btn.getAttribute("data-cal-date");
    quickCheckDate.value = selectedDateISO;
    renderQuickCheck(selectedDateISO);
    renderCalendar();
  });

  // Search & filters
  [searchBookings, filterEventType, filterPaymentStatus].forEach((el) =>
    el.addEventListener("input", renderBookingsList)
  );

  // Delegation for booking actions & reminder items
  document.addEventListener("click", (e) => {
    const viewBtn = e.target.closest("[data-view-id]");
    if (viewBtn) {
      const b = bookings.find((x) => x.id === viewBtn.getAttribute("data-view-id"));
      if (b) openDetailModal(b);
      return;
    }

    const payBtn = e.target.closest("[data-pay-id]");
    if (payBtn) {
      const b = bookings.find((x) => x.id === payBtn.getAttribute("data-pay-id"));
      if (!b) return;
      const bal = Math.max(0, Number(b.totalAmount) - Number(b.paidAmount));
      const amtStr = window.prompt(`Add payment received for ${b.customerName} (Balance: ${formatINR(bal)}):`, String(bal));
      if (amtStr === null) return;
      const amt = Number(amtStr);
      if (!Number.isFinite(amt) || amt <= 0 || amt > bal) {
        showToast("Enter a valid payment amount up to the remaining balance.");
        return;
      }
      b.paidAmount = Number(b.paidAmount) + amt;
      saveBookings();
      renderAll();
      showToast(`Recorded ${formatINR(amt)} payment.`);
      return;
    }

    const editBtn = e.target.closest("[data-edit-id]");
    if (editBtn) {
      if (!isAdminUnlocked) return showToast("Unlock Admin Mode first.");
      const b = bookings.find((x) => x.id === editBtn.getAttribute("data-edit-id"));
      if (b) openBookingModal(b.date, b);
      return;
    }

    const delBtn = e.target.closest("[data-delete-id]");
    if (delBtn) {
      const id = delBtn.getAttribute("data-delete-id");
      const b = bookings.find((x) => x.id === id);
      if (b && window.confirm(`Cancel & delete booking for ${b.customerName} on ${formatDisplayDate(b.date)}? This will make the date available again.`)) {
        bookings = bookings.filter((x) => x.id !== id);
        saveBookings();
        detailModal.hidden = true;
        renderAll();
        showToast("Cancelled booking deleted. Date is now available.");
      }
    }
  });

  // Admin PIN flow
  adminToggleBtn.addEventListener("click", () => {
    if (isAdminUnlocked) {
      isAdminUnlocked = false;
      renderAll();
      showToast("Admin Mode locked. Records protected.");
      return;
    }
    pinMode = "unlock";
    pinModalTitle.textContent = "Unlock Admin / Developer Mode";
    pinModalDesc.innerHTML = "Enter Admin PIN (default: <code>2026</code>) to edit or delete locked records.";
    pinSubmitBtn.textContent = "Unlock";
    pinInput.value = "";
    pinModal.hidden = false;
    pinInput.focus();
  });

  document.getElementById("changePinBtn").addEventListener("click", () => {
    if (!isAdminUnlocked) {
      showToast("Unlock Admin Mode first to change the PIN.");
      return;
    }
    pinMode = "change";
    pinModalTitle.textContent = "Change Admin PIN";
    pinModalDesc.textContent = "Enter a new numeric PIN (4–10 digits) for Admin / Developer edits.";
    pinSubmitBtn.textContent = "Save PIN";
    pinInput.value = "";
    pinModal.hidden = false;
    pinInput.focus();
  });

  document.getElementById("closePinModal").addEventListener("click", () => (pinModal.hidden = true));
  document.getElementById("cancelPinBtn").addEventListener("click", () => (pinModal.hidden = true));

  pinForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = pinInput.value.trim();
    if (pinMode === "unlock") {
      if (val === getStoredPin()) {
        isAdminUnlocked = true;
        pinModal.hidden = true;
        renderAll();
        showToast("Admin Mode unlocked.");
      } else {
        showToast("Incorrect PIN.");
      }
    } else {
      if (val.length < 4) {
        showToast("PIN must be at least 4 characters.");
        return;
      }
      localStorage.setItem(PIN_KEY, val);
      pinModal.hidden = true;
      showToast("Admin PIN updated.");
    }
  });

  // Browser Alerts
  notifyPermissionBtn.addEventListener("click", async () => {
    if (!("Notification" in window)) {
      showToast("Browser notifications are not supported here; use the top reminder banner.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      showToast("Browser alerts enabled.");
      sendBrowserReminderNotifications();
    } else {
      showToast("Notification permission not granted.");
    }
  });

  // Backup Export / Import
  document.getElementById("exportBackupBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(bookings, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `patil-lawns-backup-${toLocalISO(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Backup downloaded.");
  });

  document.getElementById("importBackupInput").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed)) throw new Error("Invalid backup");
      bookings = parsed;
      saveBookings();
      renderAll();
      showToast("Backup restored successfully.");
    } catch {
      showToast("Invalid backup JSON file.");
    }
    e.target.value = "";
  });

  // PWA Install Prompt & Offline Service Worker
  let deferredInstallPrompt = null;
  const installAppBtn = document.getElementById("installAppBtn");
  const installModal = document.getElementById("installModal");

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
  });

  installAppBtn?.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      return;
    }
    if (installModal) installModal.hidden = false;
  });

  document.getElementById("closeInstallModal")?.addEventListener("click", () => {
    if (installModal) installModal.hidden = true;
  });
  document.getElementById("okInstallModalBtn")?.addEventListener("click", () => {
    if (installModal) installModal.hidden = true;
  });

  if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        // Ignore registration errors on unsupported contexts
      });
    });
  }

  renderAll();
  sendBrowserReminderNotifications();
})();
