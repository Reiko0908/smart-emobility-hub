# Phase 5: Verification Test Scenarios, Limitations & Presentation Demo Script

## 1. Implemented Test Scenarios (`tests/mvp.test.mjs` — 24/24 Suites Passing)

| Test ID | Scenario Name | Covered Use Cases / Issues | Preconditions & Inputs | Expected Result | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | Auth & Wallet Top-Up Validation | `UC-01`, `UC-02`, `UC-10` | Active Student `2348192` (`Nguyễn Văn A`); top up `50,000 VND`, then attempt `2,000 VND`, `10,000.75`, `1e400`, `10,000,001 VND`; finally top up `10,000,000 VND`. | Balance increases by `50,000 VND`; `2,000 VND` throws minimum error; decimal/`Infinity` throw whole-number error; `> 10,000,000` throws maximum error with balance unchanged; `10,000,000 VND` is accepted. | **PASS** |
| **TC-02** | Parking Reservation State-Chart & Conflict Detection | `UC-04`, `UC-05`, `UC-06` | Reserve slot for `59-K2 888.99` (13:00–15:00), attempt overlapping booking (14:00–16:00), then Check-In & Check-Out. | Overlapping booking rejected; valid reservation transitions `CONFIRMED -> ACTIVE -> COMPLETED`. | **PASS** |
| **TC-03** | Smart EV Charging Laxity & Grid Load Scheduler | `UC-07`, `UC-08`, `UC-16` | Submit request (`25% -> 85% SoC`), run `generateSchedule()`, start & complete session. | Laxity & EDF priority computed; transitions `REQUESTED -> SCHEDULED -> CHARGING -> COMPLETED`. | **PASS** |
| **TC-04** | Shared E-Mobility Rental & Return Workflow | `UC-09`, `BR-05` | Unlock `VEH-01` (`BK-BIKE-01`), verify concurrent lock prevention, return at `HUB-LTK-B4`. | Transitions `RESERVED -> IN_USE -> RETURNED -> COMPLETED`; `actualCost` computed via distance+duration fare and hub inventory updated. | **PASS** |
| **TC-05** | Vehicle Redistribution Batch Lifecycle | `UC-11`, `UC-12`, `UC-17` | Create task transferring 4 E-Bikes from `HUB-DA-H1` to `HUB-LTK-B4`; advance through pickup & drop-off. | Transitions `CREATED -> ASSIGNED -> IN_TRANSIT -> COMPLETED`; source/target hub counts updated. | **PASS** |
| **TC-06** | Operator Telemetry, Alert Triage & Tariff Update | `UC-15`, `UC-18`, `UC-19` | Switch to `OPERATOR` (`2190438`), acknowledge `ALT-6001`, update hourly parking tariff to `3,000 VND`. | Alert marked acknowledged; new tariff reflected in subsequent reservations. | **PASS** |
| **TC-07** | Browser Bundle Syntax & Runtime Compilation Check | `ISSUE-001` Regression | Compile `dist/app.bundle.js` via `node:vm` and verify zero unstripped ES module `import` statements. | Bundle compiles cleanly with zero syntax errors. | **PASS** |
| **TC-08** | Dynamic Tariff Sync to Shared Vehicles & Validation | `UC-19`, `ISSUE-002` Regression | Update `eBikePer30MinVnd: 11,000` and `eScooterPer30MinVnd: 16,000`; attempt negative rate `-500`. | Shared vehicle `ratePer30Min` updates to `11,000 VND`; negative tariff throws validation error. | **PASS** |
| **TC-09** | Telemetry Near-Capacity (`>=90%`) Congestion Priority | `UC-15`, `BR-21`, `ISSUE-003` Regression | Set `HUB-LTK-B4` occupancy $\ge 90\%$ and fleet $\le 20\%$ simultaneously; run `simulateTelemetryTick()`. | Hub status prioritizes `CONGESTED` over `LOW_FLEET`. | **PASS** |
| **TC-10** | Hub 15% Return Buffer (`BR-18`) & Priority Reason (`SR-05`) | `BR-18`, `SR-05`, `ISSUE-006`, `ISSUE-013` | Inspect `hubA1.returnBufferSlots`, `reservableParkingSlotsAfterBuffer`, and `req.priorityReason`. | Buffer equals $\lceil 0.15 \times N \rceil$; charging request exposes non-empty priority explanation. | **PASS** |
| **TC-11** | Browser Bundle Boot & All 18 Screens (`SCR-01`..`SCR-18`) Render | End-to-End UI & Mobile/Desktop Frame Smoke Test | Boot `dist/app.bundle.js` in sandboxed DOM and navigate through `SCR-01`..`SCR-18`. | `window.appUI` initializes and all 18 screens render valid HTML without spec-tag leaks or runtime errors. | **PASS** |
| **TC-12** | 5-Attempt Login Lockout (15m) & Trace Normalization | `BR-16` | Submit 5 wrong passwords for `USR-STU-01`, verify 15m lock, inspect trace `useCase`/`ruleRef` format. | Account locks on 5th failed attempt for 15 minutes; traces follow normalized schema. | **PASS** |
| **TC-13** | SharedVehicle 3 Orthogonal Regions & 30% Battery Threshold | `BR-11` | Test SoC boundaries (`29%`, `30%`, `31%`) and `SUSPENDED` technical state on `VEH-02`. | `<30%` blocks rental & queues auto-charge; `>=30%` allowed only when `(AVAILABLE, OPERATIONAL, NORMAL)`. | **PASS** |
| **TC-14** | Blocking Fault Suspension & Repair Verification | `BR-19`, `BR-23` | Log blocking fault on `BK-SCT-08`, test `FAIL`/`sensorNormal:false`, then resolve with `PASS` & normal sensor. | Vehicle suspends immediately on fault and returns `OPERATIONAL` only on verified repair. | **PASS** |
| **TC-15** | Single Active Hold, 15m Hold Expiry & Concurrency Lock | `BR-04`, `BR-17`, `SR-02` | Hold `VEH-01` for `USR-STU-02`, test concurrent conflict & lock, advance clock `+10m` and `+16m`. | Concurrent hold rejected; hold expires idempotently after 15 minutes. | **PASS** |
| **TC-16** | Combined Parking+Charging, Buffer, Rollback & Mismatch | `UC-05`, `BR-05`, `BR-18`, `SR-01`, `SR-02` | Submit combined reservation at `HUB-DA-H1` and test sensor-mismatch & rollback guards. | Linked `ChargingRequest` created; atomic rollback preserves state on failure. | **PASS** |
| **TC-17** | Redistribution Guards: Stock, Route <=20m, Capacity & Load | `UC-13`, `BR-22` | Test minimum stock, target dock capacity, 20-minute route cap, and `<3` staff open-task limit. | Violating orders rejected; valid boundary tasks assigned cleanly. | **PASS** |
| **TC-18** | Redistribution Exceptions: Partial, Failed, Cancelled & Expired | `UC-12`, `UC-18`, `BR-22` | Execute partial delivery on `RDS-4001`, expire `RDS-4002` at `+35m`, transition `FAILED` and `CANCELLED`. | Hub counts adjust only for delivered units; unaccepted orders expire after 30m. | **PASS** |
| **TC-19** | Charging 5% SoC Bands, Departure Tie-Break & Priority Reason | `BR-07`, `SR-05` | Schedule `20%`, `24%`, `28%` SoC requests with tight departure windows. | Requests group by 5% SoC band with departure tie-break and clear `priorityReason`. | **PASS** |
| **TC-20** | Charger Fault Safe Stop & Same-Hub Reassignment | `BR-09` | Fault active charger during session; verify energy recorded and healthy charger assigned. | Session stops safely, records delivered kWh, and reassigns same-hub charger. | **PASS** |
| **TC-21** | Grid Power Cap, 80% Cutoff & 3.3 kW Throttling/Pause | `BR-10`, `NIFR-05`, `NIFR-07` | Constrain EV power to `4.0 kW` with strict `3.3 kW` min and `80%` cutoff; resume paused request. | High-priority request throttled inside `[3.3, 4.0] kW`; lower priority pauses and resumes cleanly. | **PASS** |
| **TC-22** | What-If Simulation Isolation & Snapshot Validity | `UC-16`, `UC-17`, `BR-15`, `SR-04` | Run `1.5x` demand surge simulation, test `+31m` expiry rejection and `+10m` valid application. | Live fleet untouched by simulation; expired snapshots blocked, valid snapshots dispatch task. | **PASS** |
| **TC-23** | Responsive Table Wrappers, Mobile Frame & Safe Area Support | UI Layout Regression | Inspect built `dist/index.html`, `dist/styles.css`, and mobile renders of `SCR-16`, `SCR-18`. | `.table-wrapper`, `@container data-table`, `.ios-body-inner`, and `viewport-fit=cover` present. | **PASS** |
| **TC-24** | Rental Fare Settlement, Student Registration & Issue Report | `UC-01`, `UC-10`, `BR-05` | Test debit (`51,000` vs `10,000`) & refund (`8,000` vs `14,000`) settlements, `@hcmut.edu.vn` registration, and student report. | Wallet settles diff accurately; valid student gets `50,000 VND`; duplicate ID rejected; `MEDIUM` ticket logged. | **PASS** |

