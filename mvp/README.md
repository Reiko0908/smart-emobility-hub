
# HCMUT E-Mobility Hub MVP

A browser-based MVP simulating a campus smart e-mobility hub network across HCMUT Campus 1 (District 10) and Campus 2 (Dĩ An) for three user roles: **Student**, **Field Staff**, and **Operator**.

## 1. Quick Start

### Option 1: Open Directly (Zero Setup)
Open `dist/index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari).

### Option 2: Python Local Server
```bash
python server.py
```
Automatically opens at `http://localhost:8080`.

### Option 3: Node.js Build, Test Suite & Server
```bash
# Bundle src/ into dist/app.bundle.js and sync dist/styles.css
npm run build

# Run all 24 automated test suites (TC-01 to TC-24)
npm test

# Serve the app at http://localhost:8080
npm start
```

## 2. Pre-Seeded Demo Accounts

| Role | Name | Account ID | Default Campus | Initial Wallet |
| :--- | :--- | :--- | :--- | :--- |
| **Student** | Nguyễn Văn A | `2348192` | Campus 1 (District 10) | `285,000 VND` |
| **Student** | Trần Thị B | `2461905` | Campus 2 (Dĩ An) | `320,000 VND` |
| **Field Staff** | Lê Hoàng C | `2275041` | Campus 1 & 2 | `150,000 VND` |
| **Operator** | Võ Minh D | `2190438` | All Campuses | `500,000 VND` |

## 3. What-If Demand Simulation Cases (`SCR-13`)

Available under **Operator → Hub Overview (`SCR-13`)**, the What-If simulator lets operators preview peak demand surges and test rebalancing plans before dispatching real staff orders.

### How It Works
1. Copies all 4 hubs into an **isolated snapshot** (`SIM-7001`, read-only preview).
2. Projects 30-minute demand at the target hub: `ProjectedDemand30Min = ceil(expectedDemand30Min * surgeMultiplier)`.
3. Selects the donor hub with the highest E-Bike surplus while preserving its minimum stock (`minSourceStock = max(expectedDemand30Min, ceil(20% * vehicleCapacity))`).
4. Computes the recommended transfer size (`1–6` E-Bikes), bounded by projected deficit, donor surplus, and available free docks at the target hub (`targetFreeDocks`).

### 5 Simulation Cases
1. **Case 1 — Isolated Read-Only Preview:**
   - Choose a **Target Hub** (e.g., `Khu Giảng Đường B4-B6`, currently at `2` E-Bikes) and a **Demand Scenario** (`1.0x`, `1.35x`, `1.6x`, `2.0x`), then click **Run Simulation**.
   - Generates a snapshot (`Ready to Apply`) while live vehicle counts across all 4 hubs remain completely unchanged (verified by `TC-22`).
2. **Case 2 — Valid Apply (`<= 30 mins` & `<= 10%` fleet drift):**
   - Click **Create Transfer** immediately after running a simulation.
   - Once freshness (`<= 30 mins`) and fleet drift (`<= 10%`) pass, the snapshot turns `Applied` and creates a real `Assigned` transfer task (`RDS-4003`) in the Field Staff queue (`SCR-09` / `SCR-10`).
3. **Case 3 — Expired Snapshot (`> 30 mins` rejected):**
   - Snapshots older than 30 minutes are rejected so stale forecasts are not executed.
   - On `SCR-13`, click **Test >30m Expired** next to `Create Transfer` to simulate `+35 minutes` and trigger `Simulation snapshot expired: Age (...) exceeds 30-minute limit.`
4. **Case 4 — Excessive Fleet Drift (`> 10%` rejected):**
   - If total live vehicle stock across all hubs changes by more than **10%** after the snapshot was captured (`|currentTotal - baselineTotal| / baselineTotal > 0.10`), applying is blocked with `Simulation snapshot stale: Fleet count drifted by ... (> 10% limit).`
5. **Case 5 — Real Operational Guard Rejection (e.g., Staff Workload Cap):**
   - Applying delegates to `RedistributionService.createTask`, enforcing live operational limits: Field Staff can hold at most **3 open tasks** at once. Since Lê Hoàng C starts with 2 seeded open tasks (`RDS-4001`, `RDS-4002`), the first applied simulation succeeds as task #3, whereas attempting a 4th open task before completing or cancelling an earlier one is blocked (`Field Staff workload limit reached`).

## 4. Automated Test Suite (`TC-01` – `TC-24`)

Run all 24 suites with zero external dependencies:
```bash
npm test
```
Expected summary output: `ALL 24/24 TEST SUITES PASSED SUCCESSFULLY!`

