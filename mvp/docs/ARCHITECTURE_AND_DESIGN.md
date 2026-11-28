# Phase 2 & 3: Architecture, Class Design & Figma UI System

## 1. Layered Architecture (Submission #3 Alignment)
The codebase strictly separates concerns across four layers:
- **Presentation / UI Layer (`src/ui/AppView.js`, `src/ui/styles.css`, `dist/styles.css`)**: Renders all 18 Figma screens (`SCR-01`..`SCR-18`), automatically presenting an **iPhone 14/15 Mobile App Frame** for Student (`SCR-01`..`SCR-08`) and Field Staff (`SCR-09`..`SCR-12`) views and a **Full-Width Desktop Operations Console** for Operator (`SCR-13`..`SCR-18`) views, with a live topbar toggle (`📱 Mobile Frame` / `🖥️ Desktop View`).
- **Controller / Facade Layer (`src/controllers/AppController.js`)**: Coordinates state snapshots and delegates user actions to domain services.
- **Business Logic / Service Layer (`src/services/HubServices.js`)**:
  - `AuthUserService` (`auth_user` subsystem)
  - `ParkingReservationService` (`parking_reservation` subsystem)
  - `SmartChargingSchedulerService` (`smart_charging` subsystem)
  - `VehicleRentalService` (`vehicle_rental` subsystem)
  - `RedistributionService` (`redistribution` subsystem)
  - `HubMonitoringService` (`hub_monitoring` subsystem)
- **Domain & Repository Layer (`src/domain/enums.js`, `src/domain/entities.js`, `src/repositories/InMemoryRepository.js`)**: Encapsulates entities, state machines, transition guards (`assertValidTransition`), and BKHCM seed data across 4 hubs (`HUB-LTK-A1`, `HUB-LTK-B4`, `HUB-DA-H1`, `HUB-DA-KTX`).

## 2. Visual Design Tokens (Figma Reference: Coquette × Retro Editorial × Modern Mobility)
- **Primary Brand Blue (HCMUT / Bach Khoa Blue)**:
  - `--bk-blue: #004B8D`, `--bk-blue-dark: #003366`, `--bk-blue-soft: #E8F1F8`, `--bk-blue-border: #9BC2E6`
- **Editorial Surfaces**:
  - `--warm-ivory: #F7F1E8`, `--surface-card: #FCF9F5`, `--surface-pure: #FFFFFF`
- **Coquette & Editorial Accents**:
  - `--soft-blush: #E8C7CF`, `--blush-soft: #F7ECEF`, `--dusty-rose: #C18491`, `--burgundy: #78434D`
- **Typography, Borders & Operator Sidebar**:
  - `--ink: #241C19`, `--cocoa-brown: #5B4943`, `--cocoa-muted: #8A766F`, `--border-fine: #E2D6C8`, `--border-strong: #C9B8A8`, `--sidebar-editorial: #3B282C`
  - **Fonts**: `'Cormorant Garamond'` (Editorial Headings & KPIs), `'Inter'` (UI Body & Controls), `'JetBrains Mono'` (Telemetry, Codes & IDs)
