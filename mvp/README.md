# HCMUT E-Mobility Hub MVP

A simulation of a smart e-mobility hub system on the HCMUT campuses (Campus 1, District 10 & Campus 2, Di An) for 3 roles: **Student**, **Field Staff**, and **Operator**.

## 1. Quick Start

### Option 1: Open directly, no install
Open `dist/index.html` in a browser (Chrome, Edge, Firefox, Safari).

### Option 2: Run the Python local server
```bash
python server.py
```
Opens automatically at `http://localhost:8080`.

### Option 3: Build & run the automated tests with Node.js
```bash
# Bundle src/ into dist/app.bundle.js and dist/styles.css
npm run build

# Run all 24 automated test suites (TC-01 -> TC-24)
npm test

# Start the local web server at http://localhost:8080
npm start
```

## 2. Demo Accounts

| Role | Name | ID | Default campus | Starting wallet |
| :--- | :--- | :--- | :--- | :--- |
| **Student** | Nguyễn Văn A | `2348192` | Campus 1 (District 10) | `285,000 VND` |
| **Student** | Trần Thị B | `2461905` | Campus 2 (Di An) | `320,000 VND` |
| **Field Staff** | Lê Hoàng C | `2275041` | Campus 1 & 2 | `150,000 VND` |
| **Operator** | Võ Minh D | `2190438` | Whole system | `500,000 VND` |

## 3. What-If Simulation Cases Explained (`SCR-13`)

**What-If Demand Simulation** is on **Operator → Hub Overview (`SCR-13`)**. It lets the operator forecast vehicle shortages before peak hours without touching live data.

### How the algorithm works
1. The system takes an **isolated snapshot** of the 4 hubs at the moment the button is pressed.
2. It computes the expected demand over the next 30 minutes at the target hub: `ProjectedDemand30Min = ceil(expectedDemand30Min × surge_factor)`.
3. It finds the source hub with the largest E-Bike surplus that still keeps its minimum stock (`minSourceStock = max(expectedDemand30Min, ceil(20% × capacity))`).
4. It computes the suggested transfer size (`1–6` vehicles) from the forecast shortage, the source hub's surplus, and the actual free docks at the target hub (`targetFreeDocks`).

### The 5 What-If Simulation cases
1. **Case 1 — Isolated Read-Only Preview:**
   - Choose a **Target Hub** (e.g. `Khu Giảng Đường B4-B6`, which has only `2` E-Bikes) and a **Demand Scenario** (`1.0x`, `1.35x`, `1.6x`, `2.0x`), then click **Run Simulation**.
   - This creates record `SIM-7001` with status `Ready to Apply`. The real vehicle counts on the 4 hub cards below **stay exactly the same** (verified automatically by `TC-22`).
2. **Case 2 — Apply a valid suggestion (`<= 30 minutes` old and fleet drift `<= 10%`):**
   - Click **Create Transfer** right after running the simulation.
   - The system checks that the snapshot is `<= 30 minutes` old and that the network-wide fleet total has not drifted more than `10%`. It then creates a real redistribution order (`RDS-4003`, status `Assigned`) in the **Field Staff** queue (`SCR-09` / `SCR-10`).
3. **Case 3 — Snapshot older than 30 minutes (`> 30m Expired`):**
   - If applied after more than 30 minutes, the forecast is no longer reliable.
   - On `SCR-13`, click **Test >30m Expired** next to `Create Transfer`. The system simulates a `+35 minute` timestamp and blocks it with `Simulation snapshot expired: Age (...) exceeds 30-minute limit.`
4. **Case 4 — Large real fleet change (`> 10% Fleet Drift`):**
   - If the total number of vehicles parked at the hubs changes by more than **10%** since the snapshot (`|currentTotal - baselineTotal| / baselineTotal > 0.10`), the system refuses to apply it and reports `Simulation snapshot stale: Fleet count drifted by ... (> 10% limit).`
5. **Case 5 — Blocked by operational limits when creating the order:**
   - **Create Transfer** goes through the real redistribution checks: a field staff member can hold at most **3 open orders**. By default Lê Hoàng C already has 2 sample orders (`RDS-4001`, `RDS-4002`), so creating a 3rd succeeds, but a 4th (before completing or cancelling one) is blocked with `Field Staff workload limit reached`.

## 4. Running All 24 Automated Test Cases (`npm test`)

Run this in the `mvp/` folder:
```bash
npm test
```
Expected final output: `ALL 24/24 TEST SUITES PASSED SUCCESSFULLY!`