| Test ID | Coverage Summary | Expected |
| :--- | :--- | :--- |
| **TC-01** | Student login (Campus 1 & 2), account switch, BKPay wallet top-up, reject `< 10,000 VND`, `> 10,000,000 VND`, decimals and non-numeric/`Infinity` input | `PASS` |
| **TC-02** | Parking booking lifecycle (`CONFIRMED -> ACTIVE -> COMPLETED`), overlapping plate conflict, reject cancel after check-in | `PASS` |
| **TC-03** | Smart EV charging request, laxity/priority calculation, session start and completion | `PASS` |
| **TC-04** | Shared vehicle unlock (`IN_USE`), reject concurrent rental, dock return, and actual fare settlement | `PASS` |
| **TC-05** | Create vehicle transfer task and run `ASSIGNED -> IN_TRANSIT -> COMPLETED` with hub stock update | `PASS` |
| **TC-06** | Operator alert acknowledgement and service tariff policy update | `PASS` |
| **TC-07** | Browser bundle integrity check (`dist/app.bundle.js` has no raw `import` and compiles cleanly in `node:vm`) | `PASS` |
| **TC-08** | Propagate updated rental rates to all shared vehicles and reject negative tariff values | `PASS` |
| **TC-09** | Telemetry status priority: near-capacity congestion (`>= 90%`) takes precedence over low fleet (`<= 20%`) | `PASS` |
| **TC-10** | Hub `15%` return buffer calculation (`returnBufferSlots`) and explainable charging priority reasons | `PASS` |
| **TC-11** | End-to-end bundle boot, login/register/student-report DOM checks, and all 18 screens (`SCR-01..SCR-18`) render cleanly without leaking internal spec IDs | `PASS` |
| **TC-12** | 5 consecutive failed logins lock account for 15 minutes; rejected at `+10m`, unlocked and reset at `+16m` | `PASS` |
| **TC-13** | 3 parallel vehicle state regions (`Usage`, `Technical`, `Energy`) and battery thresholds (`29%` locks + auto-charge, `30%`/`31%` eligible, `SUSPENDED` blocks) | `PASS` |
| **TC-14** | Blocking fault immediately suspends asset; return-to-service rejected unless `repairResult === 'PASS'` and `sensorNormal === true` | `PASS` |
| **TC-15** | Single active vehicle limit per student, `LockManager` conflict guard, and idempotent 15-minute hold expiry (`+10m` active, `+16m` expired, `+20m` no duplicates) | `PASS` |
| **TC-16** | Combined Parking + Charging, sensor arrival confirmation, `> 2m` sensor mismatch (`NEEDS_CHECK` + alert + slot reassignment), atomic rollback on charger failure, and `15%` buffer enforcement | `PASS` |
| **TC-17** | Transfer creation guards: closed route, `> 20m` travel time (`21m` rejected, `20m` allowed), source min stock, destination free docks, and `< 3` open tasks per staff | `PASS` |
| **TC-18** | Transfer exception lifecycles: `PARTIALLY_COMPLETED` (4/6 delivered, 2 returned), `EXPIRED` (`> 30m` unaccepted), `FAILED`, and `CANCELLED` | `PASS` |
| **TC-19** | Transitive 5% SoC band sorting (`20%` & `24%` beat `28%`; within same band, `<= 30m` departure goes first) and dynamic rank reason update | `PASS` |
| **TC-20** | Charger fault safe stop, delivered kWh logging, `OUT_OF_SERVICE` lock, and non-duplicate replacement charger assignment at the same hub | `PASS` |
| **TC-21** | Hub grid power cap, `80%` peak SoC cutoff, `3.3 kW` minimum throttling, `PAUSED` overflow, and `resumeChargingSession` recovery | `PASS` |
| **TC-22** | What-If simulation isolation (live hub stock untouched), reject expired snapshot (`+31m`), and valid apply (`+10m`) dispatching an `ASSIGNED` order | `PASS` |
| **TC-23** | Responsive table `.table-wrapper` container queries, keyboard-accessible regions, mobile `.ios-body-inner` scroll padding, and `viewport-fit=cover` safe area | `PASS` |
| **TC-24** | Rental return fare settlement (debit adjustment & refund), `@hcmut.edu.vn` student signup + duplicate ID check, and student issue ticket submission | `PASS` |

## 5. Manual UI Testing Checklist

### A. Student Flow (`SCR-01` → `SCR-08`)
1. **Sign Up & Sign In (`SCR-01`):**
   - Click **Register HCMUT Student**, test a non-`@hcmut.edu.vn` email to verify rejection, then register with a valid `@hcmut.edu.vn` email and new student ID (`50,000 VND` starting balance).
   - Click **Sign Out** and select demo card **Nguyễn Văn A (`2348192`)**.
