# Patil Lawns — Mangal Karyalay Booking & Payment Manager

Responsive web application for **Patil Lawns** designed for desktop, Android, and Apple iPhone browsers.

## Included Features
- **Instant Date Availability Checker:** Pick any date while talking to a customer to see if it is **Available**, **Partially Booked** (Morning/Evening slot free), or **Booked**.
- **Interactive Monthly Calendar:** Color-coded dates (`Available`, `Partial Slot`, `Booked`, and `Within 2 Days` highlight).
- **Celebration & Payment Register:** Records Event Date, Time Slot (`Full Day`, `Morning`, `Evening`), Celebration Type (`Wedding`, `Haldi`, `Engagement`, `Reception`, `Birthday / Naming`, `Other`), Venue Area, Customer Name & Phone, Guest Count, Total Package (₹), Advance Paid (₹), and auto-calculated Balance Due (₹).
- **1–2 Day Upcoming Event Reminders:** Prominent top reminder banner + optional Browser Notification alerts for events occurring within the configured 1–3 day window.
- **Record Protection & Cancel / Delete Support:** Saved bookings are locked by default against accidental edits. Unlock **Admin Mode** (default PIN: `2026`, changeable once unlocked) to edit existing records. Cancelled bookings can be removed anytime via **Cancel / Delete** (with confirmation) to free up the date immediately, and staff can log additional installment payments via **+ Add Payment**.
- **Customer Receipt & WhatsApp Summary:** Print-friendly booking receipt and one-tap WhatsApp confirmation message with balance details.
- **JSON Backup & Restore:** Export and import booking records as `.json` backup files.

## Important Note on Storage & Hosting
- Currently this standalone app stores bookings in the browser's `localStorage` so it works immediately with zero server setup.
- **Multi-device / iPhone sync:** Because `localStorage` is per-browser/device, to share live data between a desktop and an Apple iPhone, host the folder (e.g., on Netlify/GitHub Pages) and connect a cloud database such as Firebase Firestore or Supabase.