| TC | What it checks | Expected |
| :--- | :--- | :--- |
| **TC-01** | Student login on Campus 1 & 2, account switching, BKPay wallet top-up (blocks `< 10,000 VND`) | `PASS` |
| **TC-02** | Parking reservation, blocks duplicate license plate in the same time slot, `CONFIRMED -> ACTIVE -> COMPLETED`, blocks cancelling after entry | `PASS` |
| **TC-03** | Smart EV charging request, allowed delay (slack/laxity), start and complete charging | `PASS` |
| **TC-04** | Shared vehicle rental (`IN_USE`), blocks renting a busy vehicle, return to dock and actual fare | `PASS` |
| **TC-05** | Redistribution order between 2 hubs through the full flow `ASSIGNED -> IN_TRANSIT -> COMPLETED` | `PASS` |
| **TC-06** | Operator acknowledges alerts (`acknowledgeAlert`) and updates the price list | `PASS` |
| **TC-07** | Syntax and compile check of `dist/app.bundle.js` via `node:vm` | `PASS` |
| **TC-08** | Syncs new rental prices to all shared vehicles and rejects non-positive prices (`<= 0`) | `PASS` |
| **TC-09** | Parking congestion (`CONGESTED` at `>= 90%`) takes priority over low fleet (`LOW_FLEET` at `<= 20%`) | `PASS` |
| **TC-10** | Keeps `15%` of slots as a return buffer (`returnBufferSlots`) and generates the charging-priority explanation | `PASS` |
| **TC-11** | Boots the bundle, checks the login screen, student registration form, student issue form, and renders all of `SCR-01..SCR-18` | `PASS` |
| **TC-12** | 5 wrong passwords in a row lock the account for 15 minutes; unlocks after 16 minutes | `PASS` |
| **TC-13** | 3 independent shared-vehicle state regions and battery boundaries `29%` (locked + auto-charge), `30%`, `31%` | `PASS` |
| **TC-14** | A technical fault report suspends the device immediately (`SUSPENDED`); it reopens only when the repair result is `PASS` + sensors are stable | `PASS` |
| **TC-15** | Max 1 held vehicle per student, hold auto-cancels after 15 minutes (idempotent), resource locking (`LockManager`) | `PASS` |
| **TC-16** | Parking + EV charging booking, atomic rollback when no charger is free, sensor mismatch `> 2 minutes` (`NEEDS_CHECK` + slot swap), blocks at the `15%` buffer | `PASS` |
| **TC-17** | Redistribution order constraints: closed route, travel time `> 20 minutes`, source hub minimum stock, not enough docks at target, more than 3 orders per staff member | `PASS` |
| **TC-18** | Redistribution exception paths: partial delivery (`PARTIALLY_COMPLETED`), failure (`FAILED`), cancel (`CANCELLED`), not picked up within 30 minutes (`EXPIRED`) | `PASS` |
| **TC-19** | Charging order by `5%` battery bands (`20%` & `24%` before `28%`), vehicles leaving within `<= 30 minutes` first within the same band | `PASS` |
| **TC-20** | Charger fault handling: safe stop, records kWh delivered, locks the faulty charger and moves the session to a free charger at the same hub | `PASS` |
| **TC-21** | Hub grid power limit, `80%` charging cutoff at peak, minimum `3.3 kW` throttling, pause (`PAUSED`) and resume (`CHARGING`) | `PASS` |
| **TC-22** | What-If Simulation isolation (live data unchanged), blocks snapshots `> 30 minutes`, allows applying when `<= 30 minutes` & drift `<= 10%` | `PASS` |
| **TC-23** | Horizontally scrolling tables `.table-wrapper`, phone frame `.ios-body-inner` and safe-area viewport | `PASS` |
| **TC-24** | Extra charge / refund of the difference on return based on time + distance, `@hcmut.edu.vn` account registration, student device issue report | `PASS` |

## 5. Manual UI Walkthrough Checklist

### A. Login & Student flow (`SCR-01` → `SCR-08`)
1. **Register & log in (`SCR-01`):**
   - On the first screen, click **Register HCMUT Student**. Try an email not ending in `@hcmut.edu.vn` to see it blocked, then enter `minhk.pham@hcmut.edu.vn` + a new student ID to create an account (starts with `50,000 VND`).
   - Click **Sign Out**, then pick the demo card **Nguyễn Văn A (`2348192`)** to log in as a Student.