2. **Campus Hubs & Parking (`SCR-02`, `SCR-03`, `SCR-04`):**
   - Switch between **Cơ sở 1 (Q.10)**, **Cơ sở 2 (Dĩ An)**, and **Tất cả (4)**, then click **Parking** on a hub card.
   - Select **Parking Only** or **Parking + EV Charging** → click **Book Slot** (or **Book Slot + Charger**).
   - On **Gate Passes (`SCR-04`)**, click **Show QR**, **Check In (Enter)** → **Check Out (Leave)**, or click **Demo: Sensor Error** on a `Confirmed` pass to trigger `Needs Check` + automatic slot reassignment.
3. **EV Charging (`SCR-05`, `SCR-06`):**
   - Open **Book Charger**, enter current/target battery and departure time → click **Book Charger**.
   - In **Charging Queue**, review queue priority order, click **Start Charging**, and test **Report Fault** (safe stop + reassignment) or **Stop & Unplug**.
4. **Shared Bikes, Issue Report & Wallet (`SCR-07`, `SCR-08`):**
   - In **Shared Bikes**, click **Rent Now (30m)** (or **Bike QR** → **Unlock via QR**) on an eligible bike (`>= 30%` battery), then click **Return B4-B6 Hub** under **My Rides**.
   - Scroll down to **Report an Issue**, click **Report Issue** → submit a report.
   - In **Wallet (`SCR-08`)**, test `< 10,000 VND` and `> 10,000,000 VND` validation, click **+100,000 VND**, and inspect transaction entries.

### B. Operator Flow (`SCR-13` → `SCR-18`)
1. Click **Operator** in the left sidebar (automatically switches to Desktop view; use **Mobile Frame / Desktop View** in the top bar anytime).
2. **Hub Overview & What-If Simulation (`SCR-13`):**
   - Click **Refresh Sensors** to update hub temperatures and statuses.
   - Pick a **Target Hub** and **Demand Scenario** → click **Run Simulation** (verify live hub counts stay unchanged) → click **Test >30m Expired** (verify rejection) → click **Create Transfer** (dispatches real order to Field Staff).
3. **Charging Load & Transfers (`SCR-14`, `SCR-15`):**
   - On **Charging Load**, click **Rebalance ...** for any hub to balance sessions under its kW cap.
   - On **Transfers**, test source min-stock and target free-dock guards, then create a valid transfer order.
4. **Alerts, Pricing & Activity Log (`SCR-16`, `SCR-17`, `SCR-18`):**
   - Confirm unread alerts (**Confirm**) and resolve open tickets (**Mark Fixed**) to restore suspended assets.
   - Update rates in **Pricing** → **Save Rates**.
   - Open **Activity Log** to audit all actions and state transitions recorded during the session.

### C. Field Staff Flow (`SCR-09` → `SCR-12`)
1. Click **Field Staff** in the left sidebar (switches to Mobile Frame).
2. **Transfer Tasks & Active Transit (`SCR-09`, `SCR-10`):**
   - Advance an order with **Accept** → **Pick Up** → **Drop Off**, or test **Partial**, **Failed**, **Cancel**, and **Check Expired (>30m)**.
   - Open **Active Transit (`SCR-10`)** to inspect open transfers alongside live **Hub Dock Space**.
3. **Report Fault & Stock Check (`SCR-11`, `SCR-12`):**
   - Submit a fault report for `BK-SCT-08` (immediately suspends it from student bookings).
   - Check bike, scooter, free dock, and working charger counts on **Stock Check (`SCR-12`)**.

## 6. Project Structure
```text
smart-emobility-hub-mvp/
├── dist/
│   ├── index.html          # Standalone web entry point
│   ├── styles.css          # Synced stylesheet from src/ui/styles.css
│   └── app.bundle.js       # Bundled application script
├── scripts/
│   └── build.mjs           # Zero-dependency ES module bundler & vm.Script checker
├── src/
│   ├── domain/             # State enums & entity models (User, Hub, SharedVehicle, etc.)
│   ├── repositories/       # In-memory seeded data for Campus 1 & 2 + audit trace log
│   ├── services/           # Business services (parking, charging, rental, transfer, monitoring)
│   ├── controllers/        # Application controller facade
│   └── ui/                 # 18-screen renderer (AppView.js) & stylesheet (styles.css)
├── tests/
│   └── mvp.test.mjs        # Automated test suite (24 suites: TC-01..TC-24)
├── docs/                   # Analysis, architecture, and demo documentation
├── server.py               # Zero-dependency Python local HTTP server
└── package.json
```
