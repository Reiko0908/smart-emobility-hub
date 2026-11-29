// dữ liệu mẫu lưu trong bộ nhớ cho cơ sở 1 và cơ sở 2 hcmut

import {
  User,
  Hub,
  ParkingReservation,
  ChargingRequest,
  SharedVehicle,
  VehicleRental,
  RedistributionTask
} from '../domain/entities.js';
import {
  UserRole,
  ParkingReservationState,
  ChargingRequestState,
  VehicleRentalState,
  RedistributionTaskState
} from '../domain/enums.js';

export class InMemoryRepository {
  constructor() {
    this.resetToSeed();
  }

  resetToSeed() {
    this.users = [
      new User({
        id: 'USR-STU-01',
        name: 'Nguyễn Văn A',
        email: 'vana.nguyen2348192@hcmut.edu.vn',
        studentId: '2348192',
        role: UserRole.STUDENT,
        homeCampus: 'Cơ sở 1 (Quận 10)',
        walletBalance: 285000,
        phone: '0908 234 819',
        badge: 'CSE • Cơ sở 1 (Lý Thường Kiệt)'
      }),
      new User({
        id: 'USR-STU-02',
        name: 'Trần Thị B',
        email: 'thib.tran2461905@hcmut.edu.vn',
        studentId: '2461905',
        role: UserRole.STUDENT,
        homeCampus: 'Cơ sở 2 (Dĩ An)',
        walletBalance: 320000,
        phone: '0903 246 190',
        badge: 'CSE • Cơ sở 2 (Dĩ An)'
      }),
      new User({
        id: 'USR-STF-01',
        name: 'Lê Hoàng C',
        email: 'hoangc.le2275041@hcmut.edu.vn',
        studentId: '2275041',
        role: UserRole.FIELD_STAFF,
        homeCampus: 'Cơ sở 1 (Quận 10)',
        walletBalance: 150000,
        phone: '0912 227 504',
        badge: 'Field Operations • Campus 1 & 2'
      }),
      new User({
        id: 'USR-OP-01',
        name: 'Võ Minh D',
        email: 'minhd.vo2190438@hcmut.edu.vn',
        studentId: '2190438',
        role: UserRole.OPERATOR,
        homeCampus: 'All Campuses',
        walletBalance: 500000,
        phone: '0989 219 043',
        badge: 'Hub Control Center'
      })
    ];

    this.hubs = [
      new Hub({
        id: 'HUB-LTK-A1',
        code: 'LTK-A1',
        name: 'Cổng A1 Lý Thường Kiệt Hub',
        campus: 'Cơ sở 1 (Quận 10)',
        location: '268 Lý Thường Kiệt, P.14, Q.10',
        totalParkingSlots: 40,
        occupiedParkingSlots: 32,
        totalChargers: 12,
        activeChargers: 9,
        maxGridPowerKw: 45.0,
        currentGridLoadKw: 34.2,
        availableEBikes: 14,
        availableEScooters: 9,
        vehicleCapacity: 25,
        temperatureC: 32.4,
        status: 'ONLINE',
        expectedDemand30Min: 4,
        routeOpen: true,
        travelTimesMinutes: {
          'HUB-LTK-B4': 6,
          'HUB-DA-H1': 18,
          'HUB-DA-KTX': 19
        }
      }),
      new Hub({
        id: 'HUB-LTK-B4',
        code: 'LTK-B4',
        name: 'Khu Giảng Đường B4-B6 CSE Hub',
        campus: 'Cơ sở 1 (Quận 10)',
        location: 'Nội khu B4-B6, Cổng Tô Hiến Thành',
        totalParkingSlots: 30,
        occupiedParkingSlots: 28,
        totalChargers: 8,
        activeChargers: 7,
        maxGridPowerKw: 30.0,
        currentGridLoadKw: 26.5,
        availableEBikes: 2,
        availableEScooters: 1,
        vehicleCapacity: 20,
        temperatureC: 33.1,
        status: 'CONGESTED',
        expectedDemand30Min: 6,
        routeOpen: true,
        travelTimesMinutes: {
          'HUB-LTK-A1': 6,
          'HUB-DA-H1': 16,
          'HUB-DA-KTX': 18
        }
      }),
      new Hub({
        id: 'HUB-DA-H1',
        code: 'DA-H1',
        name: 'Tòa H1-H6 Innovation Hub',
        campus: 'Cơ sở 2 (Dĩ An)',
        location: 'Khu ĐHQG TP.HCM, P. Đông Hòa, Dĩ An',
        totalParkingSlots: 60,
        occupiedParkingSlots: 25,
        totalChargers: 16,
        activeChargers: 6,
        maxGridPowerKw: 60.0,
        currentGridLoadKw: 21.0,
        availableEBikes: 19,
        availableEScooters: 14,
        vehicleCapacity: 35,
        temperatureC: 30.8,
        status: 'ONLINE',
        expectedDemand30Min: 5,
        routeOpen: true,
        travelTimesMinutes: {
          'HUB-DA-KTX': 8,
          'HUB-LTK-B4': 16,
          'HUB-LTK-A1': 18
        }
      }),
      new Hub({
        id: 'HUB-DA-KTX',
        code: 'DA-KTX',
        name: 'Trạm Trung Chuyển KTX Khu B',
        campus: 'Cơ sở 2 (Dĩ An)',
        location: 'Cổng chính KTX Khu B ĐHQG',
        totalParkingSlots: 50,
        occupiedParkingSlots: 41,
        totalChargers: 10,
        activeChargers: 8,
        maxGridPowerKw: 40.0,
        currentGridLoadKw: 29.8,
        availableEBikes: 3,
        availableEScooters: 2,
        vehicleCapacity: 30,
        temperatureC: 31.2,
        status: 'LOW_FLEET',
        expectedDemand30Min: 7,
        routeOpen: true,
        travelTimesMinutes: {
          'HUB-DA-H1': 8,
          'HUB-LTK-B4': 18,
          'HUB-LTK-A1': 19
        }
      })
    ];

    this.parkingReservations = [
      new ParkingReservation({
        id: 'RES-1001',
        userId: 'USR-STU-02',
        userName: 'Trần Thị B',
        hubId: 'HUB-LTK-A1',
        hubName: 'Cổng A1 Lý Thường Kiệt Hub',
        slotCode: 'A1-P08',
        vehiclePlate: '60-B1 453.04',
        startTime: '2026-11-13T07:30',
        endTime: '2026-11-13T11:30',
        estimatedFee: 10000,
        state: ParkingReservationState.COMPLETED,
        qrToken: 'QR-BKHCM-RES1001',
        checkedInAt: '2026-11-13T07:33:00Z',
        checkedOutAt: '2026-11-13T11:20:00Z'
      }),
      new ParkingReservation({
        id: 'RES-1002',
        userId: 'USR-STU-01',
        userName: 'Nguyễn Văn A',
        hubId: 'HUB-DA-H1',
        hubName: 'Tòa H1-H6 Innovation Hub',
        slotCode: 'H1-P14',
        vehiclePlate: '59-X3 453.04',
        startTime: '2026-11-13T13:00',
        endTime: '2026-11-13T17:00',
        estimatedFee: 10000,
        state: ParkingReservationState.COMPLETED,
        qrToken: 'QR-BKHCM-RES1002',
        checkedInAt: '2026-11-13T13:02:00Z',
        checkedOutAt: '2026-11-13T16:50:00Z'
      })
    ];

    this.chargingRequests = [
      new ChargingRequest({
        id: 'CHG-2001',
        userId: 'USR-STU-77',
        userName: 'Đỗ Gia H (2310845)',
        hubId: 'HUB-LTK-A1',
        hubName: 'Cổng A1 Lý Thường Kiệt Hub',
        chargerId: 'CHG-LTK-A1-04',
        vehicleType: 'VinFast Feliz S (E-Scooter)',
        currentSoc: 32,
        targetSoc: 90,
        batteryCapacityKwh: 3.5,
        departureTime: '2026-11-14T11:30',
        maxChargingRateKw: 3.3,
        state: ChargingRequestState.CHARGING,
        priorityScore: 88,
        laxityHours: 1.4,
        allocatedPowerKw: 3.1,
        estimatedCost: 7200,
        scheduledSlot: '08:00 - 10:15 (Priority #1)',
        cableConnected: true,
        priorityReason: 'SoC Band 30-34% (Lowest Active Hub Request)'
      }),
      new ChargingRequest({
        id: 'CHG-2002',
        userId: 'USR-STU-02',
        userName: 'Trần Thị B (2461905)',
        hubId: 'HUB-LTK-A1',
        hubName: 'Cổng A1 Lý Thường Kiệt Hub',
        chargerId: 'CHG-LTK-A1-07',
        vehicleType: 'Yadea Odora S',
        currentSoc: 55,
        targetSoc: 85,
        batteryCapacityKwh: 2.4,
        departureTime: '2026-11-14T16:30',
        maxChargingRateKw: 2.2,
        state: ChargingRequestState.SCHEDULED,
        priorityScore: 54,
        laxityHours: 5.8,
        allocatedPowerKw: 1.8,
        estimatedCost: 2600,
        scheduledSlot: '09:30 - 11:00 (Load-Shifted Off-Peak)',
        priorityReason: 'SoC Band 55-59% + Standard Wait Queue'
      }),
      new ChargingRequest({
        id: 'CHG-2003',
        userId: 'USR-STU-88',
        userName: 'Phạm Quốc E (2384710)',
        hubId: 'HUB-LTK-B4',
        hubName: 'Khu Giảng Đường B4-B6 CSE Hub',
        chargerId: 'CHG-LTK-B4-02',
        vehicleType: 'Dat Bike Quantum',
        currentSoc: 20,
        targetSoc: 95,
        batteryCapacityKwh: 6.4,
        departureTime: '2026-11-14T10:30',
        maxChargingRateKw: 6.6,
        state: ChargingRequestState.REQUESTED,
        priorityScore: 95,
        laxityHours: 0.4,
        allocatedPowerKw: 0,
        estimatedCost: 16800,
        scheduledSlot: 'Awaiting Scheduler Execution',
        priorityReason: 'Critical SoC Band 20-24% (<30%) + Departure <= 30m'
      })
    ];

    this.vehicles = [
      new SharedVehicle({ id: 'VEH-01', code: 'BK-BIKE-01', type: 'E-BIKE', model: 'VinFast DrgnFly Eco', hubId: 'HUB-LTK-A1', soc: 94, rangeKm: 62, status: 'AVAILABLE', ratePer30Min: 10000 }),
      new SharedVehicle({ id: 'VEH-02', code: 'BK-SCT-05', type: 'E-SCOOTER', model: 'Segway Ninebot Max G2', hubId: 'HUB-LTK-A1', soc: 88, rangeKm: 48, status: 'AVAILABLE', ratePer30Min: 14000 }),
      new SharedVehicle({ id: 'VEH-03', code: 'BK-BIKE-12', type: 'E-BIKE', model: 'Yamaha PAS Campus', hubId: 'HUB-LTK-B4', soc: 79, rangeKm: 44, status: 'AVAILABLE', ratePer30Min: 10000 }),
      new SharedVehicle({ id: 'VEH-04', code: 'BK-SCT-19', type: 'E-SCOOTER', model: 'Xiaomi Pro 4 Campus', hubId: 'HUB-DA-H1', soc: 97, rangeKm: 55, status: 'AVAILABLE', ratePer30Min: 14000 }),
      new SharedVehicle({ id: 'VEH-05', code: 'BK-BIKE-22', type: 'E-BIKE', model: 'VinFast DrgnFly Eco', hubId: 'HUB-DA-H1', soc: 91, rangeKm: 60, status: 'AVAILABLE', ratePer30Min: 10000 }),
      new SharedVehicle({ id: 'VEH-06', code: 'BK-SCT-08', type: 'E-SCOOTER', model: 'Segway Ninebot Max G2', hubId: 'HUB-DA-KTX', soc: 82, rangeKm: 42, status: 'AVAILABLE', ratePer30Min: 14000 })
    ];

    this.vehicleRentals = [
      new VehicleRental({
        id: 'RNT-3001',
        userId: 'USR-STU-01',
        userName: 'Nguyễn Văn A',
        vehicleId: 'VEH-05',
        vehicleCode: 'BK-BIKE-22',
        vehicleType: 'E-BIKE',
        originHubId: 'HUB-DA-KTX',
        originHubName: 'Trạm Trung Chuyển KTX Khu B',
        destinationHubId: 'HUB-DA-H1',
        destinationHubName: 'Tòa H1-H6 Innovation Hub',
        plannedDurationMins: 30,
        estimatedCost: 10000,
        actualCost: 10000,
        state: VehicleRentalState.COMPLETED,
        unlockPin: '4912',
        startedAt: '2026-11-12T07:10:00Z',
        endedAt: '2026-11-12T07:28:00Z'
      })
    ];

    this.redistributionTasks = [
      new RedistributionTask({
        id: 'RDS-4001',
        sourceHubId: 'HUB-LTK-A1',
        sourceHubName: 'Cổng A1 Lý Thường Kiệt Hub',
        targetHubId: 'HUB-LTK-B4',
        targetHubName: 'Khu Giảng Đường B4-B6 CSE Hub',
        vehicleType: 'E-BIKE',
        quantity: 6,
        priority: 'URGENT',
        assignedStaffId: 'USR-STF-01',
        assignedStaffName: 'Lê Hoàng C',
        state: RedistributionTaskState.ASSIGNED,
        reason: 'Morning CSE lecture peak at B4-B6 (Fleet < 15%)',
        travelTimeMinutes: 6
      }),
      new RedistributionTask({
        id: 'RDS-4002',
        sourceHubId: 'HUB-DA-H1',
        sourceHubName: 'Tòa H1-H6 Innovation Hub',
        targetHubId: 'HUB-DA-KTX',
        targetHubName: 'Trạm Trung Chuyển KTX Khu B',
        vehicleType: 'E-SCOOTER',
        quantity: 8,
        priority: 'HIGH',
        assignedStaffId: 'USR-STF-01',
        assignedStaffName: 'Lê Hoàng C',
        state: RedistributionTaskState.CREATED,
        reason: 'Evening commuter return wave at KTX Khu B',
        travelTimeMinutes: 8
      })
    ];

    this.maintenanceTickets = [
      {
        id: 'MNT-5001',
        hubId: 'HUB-LTK-B4',
        hubName: 'Khu Giảng Đường B4-B6 CSE Hub',
        assetCode: 'CHG-B4-08',
        issueType: 'CHARGER_OVERHEAT',
        severity: 'HIGH',
        reportedBy: 'Lê Hoàng C (2275041)',
        description: 'Connector relay thermal sensor > 65°C during peak load.',
        status: 'OPEN',
        repairResult: null,
        sensorNormal: false,
        createdAt: '2026-11-14T06:45:00Z'
      }
    ];

    this.alerts = [
      {
        id: 'ALT-6001',
        hubId: 'HUB-LTK-B4',
        hubName: 'Khu Giảng Đường B4-B6 CSE Hub',
        severity: 'CRITICAL',
        category: 'FLEET_SHORTAGE',
        message: 'Shared vehicle availability at B4-B6 dropped to 15% (3 vehicles left).',
        acknowledged: false,
        timestamp: '2026-11-14T07:15:00Z'
      },
      {
        id: 'ALT-6002',
        hubId: 'HUB-LTK-B4',
        hubName: 'Khu Giảng Đường B4-B6 CSE Hub',
        severity: 'WARNING',
        category: 'GRID_LOAD_HIGH',
        message: 'Transformer load at 88.3% (26.5 kW / 30.0 kW cap). Smart Charging throttling active.',
        acknowledged: false,
        timestamp: '2026-11-14T07:20:00Z'
      }
    ];

    this.tariffPolicy = {
      parkingPerHourVnd: 2500,
      chargingPerKwhOffPeakVnd: 2800,
      chargingPerKwhPeakVnd: 3500,
      eBikePer30MinVnd: 10000,
      eScooterPer30MinVnd: 14000,
      overstayPenaltyMultiplier: 2.0,
      studentDiscountPercent: 15
    };

    this.transactions = [
      {
        id: 'TXN-9001',
        userId: 'USR-STU-01',
        type: 'TOP_UP',
        description: 'Nạp ví BKPay / VietQR',
        amount: 200000,
        balanceAfter: 295000,
        timestamp: '2026-11-12T06:50:00Z'
      },
      {
        id: 'TXN-9002',
        userId: 'USR-STU-01',
        type: 'RENTAL_FEE',
        description: 'Thuê xe BK-BIKE-22 (KTX Khu B -> Tòa H1)',
        amount: -10000,
        balanceAfter: 285000,
        timestamp: '2026-11-12T07:28:00Z'
      }
    ];

    this.umlTraceLog = [
      {
        id: 'TRC-01',
        timestamp: '07:30:00',
        useCase: 'Reserve parking & charging (EV)',
        ruleRef: '15% Return Buffer & Atomic Slot Lock',
        actor: 'STUDENT (2348192)',
        sequence: 'UI -> ParkingReservationService.reserve() [15% Buffer & Atomic Lock] -> ParkingReservation[PENDING -> CONFIRMED]',
        entity: 'ParkingReservation (RES-1001)',
        fromState: 'PENDING',
        toState: 'CONFIRMED'
      },
      {
        id: 'TRC-02',
        timestamp: '08:00:00',
        useCase: 'Generate smart charging schedule',
        ruleRef: '5% SoC Band Priority',
        actor: 'OPERATOR (2190438)',
        sequence: 'UI -> SmartChargingSchedulerService.generateSchedule() [5% Band Priority Sort] -> ChargingRequest[SCHEDULED -> CHARGING]',
        entity: 'ChargingRequest (CHG-2001)',
        fromState: 'SCHEDULED',
        toState: 'CHARGING'
      }
    ];
  }

  logTrace({ useCase, ruleRef = '', actor, sequence, entity, fromState, toState }) {
    const entry = {
      id: `TRC-${String(this.umlTraceLog.length + 1).padStart(2, '0')}`,
      timestamp: new Date().toTimeString().slice(0, 8),
      useCase,
      ruleRef,
      actor,
      sequence,
      entity,
      fromState,
      toState
    };
    this.umlTraceLog.unshift(entry);
    return entry;
  }
}