2. **Browse hubs & reserve parking (`SCR-02`, `SCR-03`, `SCR-04`):**
   - Try the `Cơ sở 1` (Campus 1), `Cơ sở 2` (Campus 2) and `Tất cả` (All) filters in `Campus Hubs`, then click **Parking** on a hub.
   - Choose `Parking Only` or `Parking + EV Charging` → click **Book Slot**.
   - In `Gate Passes` (`SCR-04`), click **Show QR** / **Check In** → **Check Out**, or click **Test Sensor Error** on a `Confirmed` pass to see the slot automatically flagged and swapped.
3. **Book charging & follow the queue (`SCR-05`, `SCR-06`):**
   - Open the **Charging** tab, enter current/target battery → **Book Charger**.
   - Check the priority order in `Charging Queue`, click **Start Charging**, then try **Report Fault** (automatically moves to a backup charger) or **Stop & Unplug**.
4. **Rent a vehicle & quick issue report (`SCR-07`) + BKPay wallet (`SCR-08`):**
   - In `Shared Bikes`, click **Unlock (30m)** on a ready vehicle (`>= 30%` battery), then click **Return B4-B6 Hub** under `My Rides`.
   - Scroll down to the **Report an Issue** card, click **Report Issue** → submit a device issue report.
   - Open **Wallet** (`SCR-08`), try topping up `5,000` (blocked because it is `< 10,000 VND`), then click **+100,000 VND** and check the transaction history.

### B. Field Staff flow (`SCR-09` → `SCR-12`)
1. Switch the role to **Field Staff** (left column on desktop, or Sign Out and pick **Lê Hoàng C**).
2. **`Transfer Tasks` (`SCR-09`) & `Active Transit` (`SCR-10`):**
   - Click **Pick Up** → **Drop Off** on an order to complete it, or try **Partial** (partial delivery), **Failed**, **Check Expired (>30m)**.
   - Open `Active Transit` (`SCR-10`) to see only in-progress trips with the actual free docks (`Hub Dock Space`) at each hub.
3. **`Report Fault` (`SCR-11`) & `Stock Check` (`SCR-12`):**
   - Submit a fault ticket for vehicle `BK-SCT-08` → the vehicle is immediately suspended for maintenance.
   - See the summary of vehicles, free docks and working chargers in `Stock Check` (`SCR-12`).

### C. Operator flow (`SCR-13` → `SCR-18`)
1. Switch the role to **Operator** (**Võ Minh D**). Use the **Mobile Frame / Desktop View** button in the top right to view both layouts.
2. **`Hub Overview` & What-If Simulation (`SCR-13`):**
   - Click **Refresh Sensors** to update hub temperatures and status.
   - Choose **Target Hub** + **Demand Scenario** → click **Run Simulation** → check that the vehicle counts on the 4 hubs below did not change → click **Test >30m Expired** to see the expiry block → click **Create Transfer** to create a real redistribution order.
3. **`Charging Load` (`SCR-14`) & `Transfers` (`SCR-15`):**
   - Click **Rebalance ...** on `SCR-14` to balance each hub's power load.
   - On `SCR-15`, try creating a transfer larger than the free docks or one that takes the source hub below its `Min`, to see the safety blocks; then create a valid one.
4. **`Alerts & Repairs` (`SCR-16`), `Pricing` (`SCR-17`), `Activity Log` (`SCR-18`):**
   - Click **Confirm** on unread alerts and **Mark Fixed** on repair tickets to bring devices back into service.
   - Change service prices in `Pricing` (`SCR-17`) → click **Save Rates**.
   - Open `Activity Log` (`SCR-18`) to review the full history of events and state changes since the session started.

## 6. Folder Structure
```text
smart-emobility-hub-mvp/
├── dist/
│   ├── index.html          # Main UI (open directly or via the server)
│   ├── styles.css          # Stylesheet synced from src/ui/styles.css
│   └── app.bundle.js       # Bundled browser build of all source code
├── scripts/
│   └── build.mjs           # Bundles the ES modules and checks syntax
├── src/
│   ├── domain/             # State enums & entity classes (User, Hub, ...)
│   ├── repositories/       # In-memory sample data for Campus 1 & Campus 2
│   ├── services/           # Business logic (reservations, charging, rentals, redistribution, simulation)
│   ├── controllers/        # Coordination layer between UI and services
│   └── ui/                 # Renders the 18 screens & CSS
├── tests/
│   └── mvp.test.mjs        # 24 automated tests (TC-01..TC-24)
├── docs/                   # Analysis, architecture and demo script docs
├── server.py               # Python local HTTP server
└── package.json
```
