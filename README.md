# Kumpuni — Repair Shop Job Tracker

A web app for a small phone, laptop and gadget repair shop. Log every device that comes in, track it from diagnosis to pickup, and print claim stubs.

**Type:** Business · Web app (HTML, CSS, JavaScript)

## Features
- **New job intake:** customer, device, problem, items left with the device (charger, SIM, memory card…), condition notes, estimate and deposit
- **Claim stub** you can print, with the ticket number (e.g. `KP-1047`), balance, warranty and storage-fee terms
- **Job flow:** Received → Diagnosing → (Waiting for parts) → Repairing → Ready → Claimed, or Cancelled
- A job can't start repairing until it has an estimate (so the customer approves the price first)
- **Release check:** asks you to collect the balance before marking the device claimed
- **Parts used** per job, showing parts cost vs. labor/profit
- **Storage fee** of ₱10/day for devices left unclaimed for 30+ days, highlighted in red
- **SMS text** ready to copy for "ready for pickup" and "waiting for parts"
- Totals: active jobs, ready for pickup, waiting for parts, this month's revenue and profit after parts
- Filter by status and search by ticket, name, phone or device
- 30-day warranty date shown for claimed jobs

## Run it
Open `index.html`. Data is saved in the browser (localStorage).

---
Made by John Francis. Shop name and sample jobs are fictional.
