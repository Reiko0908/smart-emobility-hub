# Phase 1: Documentation Analysis & Requirement-to-Implementation Mapping

## 1. System Scope & Actor Matrix (Submission #1)
The **Smart E-Mobility Hub** system manages campus-wide electric micro-mobility and EV infrastructure across **BKHCM Campus 1 (Lý Thường Kiệt: `HUB-LTK-A1`, `HUB-LTK-B4`)** and **Campus 2 (Dĩ An: `HUB-DA-H1`, `HUB-DA-KTX`)**.

| Actor | Persona in MVP | Permissions & Responsibilities | Mapped Use Cases | Mapped Screens |
| :--- | :--- | :--- | :--- | :--- |
| **Student / Commuter** | Nguyễn Văn A (`2348192`), Trần Thị B (`2461905`) | Register (`@hcmut.edu.vn`), SSO Login, browse hubs, reserve parking slots, QR gate check-in/out, request smart EV charging, unlock/return shared e-bikes/e-scooters, submit issue reports, top up BKPay wallet. | `UC-01` .. `UC-10` | `SCR-01` .. `SCR-08` *(Mobile App Frame)* |
| **Field Staff** | Lê Hoàng C (`2275041`) | View assigned redistribution queue, execute batch vehicle pickup (`IN_TRANSIT`) & drop-off (`COMPLETED`), log hardware/charger maintenance tickets, audit shift fleet. | `UC-11` .. `UC-14` | `SCR-09` .. `SCR-12` *(Mobile App Frame)* |
| **Hub Operator / Admin** | Võ Minh D (`2190438`) | Monitor real-time IoT hub telemetry, trigger EDF/LLF Smart Charging Scheduler under grid power caps, dispatch fleet redistribution tasks, triage alerts, update tariffs. | `UC-15` .. `UC-19` | `SCR-13` .. `SCR-18` *(Desktop Console)* |

---

## 2. Full Requirement-to-Implementation Mapping (19 Use Cases & 18 UI Screens)