---

## 2. Known Limitations (MVP Scope)
1. **In-Memory / Browser State Persistence**: Data resets on full page reload (`F5`) to guarantee a clean, deterministic state for classroom demonstrations.
2. **Simulated Hardware & Payment Gateways**: QR gate scanners, IoT DHT20/CoreIoT telemetry frames, and VietQR/BKPay bank webhooks are simulated in software.

---

## 3. Suggested 5-Minute End-to-End Presentation Demo Sequence
1. **Step 1 — Student Commuter Flow in Mobile App Frame (`SCR-02` → `SCR-03` → `SCR-04`)**:
   - Start as **Nguyễn Văn A (`2348192`)** on `SCR-02` (Campus Hub Map inside the iPhone X `375×812` Mobile App Frame).
   - Go to `SCR-03`, reserve a parking slot at **Cổng A1 Lý Thường Kiệt Hub**, and show the automatic transition to `SCR-04` (`CONFIRMED`). Click **QR Check-In** (`ACTIVE`) and **QR Check-Out** (`COMPLETED`).
2. **Step 2 — Smart EV Charging & Rental (`SCR-05` → `SCR-06` → `SCR-07`)**:
   - On `SCR-05`, submit a charging request (`28% -> 90% SoC`). Inspect the calculated **Laxity (h)**, **EDF Priority Score**, and **Priority Reason (`SR-05`)** on `SCR-06`.
   - On `SCR-07`, click **QR Unlock (30m)** on `BK-BIKE-01`, then click **Return at B4-B6 Hub**.
3. **Step 3 — Field Staff Redistribution Flow in Mobile App Frame (`SCR-09` → `SCR-11`)**:
   - Click **Staff** in the sidebar Role Switcher (`Lê Hoàng C - 2275041`).
   - On `SCR-09`, click **Start Pickup (In Transit)** and **Confirm Drop-Off** on Task `RDS-4001` to rebalance 6 E-Bikes to **B4-B6 CSE Hub**.
4. **Step 4 — Operator Desktop Console & UML Trace Verification (`SCR-13` → `SCR-14` → `SCR-18`)**:
   - Switch to **Operator** (`Võ Minh D - 2190438`), which automatically switches the viewport to the **Desktop Operations Console**. Click **Simulate IoT Telemetry Tick** on `SCR-13`, run the **EDF/LLF Grid Scheduler** on `SCR-14`, and open **`SCR-18` (UML Trace Matrix)** to show the live sequence & state-chart log of every action performed during the demo.