| Req ID | Use Case ID & Name | UI Screen | Relevant Classes & Methods (Submission #3) | Expected Behavior & State Transitions | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **FR-01** | **UC-01**: Register, Authenticate & Switch Role | `SCR-01` | `AuthUserService.registerStudent()`, `loginWithCredentials()`, `switchRole()`, `User` | Validates `@hcmut.edu.vn` email & unique student ID on signup, enforces 5-attempt lockout, switches RBAC context, logs UML trace. | Implemented |
| **FR-02** | **UC-02**: View & Manage Commuter Profile | `SCR-01` | `AuthUserService.getCurrentUser()`, `User` | Displays student/staff ID, eco-badge, and active wallet balance. | Implemented |
| **FR-03** | **UC-03**: Browse Campus Hubs & Live Availability | `SCR-02` | `Hub`, `Hub.availableParkingSlots`, `Hub.totalSharedVehicles` | Renders live parking, charger, and shared vehicle counts across 4 BKHCM hubs. | Implemented |
| **FR-04** | **UC-04**: Reserve Smart Parking Slot | `SCR-03` | `ParkingReservationService.reserve()`, `ParkingReservation` | Validates capacity & 15% return buffer (`BR-18`), checks overlapping license-plate conflicts, debits wallet, transitions `PENDING -> CONFIRMED`. | Implemented |
| **FR-05** | **UC-05**: QR Gate Check-In & Check-Out | `SCR-04` | `ParkingReservationService.checkIn()`, `checkOut()` | Transitions `CONFIRMED -> ACTIVE` on Check-In and `ACTIVE -> COMPLETED` on Check-Out, releasing hub slot. | Implemented |
| **FR-06** | **UC-06**: Cancel Parking Reservation | `SCR-04` | `ParkingReservationService.cancelReservation()`, `User.credit()` | Transitions `CONFIRMED -> CANCELLED`, releases locked slot, refunds wallet deposit. | Implemented |
| **FR-07** | **UC-07**: Request Smart EV Charging | `SCR-05` | `SmartChargingSchedulerService.submitChargingRequest()`, `ChargingRequest` | Validates `targetSoc > currentSoc`, calculates energy needed (kWh) & laxity hours, queues request (`REQUESTED -> SCHEDULED`). | Implemented |
| **FR-08** | **UC-08**: Monitor & Control Active Charging Session | `SCR-06` | `SmartChargingSchedulerService.startChargingSession()`, `completeChargingSession()` | Transitions `SCHEDULED -> CHARGING -> COMPLETED`, surfaces explainable priority reason (`SR-05`), updates vehicle SoC and releases grid allocation. | Implemented |
| **FR-09** | **UC-09**: Rent & Return Shared E-Vehicle | `SCR-07` | `VehicleRentalService.rentVehicle()`, `returnVehicle()`, `VehicleRental` | Checks SoC >= 30%, generates PIN, transitions `RESERVED -> IN_USE -> RETURNED -> COMPLETED`, settles `BR-05` distance+duration fare, updates hub fleet counts. | Implemented |
| **FR-10** | **UC-10**: Top-Up BKPay Wallet & Submit Student Issue Report | `SCR-01`, `SCR-07`, `SCR-08` | `AuthUserService.topUpWallet()`, `HubMonitoringService.submitStudentReport()`, `User.credit()` | Enforces whole-VND top-ups between 10,000 and 10,000,000 VND, appends immutable ledger record, and lets students file `OPEN`/`MEDIUM` hub/vehicle issue tickets. | Implemented |
| **FR-11** | **UC-11**: View Assigned Redistribution Queue | `SCR-09` | `RedistributionService`, `RedistributionTask` | Displays prioritized fleet rebalancing tasks assigned to Field Staff. | Implemented |
| **FR-12** | **UC-12**: Execute Batch Vehicle Pickup & Drop-Off | `SCR-10` | `RedistributionService.advanceTaskState()`, `RedistributionTask.transitionTo()` | Transitions `ASSIGNED -> IN_TRANSIT` (deducts source hub fleet) and `IN_TRANSIT -> COMPLETED` (credits target hub fleet). | Implemented |
| **FR-13** | **UC-13**: Report Field Maintenance / Fault Ticket | `SCR-11` | `RedistributionService.reportMaintenance()` | Creates `OPEN` hardware/charger fault ticket associated with specific hub asset. | Implemented |
| **FR-14** | **UC-14**: Audit Shift Fleet & Handover Log | `SCR-12` | `Hub.fleetFillRatio`, `Hub.totalSharedVehicles` | Summarizes E-Bike and E-Scooter inventory ratios across all campus hubs. | Implemented |
| **FR-15** | **UC-15**: Monitor Real-Time IoT Hub Telemetry | `SCR-13` | `HubMonitoringService.simulateTelemetryTick()`, `Hub` | Updates cabinet temperature, transformer load, occupancy ratio, and status (`ONLINE`/`CONGESTED`/`LOW_FLEET` with `BR-21` priority). | Implemented |
| **FR-16** | **UC-16**: Run EDF/LLF Smart Charging Scheduler | `SCR-14` | `SmartChargingSchedulerService.generateSchedule()` | Sorts active requests by Earliest Deadline / Least Laxity, allocates kW under `maxGridPowerKw`, preempts low-priority load if needed. | Implemented |
| **FR-17** | **UC-17**: Dispatch Manual/Auto Redistribution Task | `SCR-15` | `RedistributionService.createTask()` | Validates source hub surplus >= requested quantity, creates task (`CREATED -> ASSIGNED`). | Implemented |
| **FR-18** | **UC-18**: Triage Telemetry Alerts & Maintenance | `SCR-16` | `HubMonitoringService.acknowledgeAlert()`, `resolveMaintenanceTicket()` | Acknowledges critical/warning telemetry alerts and resolves field tickets. | Implemented |
| **FR-19** | **UC-19**: Configure Dynamic Tariffs & Hub Policy | `SCR-17`, `SCR-18` | `HubMonitoringService.updateTariffPolicy()` | Updates hourly parking, kWh charging, and 30-min rental tariffs system-wide and syncs `ratePer30Min` on all shared vehicles. | Implemented |

---

## 3. Cross-Document Consistency Resolutions
1. **Screen Count Harmonization (12 Functional Views vs. 18 Granular Screens):**
   - Submission #2 groups workflows into 12 functional mockups while the detailed Figma breakdown enumerates 18 granular screens (`SCR-01` through `SCR-18`). Both are preserved by providing all 18 screens grouped cleanly under the 3 actor roles (`STUDENT`, `FIELD_STAFF`, `OPERATOR`), plus a live **UML State-Chart & Sequence Trace Inspector (`SCR-18`)**.
2. **State-Chart Guard Enforcement:**
   - All 4 core state-chart entities (`ParkingReservation`, `ChargingRequest`, `VehicleRental`, `RedistributionTask`) enforce transition guards via `assertValidTransition()` in `src/domain/enums.js`.
