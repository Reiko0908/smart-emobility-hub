/* file bundle tạo từ src/, chạy npm run build để cập nhật */
(function () {
'use strict';

// src/domain/enums.js
// enum vai trò, trạng thái xe/slot/phiên và quy tắc chuyển trạng thái
const UserRole = Object.freeze({
  STUDENT: 'STUDENT',
  FIELD_STAFF: 'FIELD_STAFF',
  OPERATOR: 'OPERATOR',
  MAINTENANCE: 'MAINTENANCE'
});

// thông số pin sạc mặc định dùng chung giữa service và giao diện ước tính giá
const DefaultEvChargingConfig = Object.freeze({
  batteryCapacityKwh: 3.5,
  combinedCurrentSoc: 30,
  combinedTargetSoc: 80,
  maxChargingRateKw: 3.3
});

// 3 vùng trạng thái song song của xe dùng chung (sử dụng, kỹ thuật, năng lượng)
const VehicleUsageState = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  IN_USE: 'IN_USE',
  IN_TRANSIT: 'IN_TRANSIT'
});
const VehicleTechnicalState = Object.freeze({
  OPERATIONAL: 'OPERATIONAL',
  SUSPENDED: 'SUSPENDED',
  OUT_OF_SERVICE: 'OUT_OF_SERVICE'
});
const VehicleEnergyState = Object.freeze({
  NORMAL: 'NORMAL',
  LOW: 'LOW',
  CHARGING: 'CHARGING'
});

// parking slot states
const ParkingSlotState = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  OCCUPIED: 'OCCUPIED',
  NEEDS_CHECK: 'NEEDS_CHECK',
  OUT_OF_SERVICE: 'OUT_OF_SERVICE'
});
const ParkingReservationState = Object.freeze({
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  ACTIVE: 'ACTIVE',
  OCCUPIED: 'OCCUPIED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED',
  OVERSTAY: 'OVERSTAY',
  NEEDS_CHECK: 'NEEDS_CHECK'
});

// ev charging request states
const ChargingRequestState = Object.freeze({
  REQUESTED: 'REQUESTED',
  WAITING: 'WAITING',
  SCHEDULED: 'SCHEDULED',
  AWAITING_PLUG_IN: 'AWAITING_PLUG_IN',
  CHARGING: 'CHARGING',
  IDLE_WARNING: 'IDLE_WARNING',
  PAUSED: 'PAUSED',
  PREEMPTED: 'PREEMPTED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  FAULTED: 'FAULTED',
  MOVED: 'MOVED'
});
const VehicleRentalState = Object.freeze({
  RESERVED: 'RESERVED',
  IN_USE: 'IN_USE',
  PAUSED: 'PAUSED',
  RETURNED: 'RETURNED',
  COMPLETED: 'COMPLETED',
  CANCELLED: 'CANCELLED',
  OVERDUE: 'OVERDUE',
  EXPIRED: 'EXPIRED'
});

// trạng thái lệnh điều phối xe giữa các trạm
const RedistributionTaskState = Object.freeze({
  CREATED: 'CREATED',
  PENDING: 'PENDING',
  ASSIGNED: 'ASSIGNED',
  PICKING_UP: 'PICKING_UP',
  IN_TRANSIT: 'IN_TRANSIT',
  DROPPING_OFF: 'DROPPING_OFF',
  COMPLETED: 'COMPLETED',
  PARTIALLY_COMPLETED: 'PARTIALLY_COMPLETED',
  FAILED: 'FAILED',
  CANCELLED: 'CANCELLED',
  EXPIRED: 'EXPIRED'
});
const StateTransitionRules = Object.freeze({
  SharedVehicleUsage: {
    [VehicleUsageState.AVAILABLE]: [
      VehicleUsageState.RESERVED,
      VehicleUsageState.IN_USE,
      VehicleUsageState.IN_TRANSIT
    ],
    [VehicleUsageState.RESERVED]: [
      VehicleUsageState.IN_USE,
      VehicleUsageState.AVAILABLE
    ],
    [VehicleUsageState.IN_USE]: [
      VehicleUsageState.AVAILABLE
    ],
    [VehicleUsageState.IN_TRANSIT]: [
      VehicleUsageState.AVAILABLE
    ]
  },
  SharedVehicleTechnical: {
    [VehicleTechnicalState.OPERATIONAL]: [
      VehicleTechnicalState.SUSPENDED,
      VehicleTechnicalState.OUT_OF_SERVICE
    ],
    [VehicleTechnicalState.SUSPENDED]: [
      VehicleTechnicalState.OPERATIONAL,
      VehicleTechnicalState.OUT_OF_SERVICE
    ],
    [VehicleTechnicalState.OUT_OF_SERVICE]: [
      VehicleTechnicalState.OPERATIONAL
    ]
  },
  SharedVehicleEnergy: {
    [VehicleEnergyState.NORMAL]: [
      VehicleEnergyState.LOW,
      VehicleEnergyState.CHARGING
    ],
    [VehicleEnergyState.LOW]: [
      VehicleEnergyState.CHARGING,
      VehicleEnergyState.NORMAL
    ],
    [VehicleEnergyState.CHARGING]: [
      VehicleEnergyState.NORMAL,
      VehicleEnergyState.LOW
    ]
  },
  ParkingSlot: {
    [ParkingSlotState.AVAILABLE]: [
      ParkingSlotState.RESERVED,
      ParkingSlotState.OCCUPIED,
      ParkingSlotState.NEEDS_CHECK,
      ParkingSlotState.OUT_OF_SERVICE
    ],
    [ParkingSlotState.RESERVED]: [
      ParkingSlotState.OCCUPIED,
      ParkingSlotState.AVAILABLE,
      ParkingSlotState.NEEDS_CHECK,
      ParkingSlotState.OUT_OF_SERVICE
    ],
    [ParkingSlotState.OCCUPIED]: [
      ParkingSlotState.AVAILABLE,
      ParkingSlotState.NEEDS_CHECK,
      ParkingSlotState.OUT_OF_SERVICE
    ],
    [ParkingSlotState.NEEDS_CHECK]: [
      ParkingSlotState.AVAILABLE,
      ParkingSlotState.OUT_OF_SERVICE
    ],
    [ParkingSlotState.OUT_OF_SERVICE]: [
      ParkingSlotState.AVAILABLE
    ]
  },
  ParkingReservation: {
    [ParkingReservationState.PENDING]: [
      ParkingReservationState.CONFIRMED,
      ParkingReservationState.CANCELLED,
      ParkingReservationState.EXPIRED
    ],
    [ParkingReservationState.CONFIRMED]: [
      ParkingReservationState.ACTIVE,
      ParkingReservationState.OCCUPIED,
      ParkingReservationState.CANCELLED,
      ParkingReservationState.EXPIRED,
      ParkingReservationState.NEEDS_CHECK
    ],
    [ParkingReservationState.ACTIVE]: [
      ParkingReservationState.OCCUPIED,
      ParkingReservationState.COMPLETED,
      ParkingReservationState.OVERSTAY,
      ParkingReservationState.NEEDS_CHECK
    ],
    [ParkingReservationState.OCCUPIED]: [
      ParkingReservationState.COMPLETED,
      ParkingReservationState.OVERSTAY,
      ParkingReservationState.NEEDS_CHECK
    ],
    [ParkingReservationState.NEEDS_CHECK]: [
      ParkingReservationState.CONFIRMED,
      ParkingReservationState.ACTIVE,
      ParkingReservationState.COMPLETED,
      ParkingReservationState.CANCELLED
    ],
    [ParkingReservationState.OVERSTAY]: [ParkingReservationState.COMPLETED],
    [ParkingReservationState.COMPLETED]: [],
    [ParkingReservationState.CANCELLED]: [],
    [ParkingReservationState.EXPIRED]: []
  },
  ChargingRequest: {
    [ChargingRequestState.REQUESTED]: [
      ChargingRequestState.WAITING,
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.AWAITING_PLUG_IN,
      ChargingRequestState.CHARGING,
      ChargingRequestState.PREEMPTED,
      ChargingRequestState.PAUSED,
      ChargingRequestState.MOVED,
      ChargingRequestState.CANCELLED
    ],
    [ChargingRequestState.WAITING]: [
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.AWAITING_PLUG_IN,
      ChargingRequestState.CHARGING,
      ChargingRequestState.PREEMPTED,
      ChargingRequestState.PAUSED,
      ChargingRequestState.MOVED,
      ChargingRequestState.CANCELLED
    ],
    [ChargingRequestState.SCHEDULED]: [
      ChargingRequestState.WAITING,
      ChargingRequestState.AWAITING_PLUG_IN,
      ChargingRequestState.CHARGING,
      ChargingRequestState.IDLE_WARNING,
      ChargingRequestState.PREEMPTED,
      ChargingRequestState.PAUSED,
      ChargingRequestState.FAULTED,
      ChargingRequestState.MOVED,
      ChargingRequestState.CANCELLED
    ],
    [ChargingRequestState.AWAITING_PLUG_IN]: [
      ChargingRequestState.CHARGING,
      ChargingRequestState.IDLE_WARNING,
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.WAITING,
      ChargingRequestState.CANCELLED
    ],
    [ChargingRequestState.IDLE_WARNING]: [
      ChargingRequestState.CHARGING,
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.WAITING,
      ChargingRequestState.CANCELLED
    ],
    [ChargingRequestState.CHARGING]: [
      ChargingRequestState.COMPLETED,
      ChargingRequestState.PREEMPTED,
      ChargingRequestState.PAUSED,
      ChargingRequestState.FAULTED,
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.WAITING,
      ChargingRequestState.MOVED
    ],
    [ChargingRequestState.PREEMPTED]: [
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.WAITING,
      ChargingRequestState.CHARGING,
      ChargingRequestState.PAUSED,
      ChargingRequestState.MOVED,
      ChargingRequestState.CANCELLED,
      ChargingRequestState.COMPLETED
    ],
    [ChargingRequestState.PAUSED]: [
      ChargingRequestState.CHARGING,
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.WAITING,
      ChargingRequestState.PREEMPTED,
      ChargingRequestState.MOVED,
      ChargingRequestState.CANCELLED,
      ChargingRequestState.COMPLETED
    ],
    [ChargingRequestState.FAULTED]: [
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.WAITING,
      ChargingRequestState.CHARGING,
      ChargingRequestState.MOVED,
      ChargingRequestState.CANCELLED
    ],
    [ChargingRequestState.MOVED]: [
      ChargingRequestState.SCHEDULED,
      ChargingRequestState.WAITING,
      ChargingRequestState.CANCELLED
    ],
    [ChargingRequestState.COMPLETED]: [],
    [ChargingRequestState.CANCELLED]: []
  },
  VehicleRental: {
    [VehicleRentalState.RESERVED]: [
      VehicleRentalState.IN_USE,
      VehicleRentalState.CANCELLED,
      VehicleRentalState.EXPIRED
    ],
    [VehicleRentalState.IN_USE]: [
      VehicleRentalState.PAUSED,
      VehicleRentalState.RETURNED,
      VehicleRentalState.OVERDUE
    ],
    [VehicleRentalState.PAUSED]: [
      VehicleRentalState.IN_USE,
      VehicleRentalState.RETURNED
    ],
    [VehicleRentalState.OVERDUE]: [VehicleRentalState.RETURNED],
    [VehicleRentalState.RETURNED]: [VehicleRentalState.COMPLETED],
    [VehicleRentalState.COMPLETED]: [],
    [VehicleRentalState.CANCELLED]: [],
    [VehicleRentalState.EXPIRED]: []
  },
  RedistributionTask: {
    [RedistributionTaskState.CREATED]: [
      RedistributionTaskState.PENDING,
      RedistributionTaskState.ASSIGNED,
      RedistributionTaskState.CANCELLED,
      RedistributionTaskState.EXPIRED
    ],
    [RedistributionTaskState.PENDING]: [
      RedistributionTaskState.ASSIGNED,
      RedistributionTaskState.CANCELLED,
      RedistributionTaskState.EXPIRED
    ],
    [RedistributionTaskState.ASSIGNED]: [
      RedistributionTaskState.PICKING_UP,
      RedistributionTaskState.IN_TRANSIT,
      RedistributionTaskState.PENDING,
      RedistributionTaskState.FAILED,
      RedistributionTaskState.CANCELLED,
      RedistributionTaskState.EXPIRED
    ],
    [RedistributionTaskState.PICKING_UP]: [
      RedistributionTaskState.IN_TRANSIT,
      RedistributionTaskState.FAILED,
      RedistributionTaskState.CANCELLED
    ],
    [RedistributionTaskState.IN_TRANSIT]: [
      RedistributionTaskState.DROPPING_OFF,
      RedistributionTaskState.COMPLETED,
      RedistributionTaskState.PARTIALLY_COMPLETED,
      RedistributionTaskState.FAILED,
      RedistributionTaskState.CANCELLED
    ],
    [RedistributionTaskState.DROPPING_OFF]: [
      RedistributionTaskState.COMPLETED,
      RedistributionTaskState.PARTIALLY_COMPLETED,
      RedistributionTaskState.FAILED
    ],
    [RedistributionTaskState.COMPLETED]: [],
    [RedistributionTaskState.PARTIALLY_COMPLETED]: [],
    [RedistributionTaskState.FAILED]: [
      RedistributionTaskState.PENDING,
      RedistributionTaskState.ASSIGNED,
      RedistributionTaskState.CANCELLED
    ],
    [RedistributionTaskState.CANCELLED]: [],
    [RedistributionTaskState.EXPIRED]: [
      RedistributionTaskState.PENDING,
      RedistributionTaskState.ASSIGNED,
      RedistributionTaskState.CANCELLED
    ]
  }
});
function assertValidTransition(entityType, currentState, nextState) {
  const rules = StateTransitionRules[entityType];
  if (!rules) {
    throw new Error(`Unknown state-chart entity type: ${entityType}`);
  }
  const allowed = rules[currentState] || [];
  if (!allowed.includes(nextState)) {
    throw new Error(
      `Invalid State Transition for ${entityType}: cannot transition from [${currentState}] to [${nextState}]. Allowed: [${allowed.join(', ')}]`
    );
  }
  return true;
}


// src/domain/entities.js
// các model chính: user, hub, đặt chỗ, sạc, xe dùng chung và điều phối
class User {
  constructor({
    id,
    name,
    email,
    studentId,
    role,
    homeCampus = 'Cơ sở 1 (Quận 10)',
    walletBalance = 0,
    phone = '',
    badge = '',
    failedLoginAttempts = 0,
    lockedUntil = null
  }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.studentId = studentId;
    this.role = role;
    this.homeCampus = homeCampus;
    this.walletBalance = Number(walletBalance);
    this.phone = phone;
    this.badge = badge;
    this.failedLoginAttempts = Number(failedLoginAttempts);
    this.lockedUntil = lockedUntil;
  }

  isLocked(now = new Date()) {
    if (!this.lockedUntil) return false;
    return new Date(now).getTime() < new Date(this.lockedUntil).getTime();
  }

  canAfford(amount) {
    return this.walletBalance >= Number(amount);
  }

  debit(amount) {
    const val = Number(amount);
    if (val < 0) throw new Error('Debit amount must be non-negative.');
    if (!this.canAfford(val)) {
      throw new Error(`Insufficient wallet balance. Required: ${val.toLocaleString()} VND, Available: ${this.walletBalance.toLocaleString()} VND.`);
    }
    this.walletBalance -= val;
    return this.walletBalance;
  }

  credit(amount) {
    const val = Number(amount);
    if (val <= 0) throw new Error('Top-up amount must be greater than zero.');
    this.walletBalance += val;
    return this.walletBalance;
  }
}
class Hub {
  constructor({
    id,
    code,
    name,
    campus,
    location,
    totalParkingSlots,
    occupiedParkingSlots,
    totalChargers,
    activeChargers,
    maxGridPowerKw,
    currentGridLoadKw,
    availableEBikes,
    availableEScooters,
    vehicleCapacity,
    temperatureC = 31.5,
    status = 'ONLINE',
    expectedDemand30Min = 2,
    routeOpen = true,
    travelTimesMinutes = {},
    lastTelemetryAt = new Date().toISOString()
  }) {
    this.id = id;
    this.code = code;
    this.name = name;
    this.campus = campus;
    this.location = location;
    this.totalParkingSlots = Number(totalParkingSlots);
    this.occupiedParkingSlots = Number(occupiedParkingSlots);
    this.totalChargers = Number(totalChargers);
    this.activeChargers = Number(activeChargers);
    this.maxGridPowerKw = Number(maxGridPowerKw);
    this.currentGridLoadKw = Number(currentGridLoadKw);
    this.availableEBikes = Number(availableEBikes);
    this.availableEScooters = Number(availableEScooters);
    this.vehicleCapacity = Number(vehicleCapacity);
    this.temperatureC = Number(temperatureC);
    this.status = status;
    this.expectedDemand30Min = Number(expectedDemand30Min);
    this.routeOpen = Boolean(routeOpen);
    this.travelTimesMinutes = { ...travelTimesMinutes };
    this.lastTelemetryAt = lastTelemetryAt;
    this.slotStates = {};
    this.chargerStates = {};
    for (let i = 1; i <= this.totalChargers; i++) {
      const chgId = `CHG-${this.code}-${String(i).padStart(2, '0')}`;
      this.chargerStates[chgId] = 'AVAILABLE';
    }
  }

  get availableParkingSlots() {
    return Math.max(0, this.totalParkingSlots - this.occupiedParkingSlots);
  }

  // giữ lại 15% slot làm buffer cho xe trả về và điều phối tới
  get returnBufferSlots() {
    return Math.ceil(this.totalParkingSlots * 0.15);
  }

  get reservableParkingSlotsAfterBuffer() {
    return Math.max(0, this.totalParkingSlots - this.returnBufferSlots - this.occupiedParkingSlots);
  }

  // lượng xe tối thiểu phải giữ lại ở trạm nguồn
  get minSourceStock() {
    return Math.max(this.expectedDemand30Min, Math.ceil(this.vehicleCapacity * 0.2));
  }

  get totalSharedVehicles() {
    return this.availableEBikes + this.availableEScooters;
  }

  get availableVehicleDockBays() {
    return Math.max(0, this.vehicleCapacity - this.totalSharedVehicles);
  }

  get occupancyRatio() {
    return this.totalParkingSlots > 0
      ? Math.round((this.occupiedParkingSlots / this.totalParkingSlots) * 100)
      : 0;
  }

  get fleetFillRatio() {
    return this.vehicleCapacity > 0
      ? Math.round((this.totalSharedVehicles / this.vehicleCapacity) * 100)
      : 0;
  }

  // mark hub telemetry stale after 2 mins
  isTelemetryStale(now = new Date()) {
    if (!this.lastTelemetryAt) return true;
    return new Date(now).getTime() - new Date(this.lastTelemetryAt).getTime() > 2 * 60 * 1000;
  }
}
class ParkingReservation {
  constructor({
    id,
    userId,
    userName,
    hubId,
    hubName,
    slotCode,
    vehiclePlate,
    startTime,
    endTime,
    estimatedFee,
    state = ParkingReservationState.CONFIRMED,
    qrToken = null,
    checkedInAt = null,
    checkedOutAt = null,
    createdAt = new Date().toISOString(),
    holdExpiresAt = null,
    includeCharging = false,
    chargingRequestId = null,
    sensorConfirmedAt = null,
    slotState = null,
    lateCancellation = false
  }) {
    this.id = id;
    this.userId = userId;
    this.userName = userName;
    this.hubId = hubId;
    this.hubName = hubName;
    this.slotCode = slotCode;
    this.vehiclePlate = vehiclePlate;
    this.startTime = startTime;
    this.endTime = endTime;
    this.estimatedFee = Number(estimatedFee);
    this.state = state;
    this.qrToken = qrToken || `QR-PK-${id}`;
    this.checkedInAt = checkedInAt;
    this.checkedOutAt = checkedOutAt;
    this.createdAt = createdAt;
    const baseWindowMs = new Date(startTime || createdAt).getTime();
    this.holdExpiresAt =
      holdExpiresAt ||
      new Date((Number.isFinite(baseWindowMs) ? baseWindowMs : Date.now()) + 15 * 60 * 1000).toISOString();
    this.includeCharging = Boolean(includeCharging);
    this.chargingRequestId = chargingRequestId;
    this.sensorConfirmedAt = sensorConfirmedAt;
    this.slotState =
      slotState ||
      (state === ParkingReservationState.ACTIVE || state === ParkingReservationState.OCCUPIED
        ? ParkingSlotState.OCCUPIED
        : state === ParkingReservationState.CONFIRMED
        ? ParkingSlotState.RESERVED
        : state === ParkingReservationState.NEEDS_CHECK
        ? ParkingSlotState.NEEDS_CHECK
        : ParkingSlotState.AVAILABLE);
    this.lateCancellation = Boolean(lateCancellation);
  }

  transitionTo(nextState) {
    assertValidTransition('ParkingReservation', this.state, nextState);
    this.state = nextState;
    if (nextState === ParkingReservationState.ACTIVE || nextState === ParkingReservationState.OCCUPIED) {
      if (!this.checkedInAt) this.checkedInAt = new Date().toISOString();
      this.slotState = ParkingSlotState.OCCUPIED;
    } else if (nextState === ParkingReservationState.CONFIRMED) {
      this.slotState = ParkingSlotState.RESERVED;
    } else if (nextState === ParkingReservationState.NEEDS_CHECK) {
      this.slotState = ParkingSlotState.NEEDS_CHECK;
    } else if (
      nextState === ParkingReservationState.COMPLETED ||
      nextState === ParkingReservationState.CANCELLED ||
      nextState === ParkingReservationState.EXPIRED
    ) {
      if (nextState === ParkingReservationState.COMPLETED) {
        this.checkedOutAt = new Date().toISOString();
      }
      this.slotState = ParkingSlotState.AVAILABLE;
    }
    return this.state;
  }
}
class ChargingRequest {
  constructor({
    id,
    userId,
    userName,
    hubId,
    hubName,
    chargerId,
    vehicleType,
    currentSoc,
    targetSoc,
    batteryCapacityKwh = 3.5,
    departureTime,
    maxChargingRateKw = 3.3,
    state = ChargingRequestState.REQUESTED,
    priorityScore = 0,
    laxityHours = 0,
    allocatedPowerKw = 0,
    estimatedCost = 0,
    scheduledSlot = '',
    createdAt = new Date().toISOString(),
    energyDeliveredKwh = 0,
    cableConnected = false,
    throttledByGrid = false,
    cutoffAt80Applied = false,
    priorityReason = null
  }) {
    this.id = id;
    this.userId = userId;
    this.userName = userName;
    this.hubId = hubId;
    this.hubName = hubName;
    this.chargerId = chargerId;
    this.vehicleType = vehicleType;
    this.currentSoc = Number(currentSoc);
    this.targetSoc = Number(targetSoc);
    this.batteryCapacityKwh = Number(batteryCapacityKwh);
    this.departureTime = departureTime;
    this.maxChargingRateKw = Number(maxChargingRateKw);
    this.state = state;
    this.priorityScore = Number(priorityScore);
    this.laxityHours = Number(laxityHours);
    this.allocatedPowerKw = Number(allocatedPowerKw);
    this.estimatedCost = Number(estimatedCost);
    this.scheduledSlot = scheduledSlot;
    this.createdAt = createdAt;
    this.energyDeliveredKwh = Number(energyDeliveredKwh);
    this.cableConnected = Boolean(cableConnected);
    this.throttledByGrid = Boolean(throttledByGrid);
    this.cutoffAt80Applied = Boolean(cutoffAt80Applied);
    this._customPriorityReason = priorityReason;
  }

  get energyNeededKwh() {
    const effectiveTgt = this.cutoffAt80Applied ? Math.min(80, this.targetSoc) : this.targetSoc;
    const delta = Math.max(0, effectiveTgt - this.currentSoc);
    return Number(((delta / 100) * this.batteryCapacityKwh).toFixed(2));
  }

  // gom mức pin theo từng khoảng 5% để sắp xếp ưu tiên sạc
  get socBand() {
    return Math.floor(Math.max(0, Math.min(100, this.currentSoc)) / 5);
  }

  // lý do ưu tiên sẽ cập nhật lại sau mỗi lần chạy lịch sạc
  get priorityReason() {
    if (this._customPriorityReason) {
      return this._customPriorityReason;
    }
    const bandStart = this.socBand * 5;
    const bandEnd = bandStart + 4;
    if (this.currentSoc < 30 && this.laxityHours <= 0.5) {
      return `Critical SoC Band ${bandStart}-${bandEnd}% (<30%) + Departure <= 30m`;
    }
    if (this.currentSoc < 30) {
      return `Lowest Battery SoC Band ${bandStart}-${bandEnd}% (<30%)`;
    }
    if (this.laxityHours <= 0.5) {
      return `SoC Band ${bandStart}-${bandEnd}% + Departure Window <= 30m`;
    }
    return `SoC Band ${bandStart}-${bandEnd}% + Longest Wait Queue`;
  }

  set priorityReason(reasonText) {
    this._customPriorityReason = reasonText ? String(reasonText) : null;
  }

  transitionTo(nextState) {
    if (this.state === nextState) return this.state;
    assertValidTransition('ChargingRequest', this.state, nextState);
    this.state = nextState;
    return this.state;
  }
}
class SharedVehicle {
  constructor({
    id,
    code,
    type,
    model,
    hubId,
    soc,
    rangeKm,
    status = 'AVAILABLE',
    usageState = null,
    technicalState = null,
    energyState = null,
    ratePer30Min = 12000,
    lastBatteryTelemetryAt = new Date().toISOString(),
    reservedUntil = null,
    nextReservationWithin60Min = false
  }) {
    this.id = id;
    this.code = code;
    this.type = type; // 'e-bike' hoặc 'e-scooter'
    this.model = model;
    this.hubId = hubId;
    this._soc = Number(soc);
    this.rangeKm = Number(rangeKm);
    this.ratePer30Min = Number(ratePer30Min);
    this.lastBatteryTelemetryAt = lastBatteryTelemetryAt;
    this.reservedUntil = reservedUntil;
    this.nextReservationWithin60Min = Boolean(nextReservationWithin60Min);

    // khởi tạo 3 nhóm trạng thái độc lập của xe
    this._usageState = usageState || VehicleUsageState.AVAILABLE;
    this._technicalState = technicalState || VehicleTechnicalState.OPERATIONAL;
    this._energyState =
      energyState || (this._soc < 30 ? VehicleEnergyState.LOW : VehicleEnergyState.NORMAL);

    // map chuỗi status cũ nếu không truyền từng vùng trạng thái riêng
    if (!usageState && !technicalState && !energyState && status) {
      this._applyStatusString(status);
    }
  }

  _applyStatusString(rawStatus) {
    const s = String(rawStatus || 'AVAILABLE').toUpperCase();
    if (s === 'AVAILABLE') {
      this._usageState = VehicleUsageState.AVAILABLE;
      this._technicalState = VehicleTechnicalState.OPERATIONAL;
      this._energyState = this._soc < 30 ? VehicleEnergyState.LOW : VehicleEnergyState.NORMAL;
    } else if (s === 'RESERVED') {
      this._usageState = VehicleUsageState.RESERVED;
    } else if (s === 'IN_USE') {
      this._usageState = VehicleUsageState.IN_USE;
    } else if (s === 'IN_TRANSIT') {
      this._usageState = VehicleUsageState.IN_TRANSIT;
    } else if (s === 'SUSPENDED') {
      this._technicalState = VehicleTechnicalState.SUSPENDED;
    } else if (s === 'OUT_OF_SERVICE' || s === 'MAINTENANCE') {
      this._technicalState = VehicleTechnicalState.OUT_OF_SERVICE;
    } else if (s === 'CHARGING') {
      this._energyState = VehicleEnergyState.CHARGING;
    } else if (s === 'LOW_BATTERY' || s === 'LOW') {
      this._energyState = VehicleEnergyState.LOW;
    }
  }

  get soc() {
    return this._soc;
  }

  set soc(val) {
    this._soc = Number(val);
    this.lastBatteryTelemetryAt = new Date().toISOString();
    if (this._energyState !== VehicleEnergyState.CHARGING) {
      this._energyState = this._soc < 30 ? VehicleEnergyState.LOW : VehicleEnergyState.NORMAL;
    }
  }

  get usageState() {
    return this._usageState;
  }

  set usageState(next) {
    if (this._usageState !== next) {
      assertValidTransition('SharedVehicleUsage', this._usageState, next);
      this._usageState = next;
    }
  }

  get technicalState() {
    return this._technicalState;
  }

  set technicalState(next) {
    if (this._technicalState !== next) {
      assertValidTransition('SharedVehicleTechnical', this._technicalState, next);
      this._technicalState = next;
    }
  }

  get energyState() {
    return this._energyState;
  }

  set energyState(next) {
    if (this._energyState !== next) {
      assertValidTransition('SharedVehicleEnergy', this._energyState, next);
      this._energyState = next;
    }
  }

  setUsageState(nextState) {
    this.usageState = nextState;
    return this._usageState;
  }

  setTechnicalState(nextState) {
    this.technicalState = nextState;
    return this._technicalState;
  }

  setEnergyState(nextState) {
    this.energyState = nextState;
    return this._energyState;
  }

  // getter/setter status gọn dùng chung cho ui badge và chỗ gọi cũ
  get status() {
    if (this._technicalState === VehicleTechnicalState.OUT_OF_SERVICE) return 'OUT_OF_SERVICE';
    if (this._technicalState === VehicleTechnicalState.SUSPENDED) return 'SUSPENDED';
    if (this._usageState !== VehicleUsageState.AVAILABLE) return this._usageState;
    if (this._energyState === VehicleEnergyState.CHARGING) return 'CHARGING';
    if (this._energyState === VehicleEnergyState.LOW || this._soc < 30) return 'LOW_BATTERY';
    return 'AVAILABLE';
  }

  set status(newStatus) {
    this._applyStatusString(newStatus);
  }

  // chỉ cho đặt khi xe rảnh, hoạt động bình thường và pin >= 30%
  isReservable(minSoc = 30) {
    return (
      this._usageState === VehicleUsageState.AVAILABLE &&
      this._technicalState === VehicleTechnicalState.OPERATIONAL &&
      this._energyState === VehicleEnergyState.NORMAL &&
      this._soc >= Number(minSoc)
    );
  }

  get reservable() {
    return this.isReservable(30);
  }

  // battery reading stale after 15 mins
  isBatteryStale(now = new Date()) {
    if (!this.lastBatteryTelemetryAt) return true;
    return new Date(now).getTime() - new Date(this.lastBatteryTelemetryAt).getTime() > 15 * 60 * 1000;
  }
}
class VehicleRental {
  constructor({
    id,
    userId,
    userName,
    vehicleId,
    vehicleCode,
    vehicleType,
    originHubId,
    originHubName,
    destinationHubId = null,
    destinationHubName = null,
    plannedDurationMins = 30,
    distanceKm = 2.5,
    estimatedCost = 12000,
    actualCost = 0,
    state = VehicleRentalState.RESERVED,
    unlockPin = '8429',
    startedAt = null,
    endedAt = null,
    createdAt = new Date().toISOString(),
    holdExpiresAt = null,
    lateCancellation = false
  }) {
    this.id = id;
    this.userId = userId;
    this.userName = userName;
    this.vehicleId = vehicleId;
    this.vehicleCode = vehicleCode;
    this.vehicleType = vehicleType;
    this.originHubId = originHubId;
    this.originHubName = originHubName;
    this.destinationHubId = destinationHubId;
    this.destinationHubName = destinationHubName;
    this.plannedDurationMins = Number(plannedDurationMins);
    this.distanceKm = Number(distanceKm);
    this.estimatedCost = Number(estimatedCost);
    this.actualCost = Number(actualCost);
    this.state = state;
    this.unlockPin = unlockPin;
    this.startedAt = startedAt;
    this.endedAt = endedAt;
    this.createdAt = createdAt;
    const createdMs = new Date(createdAt).getTime();
    this.holdExpiresAt =
      holdExpiresAt ||
      new Date((Number.isFinite(createdMs) ? createdMs : Date.now()) + 15 * 60 * 1000).toISOString();
    this.lateCancellation = Boolean(lateCancellation);
  }

  transitionTo(nextState) {
    assertValidTransition('VehicleRental', this.state, nextState);
    this.state = nextState;
    if (nextState === VehicleRentalState.IN_USE && !this.startedAt) {
      this.startedAt = new Date().toISOString();
    }
    if (nextState === VehicleRentalState.RETURNED || nextState === VehicleRentalState.COMPLETED) {
      this.endedAt = new Date().toISOString();
    }
    return this.state;
  }
}
class RedistributionTask {
  constructor({
    id,
    sourceHubId,
    sourceHubName,
    targetHubId,
    targetHubName,
    vehicleType,
    quantity,
    priority = 'HIGH',
    assignedStaffId = null,
    assignedStaffName = 'Unassigned',
    state = RedistributionTaskState.CREATED,
    reason = 'Fleet imbalance detected',
    createdAt = new Date().toISOString(),
    completedAt = null,
    acceptDeadline = null,
    acceptedAt = null,
    routeOpen = true,
    travelTimeMinutes = 12,
    heldVehicleIds = [],
    heldSlotCodes = [],
    deliveredQuantity = 0,
    failedQuantity = 0,
    failureReason = ''
  }) {
    this.id = id;
    this.sourceHubId = sourceHubId;
    this.sourceHubName = sourceHubName;
    this.targetHubId = targetHubId;
    this.targetHubName = targetHubName;
    this.vehicleType = vehicleType;
    this.quantity = Number(quantity);
    this.priority = priority;
    this.assignedStaffId = assignedStaffId;
    this.assignedStaffName = assignedStaffName;
    this.state = state;
    this.reason = reason;
    this.createdAt = createdAt;
    this.completedAt = completedAt;
    const createdMs = new Date(createdAt).getTime();
    this.acceptDeadline =
      acceptDeadline ||
      new Date((Number.isFinite(createdMs) ? createdMs : Date.now()) + 30 * 60 * 1000).toISOString();
    this.acceptedAt = acceptedAt;
    this.routeOpen = Boolean(routeOpen);
    this.travelTimeMinutes = Number(travelTimeMinutes);
    this.heldVehicleIds = Array.isArray(heldVehicleIds) ? [...heldVehicleIds] : [];
    this.heldSlotCodes = Array.isArray(heldSlotCodes) ? [...heldSlotCodes] : [];
    this.deliveredQuantity = Number(deliveredQuantity);
    this.failedQuantity = Number(failedQuantity);
    this.failureReason = failureReason;
  }

  transitionTo(nextState) {
    assertValidTransition('RedistributionTask', this.state, nextState);
    this.state = nextState;
    if (
      nextState === RedistributionTaskState.COMPLETED ||
      nextState === RedistributionTaskState.PARTIALLY_COMPLETED
    ) {
      this.completedAt = new Date().toISOString();
    }
    return this.state;
  }
}


// src/repositories/inmemoryrepository.js
// dữ liệu mẫu lưu trong bộ nhớ cho cơ sở 1 và cơ sở 2 hcmut
class InMemoryRepository {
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


// src/services/hubservices.js
// các service chính của hệ thống: lock, mô phỏng cảm biến, auth, gửi xe, sạc, thuê xe, điều phối và giám sát


// khóa tài nguyên trong bộ nhớ để tránh đặt trùng cùng lúc
class LockManager {
  constructor() {
    this.activeLocks = new Set();
    this.lockLog = [];
  }

  isLocked(resourceKey) {
    return this.activeLocks.has(resourceKey);
  }

  acquireLock(resourceKey) {
    const key = String(resourceKey);
    if (this.activeLocks.has(key)) {
      throw new Error(`Resource lock conflict: Resource [${key}] is currently locked by another operation.`);
    }
    this.activeLocks.add(key);
    this.lockLog.unshift({ key, action: 'ACQUIRE', timestamp: new Date().toISOString() });
    return true;
  }

  releaseLock(resourceKey) {
    const key = String(resourceKey);
    this.activeLocks.delete(key);
    this.lockLog.unshift({ key, action: 'RELEASE', timestamp: new Date().toISOString() });
  }

  withLocks(resourceKeys, operationFn) {
    const uniqueKeys = Array.from(new Set((resourceKeys || []).filter(Boolean).map(String))).sort();
    const acquired = [];
    try {
      for (const key of uniqueKeys) {
        this.acquireLock(key);
        acquired.push(key);
      }
      return operationFn();
    } finally {
      for (const key of acquired.reverse()) {
        this.releaseLock(key);
      }
    }
  }
}

// lớp giả lập cảm biến bãi xe và pin xe
class SimulatedIoTSensorAdapter {
  constructor(repo, chargingService = null) {
    this.repo = repo;
    this.chargingService = chargingService;
  }

  // chỉ chuyển sang occupied khi cảm biến xác nhận xe đã vào chỗ
  confirmSlotArrival(reservationId, timestamp = new Date().toISOString()) {
    const res = this.repo.parkingReservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');
    const hub = this.repo.hubs.find((h) => h.id === res.hubId);

    const prevState = res.state;
    if (res.state === ParkingReservationState.CONFIRMED) {
      res.transitionTo(ParkingReservationState.ACTIVE);
    }
    res.sensorConfirmedAt = timestamp;
    res.slotState = ParkingSlotState.OCCUPIED;
    if (hub) {
      hub.slotStates[res.slotCode] = ParkingSlotState.OCCUPIED;
      hub.lastTelemetryAt = timestamp;
    }

    // nếu có đặt kèm sạc thì chuyển sang sẵn sàng khi xe đã vào chỗ
    if (res.chargingRequestId) {
      const chg = this.repo.chargingRequests.find((c) => c.id === res.chargingRequestId);
      if (chg && (chg.state === ChargingRequestState.REQUESTED || chg.state === ChargingRequestState.WAITING)) {
        chg.transitionTo(ChargingRequestState.SCHEDULED);
      }
    }

    this.repo.logTrace({
      useCase: 'Confirm Slot Sensor Arrival',
      ruleRef: 'Sensor Occupancy & Charging Activation',
      actor: `SIMULATED_IOT_SENSOR (${res.slotCode})`,
      sequence: 'SimulatedIoTSensorAdapter.confirmSlotArrival() -> Slot[RESERVED -> OCCUPIED] -> ParkingReservation[ACTIVE]',
      entity: `ParkingReservation (${res.id})`,
      fromState: prevState,
      toState: res.state
    });

    return res;
  }

  // chỉ giải phóng chỗ khi cảm biến báo xe đã rời đi
  confirmSlotDeparture(reservationId, timestamp = new Date().toISOString()) {
    const res = this.repo.parkingReservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');
    const hub = this.repo.hubs.find((h) => h.id === res.hubId);
    const prevState = res.state;

    if (res.state === ParkingReservationState.CONFIRMED) {
      res.transitionTo(ParkingReservationState.ACTIVE);
    }
    res.transitionTo(ParkingReservationState.COMPLETED);
    res.slotState = ParkingSlotState.AVAILABLE;

    if (hub) {
      hub.slotStates[res.slotCode] = ParkingSlotState.AVAILABLE;
      if (hub.occupiedParkingSlots > 0) {
        hub.occupiedParkingSlots -= 1;
      }
      hub.lastTelemetryAt = timestamp;
    }

    this.repo.logTrace({
      useCase: 'Confirm Slot Sensor Departure',
      ruleRef: 'Sensor Departure Release',
      actor: `SIMULATED_IOT_SENSOR (${res.slotCode})`,
      sequence: 'SimulatedIoTSensorAdapter.confirmSlotDeparture() -> Slot[OCCUPIED -> AVAILABLE] -> Hub.releaseSlot()',
      entity: `ParkingReservation (${res.id})`,
      fromState: prevState,
      toState: res.state
    });

    return res;
  }

  // lệch cảm biến quá 2 phút thì đánh dấu cần kiểm tra, báo operator và đổi chỗ cho sv
  reportSensorMismatch({
    hubId,
    slotCode,
    disagreementMinutes = 3,
    reason = 'Sensor and reservation state disagree for > 2 minutes'
  }) {
    const hub = this.repo.hubs.find((h) => h.id === hubId);
    if (!hub) throw new Error('Hub not found.');
    if (Number(disagreementMinutes) <= 2) {
      throw new Error('Sensor mismatch threshold requires disagreement > 2 minutes.');
    }

    const prevSlotState = hub.slotStates[slotCode] || ParkingSlotState.RESERVED;
    hub.slotStates[slotCode] = ParkingSlotState.NEEDS_CHECK;
    hub.lastTelemetryAt = new Date().toISOString();

    const alert = {
      id: `ALT-${6000 + this.repo.alerts.length + 1}`,
      hubId: hub.id,
      hubName: hub.name,
      severity: 'WARNING',
      category: 'SENSOR_MISMATCH',
      message: `Sensor mismatch on slot ${slotCode} (${disagreementMinutes}m > 2m): ${reason}. Slot marked NEEDS_CHECK.`,
      acknowledged: false,
      timestamp: new Date().toISOString()
    };
    this.repo.alerts.unshift(alert);

    const affectedReservation = this.repo.parkingReservations.find(
      (r) =>
        r.hubId === hub.id &&
        r.slotCode === slotCode &&
        [ParkingReservationState.CONFIRMED, ParkingReservationState.ACTIVE].includes(r.state)
    );

    let reassignedSlotCode = null;
    if (affectedReservation) {
      if (hub.reservableParkingSlotsAfterBuffer > 0) {
        const nextNum = String(hub.occupiedParkingSlots + 1).padStart(2, '0');
        reassignedSlotCode = `${hub.code}-P${nextNum}-R`;
        affectedReservation.slotCode = reassignedSlotCode;
        affectedReservation.slotState =
          affectedReservation.state === ParkingReservationState.ACTIVE
            ? ParkingSlotState.OCCUPIED
            : ParkingSlotState.RESERVED;
        hub.slotStates[reassignedSlotCode] = affectedReservation.slotState;
      } else {
        affectedReservation.transitionTo(ParkingReservationState.NEEDS_CHECK);
      }
    }

    this.repo.logTrace({
      useCase: 'Handle Sensor Mismatch',
      ruleRef: 'Sensor Disagreement Recovery',
      actor: `SIMULATED_IOT_SENSOR (${slotCode})`,
      sequence: `SimulatedIoTSensorAdapter.reportSensorMismatch() -> Slot[${prevSlotState} -> NEEDS_CHECK] -> Alert(${alert.id})${
        reassignedSlotCode ? ` -> ReassignSlot(${reassignedSlotCode})` : ''
      }`,
      entity: `ParkingSlot (${slotCode})`,
      fromState: prevSlotState,
      toState: ParkingSlotState.NEEDS_CHECK
    });

    return {
      hubId: hub.id,
      faultedSlotCode: slotCode,
      slotState: ParkingSlotState.NEEDS_CHECK,
      alert,
      affectedReservation,
      reassignedSlotCode
    };
  }

  // nhận dữ liệu pin xe, nếu dưới 30% thì tự động tạo yêu cầu sạc
  ingestVehicleBatteryTelemetry({ vehicleId, soc, timestamp = new Date().toISOString() }) {
    const vehicle = this.repo.vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) throw new Error('Vehicle not found.');
    const prevEnergyState = vehicle.energyState;
    vehicle.soc = Number(soc);
    vehicle.lastBatteryTelemetryAt = timestamp;

    let autoChargingRequest = null;
    if (vehicle.soc < 30) {
      const existingReq = this.repo.chargingRequests.find(
        (r) =>
          r.vehicleType.includes(vehicle.code) &&
          [
            ChargingRequestState.REQUESTED,
            ChargingRequestState.WAITING,
            ChargingRequestState.SCHEDULED,
            ChargingRequestState.CHARGING
          ].includes(r.state)
      );
      const hub = this.repo.hubs.find((h) => h.id === vehicle.hubId) || this.repo.hubs[0];
      if (!existingReq && hub) {
        autoChargingRequest = new ChargingRequest({
          id: `CHG-${2000 + this.repo.chargingRequests.length + 1}`,
          userId: 'USR-OP-01',
          userName: `Fleet Auto-Charge (${vehicle.code})`,
          hubId: hub.id,
          hubName: hub.name,
          chargerId: `CHG-${hub.code}-${String((this.repo.chargingRequests.length % hub.totalChargers) + 1).padStart(2, '0')}`,
          vehicleType: `${vehicle.model} (${vehicle.code})`,
          currentSoc: vehicle.soc,
          targetSoc: 80,
          batteryCapacityKwh: 1.5,
          departureTime: new Date(new Date(timestamp).getTime() + 2 * 60 * 60 * 1000).toISOString(),
          maxChargingRateKw: 2.2,
          state: ChargingRequestState.REQUESTED,
          priorityScore: 92,
          laxityHours: 0.5,
          estimatedCost: 0,
          scheduledSlot: 'Auto-Triggered Fleet Low-Battery Queue'
        });
        this.repo.chargingRequests.unshift(autoChargingRequest);
        if (this.chargingService) {
          this.chargingService.generateSchedule(hub.id, { trigger: 'AUTO_EVENT' });
        }
      }
    }

    this.repo.logTrace({
      useCase: 'Ingest Vehicle Battery Telemetry',
      ruleRef: '30% Battery Threshold Auto-Charge',
      actor: `SIMULATED_BMS_SENSOR (${vehicle.code})`,
      sequence: `SimulatedIoTSensorAdapter.ingestVehicleBatteryTelemetry(${vehicle.soc}%) -> Energy[${prevEnergyState} -> ${vehicle.energyState}]`,
      entity: `SharedVehicle (${vehicle.id})`,
      fromState: prevEnergyState,
      toState: vehicle.energyState
    });

    return { vehicle, autoChargingRequest };
  }
}
class AuthUserService {
  constructor(repo) {
    this.repo = repo;
    this.currentUserId = 'USR-STU-01';
  }

  getCurrentUser() {
    return this.repo.users.find((u) => u.id === this.currentUserId) || this.repo.users[0];
  }

  // đăng nhập sso trường, sai quá 5 lần thì khóa 15 phút
  loginWithCredentials(identifier, password = '', now = new Date()) {
    const raw = (identifier || '').trim().toLowerCase();
    let user = null;
    if (!raw) {
      user = this.repo.users.find((u) => u.id === 'USR-STU-01') || this.repo.users[0];
    } else {
      user = this.repo.users.find(
        (u) =>
          u.id.toLowerCase() === raw ||
          u.studentId.toLowerCase() === raw ||
          u.email.toLowerCase() === raw ||
          u.email.toLowerCase().startsWith(raw)
      );
    }
    if (!user) {
      throw new Error(`No HCMUT SSO account found matching "${identifier}". Try 2348192 (Campus 1) or 2461905 (Campus 2).`);
    }

    if (user.isLocked(now)) {
      throw new Error(`Account is temporarily locked for 15 minutes due to 5 failed login attempts. Locked until ${user.lockedUntil}.`);
    }

    if (password === 'WRONG_PASSWORD' || String(password).startsWith('INVALID_')) {
      user.failedLoginAttempts += 1;
      if (user.failedLoginAttempts >= 5) {
        user.lockedUntil = new Date(new Date(now).getTime() + 15 * 60 * 1000).toISOString();
        throw new Error(`Account locked for 15 minutes after 5 failed login attempts.`);
      }
      throw new Error(`Invalid credentials for ${user.studentId} (Attempt ${user.failedLoginAttempts}/5).`);
    }

    user.failedLoginAttempts = 0;
    user.lockedUntil = null;
    this.currentUserId = user.id;
    this.repo.logTrace({
      useCase: 'Log in',
      ruleRef: '5-Attempt Lockout Policy',
      actor: `${user.role} (${user.studentId})`,
      sequence: 'LoginUI -> AuthUserService.loginWithCredentials() -> SessionContext.setActiveUser()',
      entity: `User (${user.id})`,
      fromState: 'LOGGED_OUT',
      toState: `ACTIVE_${user.role}`
    });
    return user;
  }

  switchUser(userId) {
    const user = this.repo.users.find((u) => u.id === userId || u.studentId === userId);
    if (!user) throw new Error(`Account not found: ${userId}`);
    this.currentUserId = user.id;
    this.repo.logTrace({
      useCase: 'Log in (Switch Active Account)',
      ruleRef: 'Account Switch',
      actor: `${user.role} (${user.studentId})`,
      sequence: 'AuthUI -> AuthUserService.switchUser() -> SessionContext.setActiveUser()',
      entity: `User (${user.id})`,
      fromState: 'AUTHENTICATED',
      toState: `ACTIVE_${user.role}`
    });
    return user;
  }

  registerStudent({ name, email, studentId, homeCampus = 'Cơ sở 1 (Quận 10)' }) {
    const cleanName = String(name || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanStudentId = String(studentId || '').trim();
    const cleanCampus = String(homeCampus || 'Cơ sở 1 (Quận 10)').trim() || 'Cơ sở 1 (Quận 10)';

    if (!cleanName || !cleanEmail || !cleanStudentId) {
      throw new Error('Full name, HCMUT email, and Student ID are required.');
    }
    if (!/^[^@\s]+@hcmut\.edu\.vn$/i.test(cleanEmail)) {
      throw new Error('Registration requires a valid @hcmut.edu.vn university email.');
    }
    if (this.repo.users.some((u) => String(u.studentId).trim() === cleanStudentId)) {
      throw new Error(`Student ID ${cleanStudentId} is already registered.`);
    }
    if (this.repo.users.some((u) => String(u.email).trim().toLowerCase() === cleanEmail)) {
      throw new Error(`University email ${cleanEmail} is already registered.`);
    }

    const campusTag = cleanCampus.includes('Cơ sở 2') ? 'Cơ sở 2 (Dĩ An)' : 'Cơ sở 1 (Lý Thường Kiệt)';
    const newUser = new User({
      id: `USR-STU-${String(this.repo.users.length + 1).padStart(2, '0')}`,
      name: cleanName,
      email: cleanEmail,
      studentId: cleanStudentId,
      role: UserRole.STUDENT,
      homeCampus: cleanCampus,
      walletBalance: 50000,
      badge: `Student • ${campusTag}`
    });

    this.repo.users.push(newUser);
    this.currentUserId = newUser.id;
    this.repo.logTrace({
      useCase: 'Register student account',
      ruleRef: 'HCMUT Email Domain & Unique Student ID',
      actor: `STUDENT (${newUser.studentId})`,
      sequence: 'RegisterUI -> AuthUserService.registerStudent() -> UserRepo.save() -> SessionContext.setActiveUser()',
      entity: `User (${newUser.id})`,
      fromState: 'UNREGISTERED',
      toState: `ACTIVE_${UserRole.STUDENT}`
    });
    return newUser;
  }

  switchRole(role) {
    const user = this.repo.users.find((u) => u.role === role);
    if (!user) throw new Error(`No demo account configured for role: ${role}`);
    this.currentUserId = user.id;
    this.repo.logTrace({
      useCase: 'Log in (Switch Role)',
      ruleRef: 'Role Switch',
      actor: `${user.role} (${user.studentId})`,
      sequence: 'AuthUI -> AuthUserService.switchRole() -> SessionContext.setActiveUser()',
      entity: `User (${user.id})`,
      fromState: 'AUTHENTICATED',
      toState: `ACTIVE_${user.role}`
    });
    return user;
  }

  topUpWallet(userId, amount) {
    const user = this.repo.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    const numAmount = Number(amount);
    if (!Number.isInteger(numAmount)) {
      throw new Error('Top-up amount must be a whole number of VND.');
    }
    if (numAmount < 10000) {
      throw new Error('Minimum top-up amount is 10,000 VND.');
    }
    // per-transaction cap, like real e-wallets; also keeps balances far below Number.MAX_SAFE_INTEGER
    if (numAmount > 10000000) {
      throw new Error('Maximum top-up amount is 10,000,000 VND per transaction.');
    }
    const newBalance = user.credit(numAmount);
    const txn = {
      id: `TXN-${9000 + this.repo.transactions.length + 1}`,
      userId: user.id,
      type: 'TOP_UP',
      description: 'Nạp tiền vào ví Smart E-Mobility (VietQR / BKPay)',
      amount: numAmount,
      balanceAfter: newBalance,
      timestamp: new Date().toISOString()
    };
    this.repo.transactions.unshift(txn);
    this.repo.logTrace({
      useCase: 'View usage history & Wallet Top-Up',
      ruleRef: 'Wallet Credit',
      actor: `${user.role} (${user.studentId})`,
      sequence: 'WalletUI -> AuthUserService.topUpWallet() -> User.credit() -> TransactionRepo.save()',
      entity: `Wallet (${user.id})`,
      fromState: `${(newBalance - numAmount).toLocaleString()} VND`,
      toState: `${newBalance.toLocaleString()} VND`
    });
    return { user, transaction: txn };
  }
}
class ParkingReservationService {
  constructor(repo, lockManager = new LockManager(), chargingService = null, sensorAdapter = null) {
    this.repo = repo;
    this.lockManager = lockManager;
    this.chargingService = chargingService;
    this.sensorAdapter = sensorAdapter;
  }

  calculateFee(startTime, endTime) {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffHours = (end - start) / (1000 * 60 * 60);
    if (isNaN(diffHours) || diffHours <= 0) {
      throw new Error('End time must be strictly after start time.');
    }
    if (diffHours > 24) {
      throw new Error('Maximum single reservation duration is 24 hours.');
    }
    const rawFee = Math.ceil(diffHours) * this.repo.tariffPolicy.parkingPerHourVnd;
    return Math.max(2500, rawFee);
  }

  // đặt chỗ đỗ xe (có thể kèm sạc), giữ 15% buffer và hoàn tác nếu bước sạc lỗi
  reserve({
    userId,
    hubId,
    vehiclePlate,
    startTime,
    endTime,
    preferredSlotCode,
    includeCharging = false,
    chargingParams = null,
    enforceStrictSingleActive = false
  }) {
    const user = this.repo.users.find((u) => u.id === userId);
    if (!user) throw new Error('Invalid user session.');
    const hub = this.repo.hubs.find((h) => h.id === hubId);
    if (!hub) throw new Error('Selected Hub does not exist.');
    if (!vehiclePlate || vehiclePlate.trim().length < 5) {
      throw new Error('Please enter a valid license plate (e.g., 59-X3 453.04).');
    }

    const startMs = new Date(startTime).getTime();
    const endMs = new Date(endTime).getTime();
    if (isNaN(startMs) || isNaN(endMs) || endMs <= startMs) {
      throw new Error('Invalid reservation time window.');
    }

    const lockKeys = [
      `hub-parking:${hub.id}`,
      `user-parking:${user.id}`,
      `plate:${vehiclePlate.trim().toUpperCase()}`
    ];
    if (includeCharging) {
      lockKeys.push(`hub-charging:${hub.id}`);
    }

    return this.lockManager.withLocks(lockKeys, () => {
      // check overlapping booking for same plate
      const overlappingPlate = this.repo.parkingReservations.find((r) => {
        if (r.vehiclePlate.toLowerCase() !== vehiclePlate.trim().toLowerCase()) return false;
        if (![ParkingReservationState.CONFIRMED, ParkingReservationState.ACTIVE, ParkingReservationState.OCCUPIED].includes(r.state)) {
          return false;
        }
        const rStart = new Date(r.startTime).getTime();
        const rEnd = new Date(r.endTime).getTime();
        return startMs < rEnd && endMs > rStart;
      });

      if (overlappingPlate) {
        throw new Error(
          `Reservation conflict: Vehicle [${vehiclePlate}] already holds active reservation ${overlappingPlate.id} during this time window.`
        );
      }

      // mỗi sinh viên chỉ được giữ tối đa 1 lượt đặt chỗ đang hoạt động
      const existingStudentReservation = this.repo.parkingReservations.find((r) => {
        if (r.userId !== user.id) return false;
        if (![ParkingReservationState.CONFIRMED, ParkingReservationState.ACTIVE, ParkingReservationState.OCCUPIED].includes(r.state)) {
          return false;
        }
        if (enforceStrictSingleActive) return true;
        const rStart = new Date(r.startTime).getTime();
        const rEnd = new Date(r.endTime).getTime();
        return startMs < rEnd && endMs > rStart;
      });

      if (existingStudentReservation) {
        throw new Error(
          `Reservation conflict: Student [${user.name}] already holds an active parking reservation (${existingStudentReservation.id}).`
        );
      }

      // giữ lại 15% slot trống làm buffer cho xe trả về
      if (hub.availableParkingSlots <= 0 || hub.reservableParkingSlotsAfterBuffer <= 0) {
        throw new Error(
          `Hub [${hub.name}] has no reservable parking slots outside the 15% return buffer (${hub.reservableParkingSlotsAfterBuffer} free after ${hub.returnBufferSlots}-slot buffer).`
        );
      }

      if (preferredSlotCode && hub.slotStates[preferredSlotCode] === ParkingSlotState.NEEDS_CHECK) {
        throw new Error(`Selected slot [${preferredSlotCode}] is marked NEEDS_CHECK and excluded from allocation.`);
      }

      const estimatedFee = this.calculateFee(startTime, endTime);

      // lưu trạng thái cũ để rollback nếu đặt kèm sạc bị lỗi
      const prevWalletBalance = user.walletBalance;
      const prevOccupiedSlots = hub.occupiedParkingSlots;
      const slotNum = String(hub.occupiedParkingSlots + 1).padStart(2, '0');
      const slotCode = preferredSlotCode || `${hub.code}-P${slotNum}`;
      const prevSlotState = hub.slotStates[slotCode];

      try {
        if (!user.canAfford(estimatedFee)) {
          throw new Error(
            `Insufficient wallet balance (${user.walletBalance.toLocaleString()} VND) to reserve slot (${estimatedFee.toLocaleString()} VND).`
          );
        }

        // hold slot and charge parking fee
        user.debit(estimatedFee);
        hub.occupiedParkingSlots += 1;
        hub.slotStates[slotCode] = ParkingSlotState.RESERVED;

        const holdExpiresAt = new Date(startMs + 15 * 60 * 1000).toISOString();
        const reservation = new ParkingReservation({
          id: `RES-${1000 + this.repo.parkingReservations.length + 1}`,
          userId: user.id,
          userName: user.name,
          hubId: hub.id,
          hubName: hub.name,
          slotCode,
          vehiclePlate: vehiclePlate.trim(),
          startTime,
          endTime,
          estimatedFee,
          state: ParkingReservationState.PENDING,
          holdExpiresAt,
          includeCharging: Boolean(includeCharging),
          slotState: ParkingSlotState.RESERVED
        });

        reservation.transitionTo(ParkingReservationState.CONFIRMED);

        // nếu có kèm sạc thì kiểm tra trụ sạc và tạo yêu cầu sạc luôn
        let linkedChargingReq = null;
        if (includeCharging) {
          const operationalChargers = Object.values(hub.chargerStates).filter((st) => st !== 'OUT_OF_SERVICE').length;
          const freeChargers = Math.max(0, operationalChargers - hub.activeChargers);
          const gridHeadroomKw = Number((hub.maxGridPowerKw - hub.currentGridLoadKw).toFixed(1));

          if (freeChargers <= 0) {
            throw new Error(`Combined Parking + Charging failed: No available chargers at ${hub.name}.`);
          }
          if (gridHeadroomKw < 1.5) {
            throw new Error(`Combined Parking + Charging failed: Insufficient grid headroom at ${hub.name}.`);
          }
          if (!this.chargingService) {
            throw new Error('SmartChargingSchedulerService is not attached for combined reservation.');
          }

          const chgCfg = chargingParams || {};
          linkedChargingReq = this.chargingService.submitChargingRequest({
            userId: user.id,
            hubId: hub.id,
            vehicleType: chgCfg.vehicleType || `EV (${vehiclePlate.trim()})`,
            currentSoc: chgCfg.currentSoc ?? DefaultEvChargingConfig.combinedCurrentSoc,
            targetSoc: chgCfg.targetSoc ?? DefaultEvChargingConfig.combinedTargetSoc,
            batteryCapacityKwh: chgCfg.batteryCapacityKwh ?? DefaultEvChargingConfig.batteryCapacityKwh,
            departureTime: chgCfg.departureTime || endTime,
            maxChargingRateKw: chgCfg.maxChargingRateKw ?? DefaultEvChargingConfig.maxChargingRateKw
          });
          reservation.chargingRequestId = linkedChargingReq.id;
        }

        this.repo.parkingReservations.unshift(reservation);

        this.repo.transactions.unshift({
          id: `TXN-${9000 + this.repo.transactions.length + 1}`,
          userId: user.id,
          type: 'PARKING_RESERVE',
          description: `Đặt chỗ đỗ xe ${slotCode}${includeCharging ? ' + Sạc EV' : ''} tại ${hub.name}`,
          amount: -estimatedFee,
          balanceAfter: user.walletBalance,
          timestamp: new Date().toISOString()
        });

        this.repo.logTrace({
          useCase: 'Reserve parking & charging (EV)',
          ruleRef: includeCharging ? 'Return Buffer & Atomic Slot Lock' : 'Return Buffer & Hold Policy',
          actor: `STUDENT (${user.studentId})`,
          sequence: `ParkingUI -> ParkingReservationService.reserve(${includeCharging ? 'Parking+Charging' : 'ParkingOnly'}) -> LockManager.withLocks() -> ParkingReservation[CONFIRMED]`,
          entity: `ParkingReservation (${reservation.id})`,
          fromState: ParkingReservationState.PENDING,
          toState: ParkingReservationState.CONFIRMED
        });

        return reservation;
      } catch (err) {
        // hoàn lại số dư ví và trạng thái chỗ nếu lỗi giữa chừng
        user.walletBalance = prevWalletBalance;
        hub.occupiedParkingSlots = prevOccupiedSlots;
        if (prevSlotState === undefined) {
          delete hub.slotStates[slotCode];
        } else {
          hub.slotStates[slotCode] = prevSlotState;
        }
        throw err;
      }
    });
  }

  // hủy các lượt giữ chỗ quá 15 phút mà chưa check-in (gọi lặp lại vẫn an toàn)
  expireOverdueHolds(now = new Date()) {
    const nowMs = new Date(now).getTime();
    const expiredList = [];

    for (const res of this.repo.parkingReservations) {
      if (
        res.state === ParkingReservationState.CONFIRMED &&
        !res.checkedInAt &&
        !res.sensorConfirmedAt &&
        res.holdExpiresAt &&
        new Date(res.holdExpiresAt).getTime() < nowMs
      ) {
        const prevState = res.state;
        res.transitionTo(ParkingReservationState.EXPIRED);

        const hub = this.repo.hubs.find((h) => h.id === res.hubId);
        if (hub) {
          if (hub.occupiedParkingSlots > 0) hub.occupiedParkingSlots -= 1;
          hub.slotStates[res.slotCode] = ParkingSlotState.AVAILABLE;
        }

        if (res.chargingRequestId) {
          const chg = this.repo.chargingRequests.find((c) => c.id === res.chargingRequestId);
          if (
            chg &&
            [ChargingRequestState.REQUESTED, ChargingRequestState.WAITING, ChargingRequestState.SCHEDULED].includes(chg.state)
          ) {
            chg.transitionTo(ChargingRequestState.CANCELLED);
            chg.allocatedPowerKw = 0;
          }
        }

        this.repo.logTrace({
          useCase: 'Expire Unclaimed Parking Hold',
          ruleRef: '15-Minute Hold Expiration',
          actor: 'SYSTEM_HOLD_TIMER',
          sequence: `ParkingReservationService.expireOverdueHolds() -> Hold > 15m -> ParkingReservation[${prevState} -> EXPIRED] -> Hub.releaseSlot(${res.slotCode})`,
          entity: `ParkingReservation (${res.id})`,
          fromState: prevState,
          toState: res.state
        });

        expiredList.push(res);
      }
    }

    return expiredList;
  }

  checkIn(reservationId) {
    const res = this.repo.parkingReservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');
    const prevState = res.state;
    res.transitionTo(ParkingReservationState.ACTIVE);
    res.sensorConfirmedAt = res.checkedInAt || new Date().toISOString();
    res.slotState = ParkingSlotState.OCCUPIED;

    const hub = this.repo.hubs.find((h) => h.id === res.hubId);
    if (hub) {
      hub.slotStates[res.slotCode] = ParkingSlotState.OCCUPIED;
    }

    this.repo.logTrace({
      useCase: 'QR & Sensor Check-In Parking Slot',
      ruleRef: 'Slot Occupancy Verification',
      actor: `STUDENT (${res.userName})`,
      sequence: 'GateScannerUI -> ParkingReservationService.checkIn() -> Slot[RESERVED -> OCCUPIED] -> ParkingReservation.transitionTo(ACTIVE)',
      entity: `ParkingReservation (${res.id})`,
      fromState: prevState,
      toState: res.state
    });
    return res;
  }

  checkOut(reservationId) {
    const res = this.repo.parkingReservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');
    const prevState = res.state;
    res.transitionTo(ParkingReservationState.COMPLETED);
    res.slotState = ParkingSlotState.AVAILABLE;

    const hub = this.repo.hubs.find((h) => h.id === res.hubId);
    if (hub) {
      if (hub.occupiedParkingSlots > 0) {
        hub.occupiedParkingSlots -= 1;
      }
      hub.slotStates[res.slotCode] = ParkingSlotState.AVAILABLE;
    }

    this.repo.logTrace({
      useCase: 'QR & Sensor Check-Out Parking Slot',
      ruleRef: 'Slot Release Verification',
      actor: `STUDENT (${res.userName})`,
      sequence: 'GateScannerUI -> ParkingReservationService.checkOut() -> Hub.releaseSlot() -> ParkingReservation.transitionTo(COMPLETED)',
      entity: `ParkingReservation (${res.id})`,
      fromState: prevState,
      toState: res.state
    });
    return res;
  }

  // hủy đặt chỗ (ghi nhận hủy muộn nếu sát giờ vào dưới 15 phút)
  cancelReservation(reservationId, cancelledAt = new Date()) {
    const res = this.repo.parkingReservations.find((r) => r.id === reservationId);
    if (!res) throw new Error('Reservation not found.');
    const prevState = res.state;
    res.transitionTo(ParkingReservationState.CANCELLED);

    const startMs = new Date(res.startTime).getTime();
    const cancelMs = new Date(cancelledAt).getTime();
    if (Number.isFinite(startMs) && Number.isFinite(cancelMs) && startMs - cancelMs <= 15 * 60 * 1000) {
      res.lateCancellation = true;
    }

    const hub = this.repo.hubs.find((h) => h.id === res.hubId);
    if (hub) {
      if (hub.occupiedParkingSlots > 0) {
        hub.occupiedParkingSlots -= 1;
      }
      hub.slotStates[res.slotCode] = ParkingSlotState.AVAILABLE;
    }

    if (res.chargingRequestId) {
      const chg = this.repo.chargingRequests.find((c) => c.id === res.chargingRequestId);
      if (chg && chg.state !== ChargingRequestState.COMPLETED && chg.state !== ChargingRequestState.CANCELLED) {
        chg.transitionTo(ChargingRequestState.CANCELLED);
        chg.allocatedPowerKw = 0;
      }
    }

    const user = this.repo.users.find((u) => u.id === res.userId);
    if (user && res.estimatedFee > 0) {
      user.credit(res.estimatedFee);
      this.repo.transactions.unshift({
        id: `TXN-${9000 + this.repo.transactions.length + 1}`,
        userId: user.id,
        type: 'REFUND',
        description: `Hoàn tiền hủy đặt chỗ ${res.id} (${res.slotCode})`,
        amount: res.estimatedFee,
        balanceAfter: user.walletBalance,
        timestamp: new Date().toISOString()
      });
    }

    this.repo.logTrace({
      useCase: 'Cancel reservation',
      ruleRef: 'Cancellation Refund Policy',
      actor: `STUDENT (${res.userName})`,
      sequence: 'ParkingUI -> ParkingReservationService.cancelReservation() -> User.credit() -> ParkingReservation.transitionTo(CANCELLED)',
      entity: `ParkingReservation (${res.id})`,
      fromState: prevState,
      toState: res.state
    });
    return res;
  }
}
class SmartChargingSchedulerService {
  constructor(repo, lockManager = new LockManager()) {
    this.repo = repo;
    this.lockManager = lockManager;
  }

  // so sánh độ ưu tiên sạc theo 3 tiêu chí:
  // 1. nhóm pin 5% thấp hơn đứng trước (0-4%, 5-9%, 20-24%, ...)
  // 2. cùng nhóm thì xe sắp đi trong vòng 30 phút đi trước
  // 3. còn lại thì ai đặt sớm hơn (đợi lâu hơn) đứng trước
  compareRequestsBR07(a, b, nowRef = new Date('2026-11-14T08:00:00')) {
    const bandA = a.socBand;
    const bandB = b.socBand;
    if (bandA !== bandB) {
      return bandA - bandB; // pin yếu hơn ưu tiên trước
    }

    const depHoursA = (new Date(a.departureTime).getTime() - new Date(nowRef).getTime()) / (1000 * 60 * 60);
    const depHoursB = (new Date(b.departureTime).getTime() - new Date(nowRef).getTime()) / (1000 * 60 * 60);
    const departingSoonA = a.laxityHours <= 0.5 || (Number.isFinite(depHoursA) && depHoursA <= 0.5);
    const departingSoonB = b.laxityHours <= 0.5 || (Number.isFinite(depHoursB) && depHoursB <= 0.5);

    if (departingSoonA !== departingSoonB) {
      return departingSoonA ? -1 : 1; // sắp rời bãi trong 30p ưu tiên trước
    }

    const waitA = new Date(a.createdAt || 0).getTime();
    const waitB = new Date(b.createdAt || 0).getTime();
    if (Number.isFinite(waitA) && Number.isFinite(waitB) && waitA !== waitB) {
      return waitA - waitB; // đợi lâu hơn đứng trước
    }

    if (a.laxityHours !== b.laxityHours) {
      return a.laxityHours - b.laxityHours;
    }

    return b.priorityScore - a.priorityScore;
  }

  buildExplainableReason(req, rankIndex, totalCount, isThrottled = false, isCutoff80 = false) {
    const bandStart = req.socBand * 5;
    const bandEnd = bandStart + 4;
    const tiers = [];
    if (req.currentSoc < 30) {
      tiers.push(`Critical SoC Band ${bandStart}-${bandEnd}% (<30%)`);
    } else {
      tiers.push(`SoC Band ${bandStart}-${bandEnd}%`);
    }
    if (req.laxityHours <= 0.5) {
      tiers.push('Departure <= 30m');
    } else {
      tiers.push(`Wait Queue (Laxity ${req.laxityHours}h)`);
    }
    if (isThrottled) {
      tiers.push('Grid Throttled >= 3.3 kW');
    }
    if (isCutoff80) {
      tiers.push('80% SoC Cap');
    }
    return `Rank #${rankIndex + 1}/${totalCount} • ${tiers.join(' + ')}`;
  }

  submitChargingRequest({
    userId,
    hubId,
    vehicleType,
    currentSoc,
    targetSoc,
    batteryCapacityKwh = DefaultEvChargingConfig.batteryCapacityKwh,
    departureTime,
    maxChargingRateKw = DefaultEvChargingConfig.maxChargingRateKw,
    enforce80PercentCutoff = false
  }) {
    const user = this.repo.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    const hub = this.repo.hubs.find((h) => h.id === hubId);
    if (!hub) throw new Error('Hub not found.');

    const cur = Number(currentSoc);
    const tgt = Number(targetSoc);
    if (cur < 0 || cur >= 100 || tgt <= cur || tgt > 100) {
      throw new Error('Target SoC (%) must be strictly greater than Current SoC (%) and <= 100%.');
    }

    const effectiveTargetSoc = enforce80PercentCutoff ? Math.min(80, tgt) : tgt;
    const energyKwh = (( Math.max(cur, effectiveTargetSoc) - cur) / 100) * Number(batteryCapacityKwh);
    const minChargeHours = energyKwh / Number(maxChargingRateKw);
    const depDate = new Date(departureTime);
    const nowRef = new Date('2026-11-14T08:00:00');
    const availableHours = Math.max(0.5, (depDate - nowRef) / (1000 * 60 * 60));
    const laxityHours = Number(Math.max(0, availableHours - minChargeHours).toFixed(2));

    // tính điểm ưu tiên 0-100 dựa trên mức pin và thời gian chờ còn dư
    const priorityScore = Math.min(100, Math.max(10, Math.round(100 - laxityHours * 10 + (100 - cur) * 0.3)));
    const estimatedCost = Math.round(energyKwh * this.repo.tariffPolicy.chargingPerKwhOffPeakVnd);

    if (!user.canAfford(estimatedCost)) {
      throw new Error(`Insufficient wallet balance for estimated charging fee (${estimatedCost.toLocaleString()} VND).`);
    }

    user.debit(estimatedCost);

    const freeChargerId =
      Object.entries(hub.chargerStates).find(([id, st]) => {
        if (st === 'OUT_OF_SERVICE') return false;
        const inUseByOther = this.repo.chargingRequests.some(
          (r) =>
            r.hubId === hub.id &&
            r.chargerId === id &&
            [ChargingRequestState.CHARGING, ChargingRequestState.SCHEDULED].includes(r.state)
        );
        return !inUseByOther;
      })?.[0] || `CHG-${hub.code}-${String((this.repo.chargingRequests.length % hub.totalChargers) + 1).padStart(2, '0')}`;

    const req = new ChargingRequest({
      id: `CHG-${2000 + this.repo.chargingRequests.length + 1}`,
      userId: user.id,
      userName: user.name,
      hubId: hub.id,
      hubName: hub.name,
      chargerId: freeChargerId,
      vehicleType,
      currentSoc: cur,
      targetSoc: tgt,
      batteryCapacityKwh,
      departureTime,
      maxChargingRateKw,
      state: ChargingRequestState.REQUESTED,
      priorityScore,
      laxityHours,
      allocatedPowerKw: 0,
      estimatedCost,
      scheduledSlot: 'Queued for Smart Scheduler',
      cutoffAt80Applied: Boolean(enforce80PercentCutoff && tgt > 80)
    });

    this.repo.chargingRequests.unshift(req);

    this.repo.transactions.unshift({
      id: `TXN-${9000 + this.repo.transactions.length + 1}`,
      userId: user.id,
      type: 'CHARGING_FEE',
      description: `Đăng ký sạc thông minh ${req.id} (${cur}% -> ${tgt}% SoC)`,
      amount: -estimatedCost,
      balanceAfter: user.walletBalance,
      timestamp: new Date().toISOString()
    });

    this.repo.logTrace({
      useCase: 'Reserve parking & charging (EV)',
      ruleRef: 'Charging Request & Priority Queue',
      actor: `STUDENT (${user.studentId})`,
      sequence: 'ChargingUI -> SmartChargingSchedulerService.submitChargingRequest() -> computeLaxity() -> ChargingRequest[REQUESTED]',
      entity: `ChargingRequest (${req.id})`,
      fromState: 'INIT',
      toState: ChargingRequestState.REQUESTED
    });

    // tự động tính lại lịch sạc khi có yêu cầu mới
    this.generateSchedule(hub.id, { trigger: 'AUTO_EVENT' });
    return req;
  }

  // lập lịch sạc theo nhóm pin 5%, giới hạn công suất lưới, ngưỡng 80% và giảm tải về 3.3 kw trước khi tạm dừng
  generateSchedule(hubId, options = {}) {
    const hub = this.repo.hubs.find((h) => h.id === hubId);
    if (!hub) throw new Error('Hub not found.');

    const trigger = options.trigger || 'OPERATOR_MANUAL';
    const enforce80Cutoff = Boolean(options.enforce80PercentCutoff);
    const minThrottleKw = Number(options.minThrottleKw ?? 3.3);

    const activeOrPending = this.repo.chargingRequests.filter(
      (r) =>
        r.hubId === hubId &&
        [
          ChargingRequestState.REQUESTED,
          ChargingRequestState.WAITING,
          ChargingRequestState.SCHEDULED,
          ChargingRequestState.AWAITING_PLUG_IN,
          ChargingRequestState.CHARGING,
          ChargingRequestState.PAUSED,
          ChargingRequestState.PREEMPTED
        ].includes(r.state)
    );

    // sắp xếp lại hàng đợi theo thứ tự ưu tiên 3 mức
    activeOrPending.sort((a, b) => this.compareRequestsBR07(a, b));

    // tải nền của tòa nhà mặc định chiếm 45% công suất tối đa nếu không truyền riêng
    const baseHubLoadKw =
      options.baseHubLoadKw !== undefined
        ? Number(options.baseHubLoadKw)
        : Number((hub.maxGridPowerKw * 0.45).toFixed(1));
    let availableEvPowerKw =
      options.availableEvPowerKw !== undefined
        ? Number(options.availableEvPowerKw)
        : Number(Math.max(0, hub.maxGridPowerKw - baseHubLoadKw).toFixed(1));

    const totalRequestedPowerKw = activeOrPending.reduce((s, r) => s + r.maxChargingRateKw, 0);
    const isGridConstrained = totalRequestedPowerKw > availableEvPowerKw || enforce80Cutoff;

    const operationalChargerCount = Object.values(hub.chargerStates).filter((st) => st !== 'OUT_OF_SERVICE').length || hub.totalChargers;
    let activeChargerCount = 0;

    activeOrPending.forEach((req, idx) => {
      const prevState = req.state;

      // lúc cao điểm, xe nào đã đạt >= 80% pin thì dừng để nhường điện cho xe khác
      if ((enforce80Cutoff || (isGridConstrained && options.pauseAbove80Soc)) && req.currentSoc >= 80) {
        req.cutoffAt80Applied = true;
        req.allocatedPowerKw = 0;
        req.throttledByGrid = false;
        if (req.state === ChargingRequestState.CHARGING) {
          req.transitionTo(ChargingRequestState.COMPLETED);
        } else if (req.state !== ChargingRequestState.PAUSED && req.state !== ChargingRequestState.PREEMPTED) {
          req.transitionTo(ChargingRequestState.PREEMPTED);
        }
        req.priorityReason = this.buildExplainableReason(req, idx, activeOrPending.length, false, true);
        req.scheduledSlot = `80% SoC Cutoff Reached (Peak Protection)`;
        return;
      }

      if (isGridConstrained && req.targetSoc > 80 && enforce80Cutoff) {
        req.cutoffAt80Applied = true;
      }

      // khi thiếu công suất thì hạ dòng sạc xuống tối thiểu 3.3 kw trước khi phải tạm dừng
      const minRequiredKw = Math.min(req.maxChargingRateKw, options.strict33KwMin ? 3.3 : 1.5);
      if (availableEvPowerKw >= minRequiredKw && activeChargerCount < operationalChargerCount) {
        const desiredRate =
          isGridConstrained && req.maxChargingRateKw > minThrottleKw
            ? Math.max(minThrottleKw, Math.min(req.maxChargingRateKw, availableEvPowerKw))
            : Math.min(req.maxChargingRateKw, availableEvPowerKw);

        const allocated = Number(Math.min(req.maxChargingRateKw, desiredRate, availableEvPowerKw).toFixed(1));
        req.allocatedPowerKw = allocated;
        req.throttledByGrid = allocated < req.maxChargingRateKw;
        availableEvPowerKw = Number(Math.max(0, availableEvPowerKw - allocated).toFixed(1));
        activeChargerCount += 1;

        if (
          req.state === ChargingRequestState.REQUESTED ||
          req.state === ChargingRequestState.WAITING ||
          req.state === ChargingRequestState.PREEMPTED ||
          req.state === ChargingRequestState.PAUSED
        ) {
          req.transitionTo(ChargingRequestState.SCHEDULED);
        }
        req.priorityReason = this.buildExplainableReason(
          req,
          idx,
          activeOrPending.length,
          req.throttledByGrid,
          req.cutoffAt80Applied
        );
        req.scheduledSlot = `Active Slot #${idx + 1} (${allocated} kW${req.throttledByGrid ? ' Throttled' : ''} • Band ${
          req.socBand * 5
        }-${req.socBand * 5 + 4}%)`;
      } else {
        // hết tải hoặc hết trụ thì tạm dừng / đẩy xuống hàng đợi các yêu cầu ưu tiên thấp hơn
        req.allocatedPowerKw = 0;
        req.throttledByGrid = false;
        const pauseTargetState = options.usePausedState ? ChargingRequestState.PAUSED : ChargingRequestState.PREEMPTED;
        if (
          req.state === ChargingRequestState.CHARGING ||
          req.state === ChargingRequestState.SCHEDULED ||
          req.state === ChargingRequestState.AWAITING_PLUG_IN
        ) {
          req.transitionTo(pauseTargetState);
        } else if (req.state === ChargingRequestState.REQUESTED) {
          req.transitionTo(options.deferToWaiting ? ChargingRequestState.WAITING : ChargingRequestState.SCHEDULED);
        }
        req.priorityReason = this.buildExplainableReason(req, idx, activeOrPending.length, false, req.cutoffAt80Applied);
        req.scheduledSlot = `Deferred Queue (Grid Cap / Charger Limit • Rank #${idx + 1})`;
      }

      if (prevState !== req.state) {
        this.repo.logTrace({
          useCase:
            trigger === 'OPERATOR_MANUAL'
              ? 'Generate smart charging schedule'
              : 'Auto-Reschedule Charging Queue',
          ruleRef: '5% Band Sort & Grid Load Cap',
          actor: trigger === 'OPERATOR_MANUAL' ? 'OPERATOR (2190438)' : 'SYSTEM_SCHEDULER',
          sequence: `SmartChargingSchedulerService.generateSchedule(${hub.code}, ${trigger}) -> 5% Band Sort -> ChargingRequest[${prevState} -> ${req.state}]`,
          entity: `ChargingRequest (${req.id})`,
          fromState: prevState,
          toState: req.state
        });
      }
    });

    const totalEvPower = activeOrPending.reduce((acc, r) => acc + r.allocatedPowerKw, 0);
    hub.currentGridLoadKw = Number(Math.min(hub.maxGridPowerKw, baseHubLoadKw + totalEvPower).toFixed(1));
    hub.activeChargers = activeChargerCount;

    return {
      hubId: hub.id,
      hubName: hub.name,
      trigger,
      maxGridPowerKw: hub.maxGridPowerKw,
      currentGridLoadKw: hub.currentGridLoadKw,
      scheduledCount: activeOrPending.length,
      requests: activeOrPending
    };
  }

  // bắt đầu phiên sạc khi xe đã vào chỗ và cắm cáp
  startChargingSession(requestId) {
    const req = this.repo.chargingRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Charging request not found.');
    const prevState = req.state;
    if (
      req.state === ChargingRequestState.REQUESTED ||
      req.state === ChargingRequestState.WAITING ||
      req.state === ChargingRequestState.PREEMPTED ||
      req.state === ChargingRequestState.PAUSED
    ) {
      req.transitionTo(ChargingRequestState.SCHEDULED);
    }
    req.cableConnected = true;
    req.transitionTo(ChargingRequestState.CHARGING);
    if (req.allocatedPowerKw <= 0) req.allocatedPowerKw = Math.min(3.3, req.maxChargingRateKw);

    const hub = this.repo.hubs.find((h) => h.id === req.hubId);
    if (hub && req.chargerId) {
      hub.chargerStates[req.chargerId] = 'CHARGING';
    }

    this.repo.logTrace({
      useCase: 'Start Charging Session',
      ruleRef: 'Cable Handshake & Session Start',
      actor: `STUDENT (${req.userName})`,
      sequence: 'ChargingUI -> SmartChargingSchedulerService.startChargingSession() -> Handshake OK -> ChargingRequest.transitionTo(CHARGING)',
      entity: `ChargingRequest (${req.id})`,
      fromState: prevState,
      toState: req.state
    });
    return req;
  }

  // tiếp tục phiên sạc bị tạm dừng khi lưới điện có lại công suất
  resumeChargingSession(requestId) {
    const req = this.repo.chargingRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Charging request not found.');
    const prevState = req.state;
    req.transitionTo(ChargingRequestState.CHARGING);
    req.allocatedPowerKw = Math.min(3.3, req.maxChargingRateKw);
    this.repo.logTrace({
      useCase: 'Resume Paused Charging Session',
      ruleRef: 'Grid Headroom Recovery',
      actor: 'SYSTEM_SCHEDULER',
      sequence: `SmartChargingSchedulerService.resumeChargingSession() -> ChargingRequest[${prevState} -> CHARGING]`,
      entity: `ChargingRequest (${req.id})`,
      fromState: prevState,
      toState: req.state
    });
    return req;
  }

  // xử lý trụ sạc bị lỗi: ngắt an toàn, lưu lượng điện đã sạc và ưu tiên chuyển sang trụ trống cùng hub -> hàng đợi cùng hub -> hub khác
  handleChargerFault(requestIdOrChargerId) {
    const req = this.repo.chargingRequests.find(
      (r) => r.id === requestIdOrChargerId || r.chargerId === requestIdOrChargerId
    );
    if (!req) throw new Error(`No charging session found matching [${requestIdOrChargerId}].`);
    const hub = this.repo.hubs.find((h) => h.id === req.hubId);
    if (!hub) throw new Error('Hub not found.');

    const faultedChargerId = req.chargerId;
    const prevState = req.state;

    // 1. ngắt sạc an toàn và ghi nhận phần điện đã nạp được
    const deliveredDelta = Number(Math.max(0.45, (req.allocatedPowerKw || 2.5) * 0.25).toFixed(2));
    req.energyDeliveredKwh = Number((req.energyDeliveredKwh + deliveredDelta).toFixed(2));
    req.currentSoc = Math.min(req.targetSoc, Math.round(req.currentSoc + (deliveredDelta / req.batteryCapacityKwh) * 100));
    req.allocatedPowerKw = 0;

    // 2. đánh dấu trụ lỗi là out_of_service để không bị gán lại
    hub.chargerStates[faultedChargerId] = 'OUT_OF_SERVICE';

    if (req.state !== ChargingRequestState.FAULTED) {
      req.transitionTo(ChargingRequestState.FAULTED);
    }

    // 3. tạo ticket bảo trì báo cho bộ phận vận hành
    const ticket = {
      id: `MNT-${5000 + this.repo.maintenanceTickets.length + 1}`,
      hubId: hub.id,
      hubName: hub.name,
      assetCode: faultedChargerId,
      issueType: 'CHARGER_RELAY_FAULT',
      severity: 'HIGH',
      reportedBy: 'IOT_CHARGER_WATCHDOG',
      description: `Charger fault during session ${req.id}. Safe stop completed (${req.energyDeliveredKwh} kWh recorded).`,
      status: 'OPEN',
      repairResult: null,
      sensorNormal: false,
      createdAt: new Date().toISOString()
    };
    this.repo.maintenanceTickets.unshift(ticket);

    // 4. tìm trụ sạc dự phòng cùng hub đang rảnh và không trùng phiên nào khác
    const busyChargers = new Set(
      this.repo.chargingRequests
        .filter(
          (other) =>
            other.id !== req.id &&
            other.hubId === hub.id &&
            [
              ChargingRequestState.CHARGING,
              ChargingRequestState.SCHEDULED,
              ChargingRequestState.AWAITING_PLUG_IN
            ].includes(other.state)
        )
        .map((other) => other.chargerId)
    );

    const replacementChargerId = Object.keys(hub.chargerStates).find(
      (cId) => cId !== faultedChargerId && hub.chargerStates[cId] !== 'OUT_OF_SERVICE' && !busyChargers.has(cId)
    );

    let outcome = '';
    if (replacementChargerId) {
      // ưu tiên 1: chuyển sang trụ rảnh ngay tại cùng hub
      req.chargerId = replacementChargerId;
      hub.chargerStates[replacementChargerId] = 'CHARGING';
      req.transitionTo(ChargingRequestState.SCHEDULED);
      req.allocatedPowerKw = Math.min(3.3, req.maxChargingRateKw);
      req.scheduledSlot = `Reassigned to ${replacementChargerId} (Same-Hub Recovery)`;
      outcome = 'REASSIGNED_SAME_HUB_CHARGER';
    } else {
      // ưu tiên 2: xếp đợi slot trống tiếp theo cùng hub, nếu hết trụ hoạt động thì gợi ý chuyển hub khác
      const anyOperationalAtHub = Object.values(hub.chargerStates).some((st) => st !== 'OUT_OF_SERVICE');
      if (anyOperationalAtHub) {
        req.chargerId = `${faultedChargerId}-WAIT`;
        req.transitionTo(ChargingRequestState.WAITING);
        req.scheduledSlot = `Waiting Next Free Slot at ${hub.code} (Priority #2)`;
        outcome = 'QUEUED_NEXT_SLOT_SAME_HUB';
      } else {
        const altHub = this.repo.hubs.find((h) => h.id !== hub.id && h.campus === hub.campus) || this.repo.hubs.find((h) => h.id !== hub.id);
        req.transitionTo(ChargingRequestState.MOVED);
        req.scheduledSlot = `Offered Relocation to ${altHub ? altHub.code : 'Alternate Hub'} (Alternate Hub Option)`;
        outcome = 'MOVED_ALTERNATE_HUB';
      }
    }

    this.repo.logTrace({
      useCase: 'Handle Charger Fault & Reassign',
      ruleRef: 'Charger Fault Safe Stop & Recovery',
      actor: `IOT_WATCHDOG (${faultedChargerId})`,
      sequence: `SmartChargingSchedulerService.handleChargerFault(${faultedChargerId}) -> SafeStop(${req.energyDeliveredKwh} kWh) -> ChargingRequest[${prevState} -> FAULTED -> ${req.state}]`,
      entity: `ChargingRequest (${req.id})`,
      fromState: prevState,
      toState: req.state
    });

    return {
      request: req,
      faultedChargerId,
      replacementChargerId: replacementChargerId || null,
      outcome,
      ticket
    };
  }

  completeChargingSession(requestId) {
    const req = this.repo.chargingRequests.find((r) => r.id === requestId);
    if (!req) throw new Error('Charging request not found.');
    const prevState = req.state;
    if (req.state === ChargingRequestState.SCHEDULED || req.state === ChargingRequestState.WAITING) {
      req.transitionTo(ChargingRequestState.CHARGING);
    }
    req.transitionTo(ChargingRequestState.COMPLETED);
    req.currentSoc = req.cutoffAt80Applied ? Math.min(80, req.targetSoc) : req.targetSoc;
    req.allocatedPowerKw = 0;

    const hub = this.repo.hubs.find((h) => h.id === req.hubId);
    if (hub && req.chargerId && hub.chargerStates[req.chargerId] === 'CHARGING') {
      hub.chargerStates[req.chargerId] = 'AVAILABLE';
    }

    this.generateSchedule(req.hubId, { trigger: 'AUTO_EVENT' });
    this.repo.logTrace({
      useCase: 'Complete Charging Session',
      ruleRef: 'Session Completion & Release',
      actor: `STUDENT (${req.userName})`,
      sequence: 'ChargingUI -> SmartChargingSchedulerService.completeChargingSession() -> ChargingRequest.transitionTo(COMPLETED)',
      entity: `ChargingRequest (${req.id})`,
      fromState: prevState,
      toState: req.state
    });
    return req;
  }
}
class VehicleRentalService {
  constructor(repo, lockManager = new LockManager(), sensorAdapter = null) {
    this.repo = repo;
    this.lockManager = lockManager;
    this.sensorAdapter = sensorAdapter;
  }

  // tính cước thuê xe theo thời gian và quãng đường (5000 + 1000/phút + 2000/km)
  calculateSub3DistanceDurationFare(durationMinutes, distanceKm = 0) {
    const mins = Math.max(1, Math.ceil(Number(durationMinutes) || 1));
    const km = Math.max(0, Number(distanceKm) || 0);
    return Math.round(5000 + 1000 * mins + 2000 * km);
  }

  // đặt trước xe dùng chung, giữ xe tối đa 15 phút
  reserveVehicle({ userId, vehicleId, plannedDurationMins = 30, now = new Date() }) {
    const user = this.repo.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    const vehicle = this.repo.vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) throw new Error('Vehicle not found.');

    return this.lockManager.withLocks([`vehicle:${vehicle.id}`, `user-vehicle:${user.id}`], () => {
      if (vehicle.usageState !== VehicleUsageState.AVAILABLE) {
        throw new Error(`Vehicle ${vehicle.code} is currently ${vehicle.status}.`);
      }
      if (vehicle.technicalState !== VehicleTechnicalState.OPERATIONAL) {
        throw new Error(`Vehicle ${vehicle.code} is unavailable due to technical state [${vehicle.technicalState}].`);
      }
      if (vehicle.soc < 30 || !vehicle.isReservable(30)) {
        vehicle.setEnergyState(VehicleEnergyState.LOW);
        throw new Error(`Vehicle ${vehicle.code} battery SoC (${vehicle.soc}%) is below minimum reservable threshold (30%).`);
      }

      // mỗi sv chỉ được giữ tối đa 1 xe đang đặt hoặc đang thuê
      const activeStudentRental = this.repo.vehicleRentals.find(
        (r) =>
          r.userId === user.id &&
          [VehicleRentalState.RESERVED, VehicleRentalState.IN_USE, VehicleRentalState.PAUSED].includes(r.state)
      );
      if (activeStudentRental) {
        throw new Error(
          `Reservation conflict: Student [${user.name}] already holds an active vehicle reservation/rental (${activeStudentRental.id}).`
        );
      }

      const originHub = this.repo.hubs.find((h) => h.id === vehicle.hubId);
      const blocks = Math.max(1, Math.ceil(Number(plannedDurationMins) / 30));
      const estimatedCost = blocks * vehicle.ratePer30Min;

      vehicle.setUsageState(VehicleUsageState.RESERVED);
      const holdExpiresAt = new Date(new Date(now).getTime() + 15 * 60 * 1000).toISOString();
      vehicle.reservedUntil = holdExpiresAt;

      if (originHub) {
        if (vehicle.type === 'E-BIKE' && originHub.availableEBikes > 0) originHub.availableEBikes -= 1;
        if (vehicle.type === 'E-SCOOTER' && originHub.availableEScooters > 0) originHub.availableEScooters -= 1;
      }

      const reservation = new VehicleRental({
        id: `RNT-${3000 + this.repo.vehicleRentals.length + 1}`,
        userId: user.id,
        userName: user.name,
        vehicleId: vehicle.id,
        vehicleCode: vehicle.code,
        vehicleType: vehicle.type,
        originHubId: originHub ? originHub.id : vehicle.hubId,
        originHubName: originHub ? originHub.name : 'Campus Hub',
        plannedDurationMins,
        estimatedCost,
        actualCost: 0,
        state: VehicleRentalState.RESERVED,
        unlockPin: String(Math.floor(1000 + Math.random() * 9000)),
        createdAt: new Date(now).toISOString(),
        holdExpiresAt
      });

      this.repo.vehicleRentals.unshift(reservation);

      this.repo.logTrace({
        useCase: 'Reserve shared vehicle',
        ruleRef: '30% Battery Minimum & Single Active Hold',
        actor: `STUDENT (${user.studentId})`,
        sequence: 'RentalUI -> VehicleRentalService.reserveVehicle() -> LockManager.withLocks() -> VehicleUsage[AVAILABLE -> RESERVED]',
        entity: `VehicleRental (${reservation.id})`,
        fromState: 'AVAILABLE',
        toState: VehicleRentalState.RESERVED
      });

      return reservation;
    });
  }

  // tự động hủy giữ xe quá 15 phút chưa lấy
  expireVehicleHolds(now = new Date()) {
    const nowMs = new Date(now).getTime();
    const expired = [];

    for (const rental of this.repo.vehicleRentals) {
      if (
        rental.state === VehicleRentalState.RESERVED &&
        rental.holdExpiresAt &&
        new Date(rental.holdExpiresAt).getTime() < nowMs
      ) {
        const prevState = rental.state;
        rental.transitionTo(VehicleRentalState.EXPIRED);

        const vehicle = this.repo.vehicles.find((v) => v.id === rental.vehicleId);
        if (vehicle && vehicle.usageState === VehicleUsageState.RESERVED) {
          vehicle.setUsageState(VehicleUsageState.AVAILABLE);
          vehicle.reservedUntil = null;
        }

        const originHub = this.repo.hubs.find((h) => h.id === rental.originHubId);
        if (originHub) {
          if (rental.vehicleType === 'E-BIKE') originHub.availableEBikes += 1;
          else originHub.availableEScooters += 1;
        }

        this.repo.logTrace({
          useCase: 'Expire Unclaimed Vehicle Hold',
          ruleRef: '15-Minute Pickup Hold Expiration',
          actor: 'SYSTEM_HOLD_TIMER',
          sequence: `VehicleRentalService.expireVehicleHolds() -> Hold > 15m -> VehicleRental[${prevState} -> EXPIRED]`,
          entity: `VehicleRental (${rental.id})`,
          fromState: prevState,
          toState: rental.state
        });

        expired.push(rental);
      }
    }

    return expired;
  }

  // thuê và mở khóa xe ngay (yêu cầu pin >= 30% và đủ điều kiện 3 trạng thái)
  rentVehicle({ userId, vehicleId, plannedDurationMins = 30 }) {
    const user = this.repo.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    const vehicle = this.repo.vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) throw new Error('Vehicle not found.');

    return this.lockManager.withLocks([`vehicle:${vehicle.id}`, `user-vehicle:${user.id}`], () => {
      if (vehicle.status !== 'AVAILABLE' && vehicle.usageState !== VehicleUsageState.AVAILABLE) {
        throw new Error(`Vehicle ${vehicle.code} is currently ${vehicle.status}.`);
      }
      if (vehicle.technicalState !== VehicleTechnicalState.OPERATIONAL) {
        throw new Error(`Vehicle ${vehicle.code} is currently ${vehicle.status} (Technical state: ${vehicle.technicalState}).`);
      }
      // chặn thuê nếu pin dưới 30%
      if (vehicle.soc < 30 || !vehicle.isReservable(30)) {
        if (vehicle.soc < 30 && vehicle.energyState !== VehicleEnergyState.CHARGING) {
          vehicle.setEnergyState(VehicleEnergyState.LOW);
        }
        throw new Error(`Vehicle ${vehicle.code} battery SoC (${vehicle.soc}%) is below safe rental threshold (30%).`);
      }

      // mỗi sv chỉ được giữ tối đa 1 xe đang đặt hoặc đang thuê
      const activeStudentRental = this.repo.vehicleRentals.find(
        (r) =>
          r.userId === user.id &&
          [VehicleRentalState.RESERVED, VehicleRentalState.IN_USE, VehicleRentalState.PAUSED].includes(r.state)
      );
      if (activeStudentRental) {
        throw new Error(
          `Reservation conflict: Student [${user.name}] already has an active shared-vehicle rental (${activeStudentRental.id}).`
        );
      }

      const blocks = Math.max(1, Math.ceil(Number(plannedDurationMins) / 30));
      const estimatedCost = blocks * vehicle.ratePer30Min;
      if (!user.canAfford(estimatedCost)) {
        throw new Error(
          `Insufficient wallet balance (${user.walletBalance.toLocaleString()} VND) for rental (${estimatedCost.toLocaleString()} VND).`
        );
      }

      const originHub = this.repo.hubs.find((h) => h.id === vehicle.hubId);
      user.debit(estimatedCost);
      vehicle.setUsageState(VehicleUsageState.IN_USE);

      if (originHub) {
        if (vehicle.type === 'E-BIKE' && originHub.availableEBikes > 0) originHub.availableEBikes -= 1;
        if (vehicle.type === 'E-SCOOTER' && originHub.availableEScooters > 0) originHub.availableEScooters -= 1;
      }

      const rental = new VehicleRental({
        id: `RNT-${3000 + this.repo.vehicleRentals.length + 1}`,
        userId: user.id,
        userName: user.name,
        vehicleId: vehicle.id,
        vehicleCode: vehicle.code,
        vehicleType: vehicle.type,
        originHubId: originHub ? originHub.id : vehicle.hubId,
        originHubName: originHub ? originHub.name : 'Campus Hub',
        plannedDurationMins,
        estimatedCost,
        actualCost: estimatedCost,
        state: VehicleRentalState.RESERVED,
        unlockPin: String(Math.floor(1000 + Math.random() * 9000))
      });

      // chuyển sang đang sử dụng khi mở khóa qr
      rental.transitionTo(VehicleRentalState.IN_USE);
      this.repo.vehicleRentals.unshift(rental);

      this.repo.transactions.unshift({
        id: `TXN-${9000 + this.repo.transactions.length + 1}`,
        userId: user.id,
        type: 'RENTAL_FEE',
        description: `Thuê xe ${vehicle.code} (${plannedDurationMins} phút) từ ${rental.originHubName}`,
        amount: -estimatedCost,
        balanceAfter: user.walletBalance,
        timestamp: new Date().toISOString()
      });

      this.repo.logTrace({
        useCase: 'Reserve & Pick up vehicle',
        ruleRef: 'QR Unlock & 30% Battery Policy',
        actor: `STUDENT (${user.studentId})`,
        sequence: 'RentalUI -> VehicleRentalService.rentVehicle() -> Vehicle.setUsageState(IN_USE) -> VehicleRental.transitionTo(IN_USE)',
        entity: `VehicleRental (${rental.id})`,
        fromState: VehicleRentalState.RESERVED,
        toState: VehicleRentalState.IN_USE
      });

      return rental;
    });
  }

  // trả xe về dock: tính lại cước chênh lệch, cập nhật trạng thái và tạo yêu cầu sạc nếu pin < 30%
  returnVehicle({ rentalId, destinationHubId, finalSoc = null, actualDurationMins = null, distanceKm = null }) {
    const rental = this.repo.vehicleRentals.find((r) => r.id === rentalId);
    if (!rental) throw new Error('Rental record not found.');
    const destHub = this.repo.hubs.find((h) => h.id === destinationHubId) || this.repo.hubs[0];
    const vehicle = this.repo.vehicles.find((v) => v.id === rental.vehicleId);
    const user = this.repo.users.find((u) => u.id === rental.userId);

    const durationMins =
      actualDurationMins !== null && actualDurationMins !== undefined
        ? Number(actualDurationMins)
        : rental.plannedDurationMins;
    const km =
      distanceKm !== null && distanceKm !== undefined
        ? Number(distanceKm)
        : rental.distanceKm;
    const finalFare = this.calculateSub3DistanceDurationFare(durationMins, km);
    const fareDelta = finalFare - rental.estimatedCost;

    if (user && fareDelta > 0 && !user.canAfford(fareDelta)) {
      throw new Error(
        `Insufficient wallet balance (${user.walletBalance.toLocaleString()} VND) for final fare adjustment (${fareDelta.toLocaleString()} VND).`
      );
    }

    const prevState = rental.state;
    rental.destinationHubId = destHub.id;
    rental.destinationHubName = destHub.name;
    rental.transitionTo(VehicleRentalState.RETURNED);
    rental.transitionTo(VehicleRentalState.COMPLETED);
    rental.distanceKm = Math.max(0, Number(km) || 0);
    rental.actualCost = finalFare;

    if (user && fareDelta > 0) {
      user.debit(fareDelta);
      this.repo.transactions.unshift({
        id: `TXN-${9000 + this.repo.transactions.length + 1}`,
        userId: user.id,
        type: 'RENTAL_ADJUSTMENT',
        description: `Bù cước trả xe ${rental.vehicleCode} (${Math.max(1, Math.ceil(Number(durationMins) || 1))} phút, ${rental.distanceKm} km)`,
        amount: -fareDelta,
        balanceAfter: user.walletBalance,
        timestamp: new Date().toISOString()
      });
    } else if (user && fareDelta < 0) {
      const refundAmount = Math.abs(fareDelta);
      user.credit(refundAmount);
      this.repo.transactions.unshift({
        id: `TXN-${9000 + this.repo.transactions.length + 1}`,
        userId: user.id,
        type: 'REFUND',
        description: `Hoàn cước chênh lệch trả xe ${rental.vehicleCode} (${Math.max(1, Math.ceil(Number(durationMins) || 1))} phút, ${rental.distanceKm} km)`,
        amount: refundAmount,
        balanceAfter: user.walletBalance,
        timestamp: new Date().toISOString()
      });
    }

    if (vehicle) {
      vehicle.setUsageState(VehicleUsageState.AVAILABLE);
      vehicle.hubId = destHub.id;
      const nextSoc = finalSoc !== null ? Number(finalSoc) : Math.max(20, vehicle.soc - 8);
      if (this.sensorAdapter) {
        this.sensorAdapter.ingestVehicleBatteryTelemetry({ vehicleId: vehicle.id, soc: nextSoc });
      } else {
        vehicle.soc = nextSoc;
      }
    }

    if (rental.vehicleType === 'E-BIKE') destHub.availableEBikes += 1;
    else destHub.availableEScooters += 1;

    this.repo.logTrace({
      useCase: 'Return vehicle',
      ruleRef: 'Dock Return, Distance/Duration Fare & Low-Battery Check',
      actor: `STUDENT (${rental.userName})`,
      sequence: 'DockSensor -> VehicleRentalService.returnVehicle() -> FareSettlement -> VehicleRental[IN_USE -> RETURNED -> COMPLETED]',
      entity: `VehicleRental (${rental.id})`,
      fromState: prevState,
      toState: rental.state
    });

    return rental;
  }
}
class RedistributionService {
  constructor(repo, lockManager = new LockManager()) {
    this.repo = repo;
    this.lockManager = lockManager;
  }

  getOpenTaskStates() {
    return [
      RedistributionTaskState.CREATED,
      RedistributionTaskState.PENDING,
      RedistributionTaskState.ASSIGNED,
      RedistributionTaskState.PICKING_UP,
      RedistributionTaskState.IN_TRANSIT,
      RedistributionTaskState.DROPPING_OFF
    ];
  }

  // lọc số xe đủ điều kiện điều chuyển (rảnh, hoạt động tốt, pin >= 30%, không có lịch đặt trong 60p tới)
  getEligibleVehicleCount(sourceHubId, vehicleType) {
    const sourceHub = this.repo.hubs.find((h) => h.id === sourceHubId);
    if (!sourceHub) return 0;
    const totalAvailableOfType =
      vehicleType === 'E-BIKE' ? sourceHub.availableEBikes : sourceHub.availableEScooters;

    const explicitAtHub = this.repo.vehicles.filter((v) => v.hubId === sourceHubId && v.type === vehicleType);
    const ineligibleExplicitCount = explicitAtHub.filter(
      (v) => !v.isReservable(30) || v.nextReservationWithin60Min
    ).length;

    return Math.max(0, totalAvailableOfType - ineligibleExplicitCount);
  }

  // tạo lệnh điều phối xe giữa hai hub, kiểm tra tồn kho tối thiểu, tuyến đường <= 20p, tải nhân viên và chỗ trống ở hub đích
  createTask({
    sourceHubId,
    targetHubId,
    vehicleType,
    quantity,
    priority = 'HIGH',
    reason,
    assignedStaffId = null,
    routeOpen = null,
    travelTimeMinutes = null,
    createdAt = new Date().toISOString(),
    acceptDeadline = null,
    startInPending = false
  }) {
    if (sourceHubId === targetHubId) {
      throw new Error('Source Hub and Target Hub must be different.');
    }
    const sourceHub = this.repo.hubs.find((h) => h.id === sourceHubId);
    const targetHub = this.repo.hubs.find((h) => h.id === targetHubId);
    if (!sourceHub || !targetHub) throw new Error('Invalid source or target hub.');

    const qty = Number(quantity);
    if (isNaN(qty) || qty <= 0) throw new Error('Quantity must be at least 1 vehicle.');

    return this.lockManager.withLocks([`hub-fleet:${sourceHub.id}`, `hub-fleet:${targetHub.id}`], () => {
      // tuyến đường phải đang mở và thời gian di chuyển <= 20 phút
      const isRouteOpen =
        routeOpen !== null ? Boolean(routeOpen) : Boolean(sourceHub.routeOpen && targetHub.routeOpen);
      if (!isRouteOpen) {
        throw new Error(`Route unavailable: Transfer route from [${sourceHub.name}] to [${targetHub.name}] is closed.`);
      }

      const resolvedTravelMinutes =
        travelTimeMinutes !== null
          ? Number(travelTimeMinutes)
          : Number(sourceHub.travelTimesMinutes?.[targetHub.id] ?? 15);
      if (resolvedTravelMinutes > 20) {
        throw new Error(
          `Route travel time exceeded: Travel time (${resolvedTravelMinutes} min) between ${sourceHub.code} and ${targetHub.code} exceeds 20-minute maximum.`
        );
      }

      const availableAtSource =
        vehicleType === 'E-BIKE' ? sourceHub.availableEBikes : sourceHub.availableEScooters;
      if (availableAtSource < qty) {
        throw new Error(
          `Source hub [${sourceHub.name}] only has ${availableAtSource} ${vehicleType} available (Requested: ${qty}).`
        );
      }

      // kiểm tra số lượng xe đủ tiêu chuẩn ở hub nguồn
      const eligibleCount = this.getEligibleVehicleCount(sourceHub.id, vehicleType);
      if (eligibleCount < qty) {
        throw new Error(
          `Insufficient eligible vehicles: Only ${eligibleCount} ${vehicleType} at [${sourceHub.name}] satisfy (Available, Operational, SoC >= 30%, no booking within 60m).`
        );
      }

      // không được rút xe làm hub nguồn tụt dưới mức tồn tối thiểu
      const minStock = sourceHub.minSourceStock;
      if (sourceHub.totalSharedVehicles - qty < minStock || availableAtSource - qty < Math.min(minStock, 3)) {
        throw new Error(
          `Minimum stock protection: Transferring ${qty} ${vehicleType} would drop [${sourceHub.name}] below its minimum required stock (${minStock}).`
        );
      }

      // kiểm tra hub đích còn đủ dock trống không
      if (targetHub.availableVehicleDockBays < qty) {
        throw new Error(
          `Destination capacity guard: Target hub [${targetHub.name}] only has ${targetHub.availableVehicleDockBays} free dock bays (Requested: ${qty}).`
        );
      }

      // mỗi nhân viên chỉ nhận tối đa 3 lệnh đang mở cùng lúc
      const staff = assignedStaffId
        ? this.repo.users.find((u) => u.id === assignedStaffId)
        : this.repo.users.find((u) => u.role === UserRole.FIELD_STAFF);
      const staffId = staff ? staff.id : 'USR-STF-01';
      const staffName = staff ? staff.name : 'Lê Hoàng C';

      const openStates = this.getOpenTaskStates();
      const openTasksForStaff = this.repo.redistributionTasks.filter(
        (t) => t.assignedStaffId === staffId && openStates.includes(t.state)
      );
      if (openTasksForStaff.length >= 3) {
        throw new Error(
          `Field Staff workload limit reached: ${staffName} already holds ${openTasksForStaff.length} open redistribution orders (maximum 3).`
        );
      }

      const eligibleExplicitVehicles = this.repo.vehicles
        .filter((v) => v.hubId === sourceHub.id && v.type === vehicleType && v.isReservable(30) && !v.nextReservationWithin60Min)
        .slice(0, qty);
      const heldVehicleIds = eligibleExplicitVehicles.map((v) => v.id);
      const heldSlotCodes = Array.from({ length: qty }, (_, i) => `${targetHub.code}-TR-${i + 1}`);

      const task = new RedistributionTask({
        id: `RDS-${4000 + this.repo.redistributionTasks.length + 1}`,
        sourceHubId: sourceHub.id,
        sourceHubName: sourceHub.name,
        targetHubId: targetHub.id,
        targetHubName: targetHub.name,
        vehicleType,
        quantity: qty,
        priority,
        assignedStaffId: staffId,
        assignedStaffName: staffName,
        state: startInPending ? RedistributionTaskState.PENDING : RedistributionTaskState.CREATED,
        reason: reason || 'Operator triggered rebalancing dispatch',
        createdAt,
        acceptDeadline,
        routeOpen: isRouteOpen,
        travelTimeMinutes: resolvedTravelMinutes,
        heldVehicleIds,
        heldSlotCodes
      });

      if (!startInPending) {
        task.transitionTo(RedistributionTaskState.ASSIGNED);
      }
      this.repo.redistributionTasks.unshift(task);

      this.repo.logTrace({
        useCase: 'Redistribute vehicles',
        ruleRef: 'Minimum Stock, Eligibility, Route <= 20m & Capacity Guard',
        actor: 'OPERATOR (2190438)',
        sequence: `DispatchConsole -> RedistributionService.createTask() [MinStock=${minStock}, Route=${resolvedTravelMinutes}m] -> RedistributionTask[${task.state}]`,
        entity: `RedistributionTask (${task.id})`,
        fromState: RedistributionTaskState.CREATED,
        toState: task.state
      });

      return task;
    });
  }

  // cập nhật tiến độ lệnh điều phối (assigned -> in_transit -> completed)
  advanceTaskState(taskId) {
    const task = this.repo.redistributionTasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Redistribution task not found.');
    const sourceHub = this.repo.hubs.find((h) => h.id === task.sourceHubId);
    const targetHub = this.repo.hubs.find((h) => h.id === task.targetHubId);
    const prevState = task.state;

    if (task.state === RedistributionTaskState.CREATED || task.state === RedistributionTaskState.PENDING) {
      task.acceptedAt = new Date().toISOString();
      task.transitionTo(RedistributionTaskState.ASSIGNED);
    } else if (task.state === RedistributionTaskState.ASSIGNED || task.state === RedistributionTaskState.PICKING_UP) {
      // pick up vehicles from source hub
      if (!task.acceptedAt) task.acceptedAt = new Date().toISOString();
      if (sourceHub && prevState === RedistributionTaskState.ASSIGNED) {
        if (task.vehicleType === 'E-BIKE') {
          sourceHub.availableEBikes = Math.max(0, sourceHub.availableEBikes - task.quantity);
        } else {
          sourceHub.availableEScooters = Math.max(0, sourceHub.availableEScooters - task.quantity);
        }
      }
      task.heldVehicleIds.forEach((vId) => {
        const v = this.repo.vehicles.find((veh) => veh.id === vId);
        if (v && v.usageState === VehicleUsageState.AVAILABLE) {
          v.setUsageState(VehicleUsageState.IN_TRANSIT);
        }
      });
      task.transitionTo(RedistributionTaskState.IN_TRANSIT);
    } else if (task.state === RedistributionTaskState.IN_TRANSIT || task.state === RedistributionTaskState.DROPPING_OFF) {
      // drop off vehicles at target hub
      if (targetHub) {
        if (task.vehicleType === 'E-BIKE') {
          targetHub.availableEBikes += task.quantity;
        } else {
          targetHub.availableEScooters += task.quantity;
        }
        if (targetHub.totalSharedVehicles >= 6 && targetHub.status !== 'ONLINE') {
          targetHub.status = 'ONLINE';
        }
      }
      task.heldVehicleIds.forEach((vId) => {
        const v = this.repo.vehicles.find((veh) => veh.id === vId);
        if (v) {
          v.hubId = task.targetHubId;
          if (v.usageState === VehicleUsageState.IN_TRANSIT) {
            v.setUsageState(VehicleUsageState.AVAILABLE);
          }
        }
      });
      task.deliveredQuantity = task.quantity;
      task.failedQuantity = 0;
      task.heldSlotCodes = [];
      task.transitionTo(RedistributionTaskState.COMPLETED);
    } else {
      throw new Error(`Task ${task.id} is already in terminal state [${task.state}].`);
    }

    this.repo.logTrace({
      useCase: 'Perform distribution task',
      ruleRef: 'Fleet Dispatch Execution',
      actor: `FIELD_STAFF (${task.assignedStaffName})`,
      sequence: `StaffDispatchUI -> RedistributionService.advanceTaskState() -> RedistributionTask.transitionTo(${task.state})`,
      entity: `RedistributionTask (${task.id})`,
      fromState: prevState,
      toState: task.state
    });

    return task;
  }

  // hoàn thành một phần nếu chỉ giao được một số xe sang hub đích
  completeTaskPartially(taskId, { deliveredQuantity, failureReason = 'Vehicle fault / destination slot blocked during drop-off' }) {
    const task = this.repo.redistributionTasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Redistribution task not found.');
    const delivered = Number(deliveredQuantity);
    if (isNaN(delivered) || delivered <= 0 || delivered >= task.quantity) {
      throw new Error(`Partial completion requires 0 < deliveredQuantity < ${task.quantity}.`);
    }

    const sourceHub = this.repo.hubs.find((h) => h.id === task.sourceHubId);
    const targetHub = this.repo.hubs.find((h) => h.id === task.targetHubId);
    const prevState = task.state;

    if (task.state === RedistributionTaskState.ASSIGNED || task.state === RedistributionTaskState.PICKING_UP) {
      if (sourceHub && task.state === RedistributionTaskState.ASSIGNED) {
        if (task.vehicleType === 'E-BIKE') {
          sourceHub.availableEBikes = Math.max(0, sourceHub.availableEBikes - task.quantity);
        } else {
          sourceHub.availableEScooters = Math.max(0, sourceHub.availableEScooters - task.quantity);
        }
      }
      task.transitionTo(RedistributionTaskState.IN_TRANSIT);
    }

    const undelivered = task.quantity - delivered;
    if (targetHub) {
      if (task.vehicleType === 'E-BIKE') targetHub.availableEBikes += delivered;
      else targetHub.availableEScooters += delivered;
    }
    if (sourceHub && undelivered > 0) {
      if (task.vehicleType === 'E-BIKE') sourceHub.availableEBikes += undelivered;
      else sourceHub.availableEScooters += undelivered;
    }

    task.deliveredQuantity = delivered;
    task.failedQuantity = undelivered;
    task.failureReason = failureReason;
    task.heldSlotCodes = [];
    task.heldVehicleIds.forEach((vId, idx) => {
      const v = this.repo.vehicles.find((veh) => veh.id === vId);
      if (v) {
        if (idx < delivered) v.hubId = task.targetHubId;
        if (v.usageState === VehicleUsageState.IN_TRANSIT) {
          v.setUsageState(VehicleUsageState.AVAILABLE);
        }
      }
    });

    task.transitionTo(RedistributionTaskState.PARTIALLY_COMPLETED);

    this.repo.logTrace({
      useCase: 'Perform distribution task (Partial Completion)',
      ruleRef: 'Partial Dispatch Exception Recovery',
      actor: `FIELD_STAFF (${task.assignedStaffName})`,
      sequence: `RedistributionService.completeTaskPartially(${delivered}/${task.quantity}) -> RedistributionTask[${prevState} -> PARTIALLY_COMPLETED]`,
      entity: `RedistributionTask (${task.id})`,
      fromState: prevState,
      toState: task.state
    });

    return task;
  }

  // xử lý khi chuyến điều chuyển thất bại, trả lại xe và giải phóng chỗ đã giữ
  failTask(taskId, failureReason = 'Carrier vehicle or route failure') {
    const task = this.repo.redistributionTasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Redistribution task not found.');
    const sourceHub = this.repo.hubs.find((h) => h.id === task.sourceHubId);
    const prevState = task.state;

    if (
      (prevState === RedistributionTaskState.IN_TRANSIT || prevState === RedistributionTaskState.DROPPING_OFF) &&
      sourceHub
    ) {
      if (task.vehicleType === 'E-BIKE') sourceHub.availableEBikes += task.quantity;
      else sourceHub.availableEScooters += task.quantity;
    }

    task.heldVehicleIds.forEach((vId) => {
      const v = this.repo.vehicles.find((veh) => veh.id === vId);
      if (v && v.usageState === VehicleUsageState.IN_TRANSIT) {
        v.setUsageState(VehicleUsageState.AVAILABLE);
      }
    });
    task.heldSlotCodes = [];
    task.failedQuantity = task.quantity;
    task.failureReason = failureReason;
    task.transitionTo(RedistributionTaskState.FAILED);

    this.repo.logTrace({
      useCase: 'Perform distribution task (Failed)',
      ruleRef: 'Dispatch Failure Resource Release',
      actor: `FIELD_STAFF (${task.assignedStaffName})`,
      sequence: `RedistributionService.failTask() -> ReleaseHeldResources -> RedistributionTask[${prevState} -> FAILED]`,
      entity: `RedistributionTask (${task.id})`,
      fromState: prevState,
      toState: task.state
    });

    return task;
  }

  cancelTask(taskId, reason = 'Cancelled by Operator') {
    const task = this.repo.redistributionTasks.find((t) => t.id === taskId);
    if (!task) throw new Error('Redistribution task not found.');
    const sourceHub = this.repo.hubs.find((h) => h.id === task.sourceHubId);
    const prevState = task.state;

    if (prevState === RedistributionTaskState.IN_TRANSIT && sourceHub) {
      if (task.vehicleType === 'E-BIKE') sourceHub.availableEBikes += task.quantity;
      else sourceHub.availableEScooters += task.quantity;
    }

    task.heldVehicleIds.forEach((vId) => {
      const v = this.repo.vehicles.find((veh) => veh.id === vId);
      if (v && v.usageState === VehicleUsageState.IN_TRANSIT) {
        v.setUsageState(VehicleUsageState.AVAILABLE);
      }
    });
    task.heldSlotCodes = [];
    task.failureReason = reason;
    task.transitionTo(RedistributionTaskState.CANCELLED);

    this.repo.logTrace({
      useCase: 'Cancel Redistribution Order',
      ruleRef: 'Dispatch Cancellation Release',
      actor: 'OPERATOR (2190438)',
      sequence: `RedistributionService.cancelTask() -> ReleaseHeldResources -> RedistributionTask[${prevState} -> CANCELLED]`,
      entity: `RedistributionTask (${task.id})`,
      fromState: prevState,
      toState: task.state
    });

    return task;
  }

  // lệnh chưa được nhân viên nhận sau 30 phút sẽ hết hạn và nhả xe lại cho hub
  expireUnacceptedTasks(now = new Date()) {
    const nowMs = new Date(now).getTime();
    const expiredTasks = [];

    for (const task of this.repo.redistributionTasks) {
      if (
        [RedistributionTaskState.CREATED, RedistributionTaskState.PENDING, RedistributionTaskState.ASSIGNED].includes(task.state) &&
        !task.acceptedAt &&
        task.acceptDeadline &&
        new Date(task.acceptDeadline).getTime() < nowMs
      ) {
        const prevState = task.state;
        task.heldSlotCodes = [];
        task.heldVehicleIds.forEach((vId) => {
          const v = this.repo.vehicles.find((veh) => veh.id === vId);
          if (v && v.usageState !== VehicleUsageState.AVAILABLE) {
            v.setUsageState(VehicleUsageState.AVAILABLE);
          }
        });
        task.failureReason = 'Expired after 30 minutes without Field Staff acceptance';
        task.transitionTo(RedistributionTaskState.EXPIRED);

        this.repo.logTrace({
          useCase: 'Expire Unaccepted Redistribution Order',
          ruleRef: '30-Minute Dispatch Accept Deadline',
          actor: 'SYSTEM_DISPATCH_TIMER',
          sequence: `RedistributionService.expireUnacceptedTasks() -> Unaccepted > 30m -> RedistributionTask[${prevState} -> EXPIRED]`,
          entity: `RedistributionTask (${task.id})`,
          fromState: prevState,
          toState: task.state
        });

        expiredTasks.push(task);
      }
    }

    return expiredTasks;
  }

  // báo cáo sự cố kỹ thuật (tạm ngưng xe hoặc trụ sạc bị lỗi ngay lập tức)
  reportMaintenance({ hubId, assetCode, issueType, severity, description, reportedBy, blockingFault = true }) {
    const hub = this.repo.hubs.find((h) => h.id === hubId);
    if (!hub) throw new Error('Hub not found.');
    if (!assetCode || !description) {
      throw new Error('Asset code and fault description are required.');
    }
    const cleanCode = assetCode.trim().toUpperCase();

    // khóa xe hoặc trụ sạc gặp lỗi nghiêm trọng để không cho đặt mới
    const matchedVehicle = this.repo.vehicles.find(
      (v) => v.code.toUpperCase() === cleanCode || v.id.toUpperCase() === cleanCode
    );
    if (matchedVehicle && blockingFault && matchedVehicle.technicalState === VehicleTechnicalState.OPERATIONAL) {
      matchedVehicle.setTechnicalState(VehicleTechnicalState.SUSPENDED);
    }
    if (hub.chargerStates[cleanCode] && blockingFault) {
      hub.chargerStates[cleanCode] = 'OUT_OF_SERVICE';
    }

    const ticket = {
      id: `MNT-${5000 + this.repo.maintenanceTickets.length + 1}`,
      hubId: hub.id,
      hubName: hub.name,
      assetCode: cleanCode,
      issueType,
      severity,
      reportedBy: reportedBy || 'Lê Hoàng C (2275041)',
      description: description.trim(),
      status: 'OPEN',
      repairResult: null,
      sensorNormal: false,
      createdAt: new Date().toISOString()
    };
    this.repo.maintenanceTickets.unshift(ticket);
    this.repo.logTrace({
      useCase: 'Report incident',
      ruleRef: 'Blocking Fault Suspension',
      actor: 'FIELD_STAFF (2275041)',
      sequence: `MaintenanceUI -> RedistributionService.reportMaintenance(${cleanCode}) -> MaintenanceTicket[OPEN]${
        matchedVehicle ? ' -> VehicleTechnical[SUSPENDED]' : ''
      }`,
      entity: `MaintenanceTicket (${ticket.id})`,
      fromState: 'NEW',
      toState: 'OPEN'
    });
    return ticket;
  }
}
class HubMonitoringService {
  constructor(repo, redistributionService = null, chargingService = null) {
    this.repo = repo;
    this.redistributionService = redistributionService;
    this.chargingService = chargingService;
    this.simulationSnapshots = [];
  }

  // cập nhật nhịp telemetry định kỳ, ưu tiên cảnh báo quá tải (>= 90%) trước cảnh báo thiếu xe
  simulateTelemetryTick() {
    const nowIso = new Date().toISOString();
    this.repo.hubs.forEach((hub) => {
      const deltaTemp = (Math.random() - 0.48) * 0.6;
      hub.temperatureC = Number(Math.min(39.5, Math.max(28.0, hub.temperatureC + deltaTemp)).toFixed(1));
      hub.lastTelemetryAt = nowIso;
      if (hub.occupancyRatio >= 90) {
        hub.status = 'CONGESTED';
      } else if (hub.fleetFillRatio <= 20) {
        hub.status = 'LOW_FLEET';
      } else {
        hub.status = 'ONLINE';
      }
    });
    return this.repo.hubs;
  }

  acknowledgeAlert(alertId) {
    const alert = this.repo.alerts.find((a) => a.id === alertId);
    if (!alert) throw new Error('Alert not found.');
    alert.acknowledged = true;
    this.repo.logTrace({
      useCase: 'Handle incident (Acknowledge Alert)',
      ruleRef: 'Alert Triage',
      actor: 'OPERATOR (2190438)',
      sequence: 'AlertCenterUI -> HubMonitoringService.acknowledgeAlert() -> SystemAlert[ACKNOWLEDGED]',
      entity: `SystemAlert (${alert.id})`,
      fromState: 'UNACKNOWLEDGED',
      toState: 'ACKNOWLEDGED'
    });
    return alert;
  }

  // chỉ cho thiết bị hoạt động lại khi kết quả sửa chữa là pass và cảm biến bình thường
  resolveMaintenanceTicket(ticketId, { repairResult = 'PASS', sensorNormal = true } = {}) {
    const ticket = this.repo.maintenanceTickets.find((t) => t.id === ticketId);
    if (!ticket) throw new Error('Maintenance ticket not found.');

    const normalizedResult = String(repairResult || 'PASS').toUpperCase();
    if (normalizedResult !== 'PASS' || !sensorNormal) {
      throw new Error(
        `Cannot return resource [${ticket.assetCode}] to service: Requires repairResult="PASS" and normal sensor reading.`
      );
    }

    ticket.status = 'RESOLVED';
    ticket.repairResult = 'PASS';
    ticket.sensorNormal = true;

    const matchedVehicle = this.repo.vehicles.find(
      (v) => v.code.toUpperCase() === ticket.assetCode.toUpperCase() || v.id.toUpperCase() === ticket.assetCode.toUpperCase()
    );
    if (matchedVehicle && matchedVehicle.technicalState !== VehicleTechnicalState.OPERATIONAL) {
      matchedVehicle.setTechnicalState(VehicleTechnicalState.OPERATIONAL);
    }

    const hub = this.repo.hubs.find((h) => h.id === ticket.hubId);
    if (hub && hub.chargerStates[ticket.assetCode]) {
      hub.chargerStates[ticket.assetCode] = 'AVAILABLE';
    }

    this.repo.logTrace({
      useCase: 'Perform repair task',
      ruleRef: 'Repair Pass & Sensor Verification',
      actor: 'OPERATOR (2190438)',
      sequence: `AlertCenterUI -> HubMonitoringService.resolveMaintenanceTicket(result=PASS, sensor=NORMAL) -> MaintenanceTicket[RESOLVED]`,
      entity: `MaintenanceTicket (${ticket.id})`,
      fromState: 'OPEN',
      toState: 'RESOLVED'
    });
    return ticket;
  }

  // chạy mô phỏng what-if trên bản sao dữ liệu, không đụng vào trạng thái thật
  runWhatIfSimulation({ demandSurgeMultiplier = 1.35, targetHubId = 'HUB-LTK-B4', createdAt = new Date().toISOString() } = {}) {
    const hubSnapshots = this.repo.hubs.map((h) => ({
      id: h.id,
      code: h.code,
      name: h.name,
      availableEBikes: h.availableEBikes,
      availableEScooters: h.availableEScooters,
      totalSharedVehicles: h.totalSharedVehicles,
      vehicleCapacity: h.vehicleCapacity,
      minSourceStock: h.minSourceStock,
      ProjectedDemand30Min: Math.ceil(h.expectedDemand30Min * Number(demandSurgeMultiplier))
    }));

    const targetSnap = hubSnapshots.find((h) => h.id === targetHubId) || hubSnapshots[1];
    const donorSnap =
      hubSnapshots
        .filter((h) => h.id !== targetSnap.id && h.availableEBikes - h.minSourceStock >= 2)
        .sort((a, b) => b.availableEBikes - a.availableEBikes)[0] || hubSnapshots[0];

    const targetFreeDocks = Math.max(0, targetSnap.vehicleCapacity - targetSnap.totalSharedVehicles);
    const projectedGap = Math.max(1, targetSnap.ProjectedDemand30Min - targetSnap.availableEBikes);
    const donorSurplus = Math.max(1, donorSnap.availableEBikes - donorSnap.minSourceStock);
    const recommendedQty = Math.max(1, Math.min(6, projectedGap, donorSurplus, Math.max(1, targetFreeDocks)));
    const snapshot = {
      id: `SIM-${7000 + this.simulationSnapshots.length + 1}`,
      createdAt,
      demandSurgeMultiplier: Number(demandSurgeMultiplier),
      targetCode: targetSnap.code,
      targetName: targetSnap.name,
      donorCode: donorSnap.code,
      donorName: donorSnap.name,
      projectedDemand30Min: targetSnap.ProjectedDemand30Min,
      targetCurrentBikes: targetSnap.availableEBikes,
      targetFreeDocks,
      baselineTotalVehicles: this.repo.hubs.reduce((s, h) => s + h.totalSharedVehicles, 0),
      hubSnapshots,
      recommendation: {
        actionType: 'REDISTRIBUTE',
        sourceHubId: donorSnap.id,
        targetHubId: targetSnap.id,
        vehicleType: 'E-BIKE',
        quantity: recommendedQty,
        reason: `Surge ${demandSurgeMultiplier}x at ${targetSnap.code} (forecast ${targetSnap.ProjectedDemand30Min} rides vs ${targetSnap.availableEBikes} bikes): move ${recommendedQty} E-Bikes from ${donorSnap.code} to ${targetSnap.code}`
      },
      applied: false
    };

    this.simulationSnapshots.unshift(snapshot);
    this.repo.logTrace({
      useCase: 'Run what-if simulation',
      ruleRef: 'Isolated Snapshot Simulation',
      actor: 'OPERATOR (2190438)',
      sequence: `HubMonitoringService.runWhatIfSimulation() -> IsolatedSnapshotCopy -> Recommendation(${snapshot.id})`,
      entity: `SimulationSnapshot (${snapshot.id})`,
      fromState: 'LIVE_READONLY',
      toState: 'RECOMMENDATION_READY'
    });

    return snapshot;
  }

  // kiểm tra snapshot còn mới (<= 30p) và độ lệch số xe <= 10% rồi mới áp dụng điều phối
  applyCoordinationRecommendation(snapshotId, now = new Date()) {
    const snap = this.simulationSnapshots.find((s) => s.id === snapshotId);
    if (!snap) throw new Error('Simulation snapshot not found.');

    const ageMinutes = (new Date(now).getTime() - new Date(snap.createdAt).getTime()) / (1000 * 60);
    if (ageMinutes > 30) {
      throw new Error(`Simulation snapshot expired: Age (${ageMinutes.toFixed(1)} min) exceeds 30-minute limit.`);
    }

    const currentTotalVehicles = this.repo.hubs.reduce((s, h) => s + h.totalSharedVehicles, 0);
    const driftRatio =
      snap.baselineTotalVehicles > 0
        ? Math.abs(currentTotalVehicles - snap.baselineTotalVehicles) / snap.baselineTotalVehicles
        : 0;
    if (driftRatio > 0.1) {
      throw new Error(
        `Simulation snapshot stale: Fleet count drifted by ${(driftRatio * 100).toFixed(1)}% (> 10% limit).`
      );
    }

    if (!this.redistributionService) {
      throw new Error('RedistributionService is required to apply coordination recommendation.');
    }

    const rec = snap.recommendation;
    const createdTask = this.redistributionService.createTask({
      sourceHubId: rec.sourceHubId,
      targetHubId: rec.targetHubId,
      vehicleType: rec.vehicleType,
      quantity: rec.quantity,
      priority: 'URGENT',
      reason: `[Applied ${snap.id}] ${rec.reason}`
    });
    snap.applied = true;

    this.repo.logTrace({
      useCase: 'Apply coordination recommendation',
      ruleRef: 'Snapshot Freshness & Drift Check',
      actor: 'OPERATOR (2190438)',
      sequence: `HubMonitoringService.applyCoordinationRecommendation(${snap.id}) [Age<=30m, Drift<=10%] -> DispatchOrder(${createdTask.id})`,
      entity: `SimulationSnapshot (${snap.id})`,
      fromState: 'RECOMMENDATION_READY',
      toState: 'APPLIED'
    });

    return { snapshot: snap, task: createdTask };
  }

  updateTariffPolicy(newPolicy) {
    const nextValues = {
      parkingPerHourVnd: Number(newPolicy.parkingPerHourVnd ?? this.repo.tariffPolicy.parkingPerHourVnd),
      chargingPerKwhOffPeakVnd: Number(newPolicy.chargingPerKwhOffPeakVnd ?? this.repo.tariffPolicy.chargingPerKwhOffPeakVnd),
      chargingPerKwhPeakVnd: Number(newPolicy.chargingPerKwhPeakVnd ?? this.repo.tariffPolicy.chargingPerKwhPeakVnd),
      eBikePer30MinVnd: Number(newPolicy.eBikePer30MinVnd ?? this.repo.tariffPolicy.eBikePer30MinVnd),
      eScooterPer30MinVnd: Number(newPolicy.eScooterPer30MinVnd ?? this.repo.tariffPolicy.eScooterPer30MinVnd)
    };

    for (const [key, val] of Object.entries(nextValues)) {
      if (!Number.isFinite(val) || val <= 0) {
        throw new Error(`Invalid tariff rate for ${key}: must be a positive number.`);
      }
    }

    Object.assign(this.repo.tariffPolicy, nextValues);

    // sync updated rates to all shared vehicles
    this.repo.vehicles.forEach((v) => {
      if (v.type === 'E-BIKE') {
        v.ratePer30Min = this.repo.tariffPolicy.eBikePer30MinVnd;
      } else if (v.type === 'E-SCOOTER') {
        v.ratePer30Min = this.repo.tariffPolicy.eScooterPer30MinVnd;
      }
    });

    this.repo.logTrace({
      useCase: 'Manage Hubs, vehicles, charging points (Tariff Policy)',
      ruleRef: 'Tariff Policy Synchronization',
      actor: 'OPERATOR (2190438)',
      sequence: 'TariffUI -> HubMonitoringService.updateTariffPolicy() -> TariffPolicyRepo.save() -> SharedVehicle.syncRates()',
      entity: 'TariffPolicy (GLOBAL)',
      fromState: 'PREV_TARIFF',
      toState: `PK:${this.repo.tariffPolicy.parkingPerHourVnd}/CHG:${this.repo.tariffPolicy.chargingPerKwhOffPeakVnd}`
    });
    return this.repo.tariffPolicy;
  }

  submitStudentReport({ userId, hubId, assetCode, description }) {
    const user = this.repo.users.find((u) => u.id === userId);
    if (!user) throw new Error('User not found.');
    const hub = this.repo.hubs.find((h) => h.id === hubId);
    if (!hub) throw new Error('Hub not found.');
    const cleanCode = String(assetCode || '').trim().toUpperCase();
    const cleanDesc = String(description || '').trim();
    if (!cleanCode || !cleanDesc) {
      throw new Error('Asset code and issue description are required.');
    }

    const ticket = {
      id: `MNT-${5000 + this.repo.maintenanceTickets.length + 1}`,
      hubId: hub.id,
      hubName: hub.name,
      assetCode: cleanCode,
      issueType: 'STUDENT_REPORT',
      severity: 'MEDIUM',
      reportedBy: `${user.name} (${user.studentId})`,
      description: cleanDesc,
      status: 'OPEN',
      repairResult: null,
      sensorNormal: false,
      createdAt: new Date().toISOString()
    };
    this.repo.maintenanceTickets.unshift(ticket);

    this.repo.logTrace({
      useCase: 'Report hub or vehicle issue',
      ruleRef: 'Commuter Issue Triage Queue',
      actor: `STUDENT (${user.studentId})`,
      sequence: `StudentIssueUI -> HubMonitoringService.submitStudentReport(${cleanCode}) -> MaintenanceTicket[OPEN]`,
      entity: `MaintenanceTicket (${ticket.id})`,
      fromState: 'NEW',
      toState: 'OPEN'
    });
    return ticket;
  }
}


// src/controllers/appcontroller.js
// điều phối ui với các service nghiệp vụ và bộ giả lập cảm biến
class AppController {
  constructor() {
    this.repo = new InMemoryRepository();
    this.lockManager = new LockManager();
    this.authService = new AuthUserService(this.repo);
    this.chargingService = new SmartChargingSchedulerService(this.repo, this.lockManager);
    this.sensorAdapter = new SimulatedIoTSensorAdapter(this.repo, this.chargingService);
    this.parkingService = new ParkingReservationService(
      this.repo,
      this.lockManager,
      this.chargingService,
      this.sensorAdapter
    );
    this.rentalService = new VehicleRentalService(this.repo, this.lockManager, this.sensorAdapter);
    this.redistributionService = new RedistributionService(this.repo, this.lockManager);
    this.monitoringService = new HubMonitoringService(
      this.repo,
      this.redistributionService,
      this.chargingService
    );
  }

  getStateSnapshot() {
    return {
      currentUser: this.authService.getCurrentUser(),
      users: this.repo.users,
      hubs: this.repo.hubs,
      parkingReservations: this.repo.parkingReservations,
      chargingRequests: this.repo.chargingRequests,
      vehicles: this.repo.vehicles,
      vehicleRentals: this.repo.vehicleRentals,
      redistributionTasks: this.repo.redistributionTasks,
      maintenanceTickets: this.repo.maintenanceTickets,
      alerts: this.repo.alerts,
      tariffPolicy: this.repo.tariffPolicy,
      transactions: this.repo.transactions,
      umlTraceLog: this.repo.umlTraceLog,
      simulationSnapshots: this.monitoringService.simulationSnapshots
    };
  }
}


// src/ui/appview.js
// quản lý giao diện và render các màn hình chính (scr-01 đến scr-18)
const SCREENS = [
  // màn hình sinh viên (scr-01 đến scr-08)
  { id: 'SCR-01', role: 'STUDENT', title: 'Profile', navLabel: 'Profile', subtitle: 'Account details & campus setting' },
  { id: 'SCR-02', role: 'STUDENT', title: 'Campus Hubs', navLabel: 'Campus Hubs', subtitle: 'Live parking, bikes & chargers' },
  { id: 'SCR-03', role: 'STUDENT', title: 'Book Parking', navLabel: 'Book Parking', subtitle: 'Reserve a slot before arriving' },
  { id: 'SCR-04', role: 'STUDENT', title: 'Gate Passes', navLabel: 'Gate Passes', subtitle: 'QR passes for gate check-in & check-out' },
  { id: 'SCR-05', role: 'STUDENT', title: 'Book Charger', navLabel: 'Book Charger', subtitle: 'Schedule EV charging before departure' },
  { id: 'SCR-06', role: 'STUDENT', title: 'Charging Queue', navLabel: 'Charging Queue', subtitle: 'Active sessions & queue order' },
  { id: 'SCR-07', role: 'STUDENT', title: 'Shared Bikes', navLabel: 'Shared Bikes', subtitle: 'Rent & return e-bikes or e-scooters' },
  { id: 'SCR-08', role: 'STUDENT', title: 'BKPay Wallet', navLabel: 'Wallet', subtitle: 'Balance, top-up & transactions' },

  // màn hình nhân viên hiện trường (scr-09 đến scr-12)
  { id: 'SCR-09', role: 'FIELD_STAFF', title: 'Transfer Tasks', navLabel: 'Transfer Tasks', subtitle: 'Assigned vehicle moves between hubs' },
  { id: 'SCR-10', role: 'FIELD_STAFF', title: 'Active Transit', navLabel: 'Active Transit', subtitle: 'Pick up, drop off & check dock space' },
  { id: 'SCR-11', role: 'FIELD_STAFF', title: 'Report Fault', navLabel: 'Report Fault', subtitle: 'Log broken bikes, docks, or chargers' },
  { id: 'SCR-12', role: 'FIELD_STAFF', title: 'Stock Check', navLabel: 'Stock Check', subtitle: 'Bikes, docks & chargers at each hub' },

  // màn hình điều hành trung tâm (scr-13 đến scr-18)
  { id: 'SCR-13', role: 'OPERATOR', title: 'Hub Overview', navLabel: 'Hub Overview', subtitle: 'Live hub status & what-if simulation' },
  { id: 'SCR-14', role: 'OPERATOR', title: 'Charging Load', navLabel: 'Charging Load', subtitle: 'Balance charger power within hub limits' },
  { id: 'SCR-15', role: 'OPERATOR', title: 'Vehicle Transfers', navLabel: 'Transfers', subtitle: 'Move vehicles from full hubs to low hubs' },
  { id: 'SCR-16', role: 'OPERATOR', title: 'Alerts & Repairs', navLabel: 'Alerts & Repairs', subtitle: 'System warnings & repair tickets' },
  { id: 'SCR-17', role: 'OPERATOR', title: 'Pricing', navLabel: 'Pricing', subtitle: 'Parking, charging & rental rates' },
  { id: 'SCR-18', role: 'OPERATOR', title: 'Activity Log', navLabel: 'Activity Log', subtitle: 'Recent actions & status changes' }
];

const UI_ICONS = {
  student:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5L1.5 5.8L8 9.1L14.5 5.8L8 2.5Z"/><path d="M4 7.3V11.2C4 12.4 5.8 13.5 8 13.5C10.2 13.5 12 12.4 12 11.2V7.3"/></svg>',
  staff:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9.8 2.6a3.5 3.5 0 0 0-4.3 4.8L2.3 10.6a1.3 1.3 0 0 0 1.8 1.8l3.2-3.2a3.5 3.5 0 0 0 4.8-4.3l-1.9 1.9-1.5-.3-.3-1.5 1.9-1.9Z"/></svg>',
  operator:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h2.5l1.7-4 2.6 8 1.7-4H14"/></svg>',
  bolt:
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8.8 2L4 8.5h4l-.8 5.5L12 7.5H8L8.8 2Z"/></svg>',
  wallet:
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3.5" width="12" height="9" rx="1.8"/><path d="M10.5 8h3.5M8 6v4M6 8h4"/></svg>',
  bike:
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="4" cy="11.5" r="2.2"/><circle cx="12" cy="11.5" r="2.2"/><path d="M4 11.5L6.5 6.5H10l2 5M6.5 6.5l1.5 5H4M9.5 4.5H11"/></svg>',
  parking:
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="2.5" width="11" height="11" rx="2.5"/><path d="M6.5 11V5h2.2a1.8 1.8 0 0 1 0 3.6H6.5"/></svg>',
  refund:
    '<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 6.5H10a3 3 0 1 1 0 6H6"/><path d="M6 4L3.5 6.5 6 9"/></svg>',
  arrowRight:
    '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10"/><path d="M9.5 4.5L13 8l-3.5 3.5"/></svg>',
  check:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>',
  warning:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2.5L1.8 13.2h12.4L8 2.5Z"/><path d="M8 6.5v3.2M8 11.7h.01"/></svg>',
  deviceMobile:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="1.8" width="8" height="12.4" rx="1.6"/><path d="M7 11.8h2"/></svg>',
  deviceDesktop:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1.8" y="2.5" width="12.4" height="8.5" rx="1.4"/><path d="M5.5 13.5h5M8 11v2.5"/></svg>',
  qrCode:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="2" width="4.5" height="4.5" rx="0.8"/><rect x="9.5" y="2" width="4.5" height="4.5" rx="0.8"/><rect x="2" y="9.5" width="4.5" height="4.5" rx="0.8"/><path d="M9.5 9.5h2v2h-2zM12 12h2v2h-2zM13.5 9.5h.5"/></svg>',
  qrScan:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5.5V3.7A1.2 1.2 0 0 1 3.7 2.5h1.8M10.5 2.5h1.8a1.2 1.2 0 0 1 1.2 1.2v1.8M13.5 10.5v1.8a1.2 1.2 0 0 1-1.2 1.2h-1.8M5.5 13.5H3.7a1.2 1.2 0 0 1-1.2-1.2v-1.8"/><path d="M3.5 8h9"/></svg>',
  copy:
    '<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M3.5 10.5H3a1.5 1.5 0 0 1-1.5-1.5V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/></svg>',
  camera:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.2 5.2A1.5 1.5 0 0 1 3.7 3.7h1.4l1-1.4h3.8l1 1.4h1.4a1.5 1.5 0 0 1 1.5 1.5v6.6a1.5 1.5 0 0 1-1.5 1.5H3.7a1.5 1.5 0 0 1-1.5-1.5V5.2Z"/><circle cx="8" cy="8.5" r="2.3"/></svg>',
  close:
    '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
};

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
class SmartMobilityAppUI {
  constructor() {
    this.controller = new AppController();
    this.isAuthenticated = false;
    this.activeScreenId = 'SCR-01';
    this.assignedCampus = null; // cơ sở mặc định của tài khoản
    this.selectedCampus = 'CAMPUS_1'; // cơ sở đang chọn
    this.campusFilter = 'CAMPUS_1'; // bộ lọc cơ sở
    this.selectedHubId = 'HUB-LTK-A1';
    this.pkMode = 'PARKING_ONLY';
    this.pkPlate = '59-X3 245.30';
    this.pkStart = '2026-11-14T13:00';
    this.pkEnd = '2026-11-14T17:00';
    this.chgModel = 'VinFast Feliz S (3.5 kWh)';
    this.chgCur = 28;
    this.chgTgt = 90;
    this.chgDep = '2026-11-14T11:00';
    this.chgRate = '3.3';
    this.chargingViewFilter = 'MINE';
    this.simTargetHubId = 'HUB-LTK-B4';
    this.simSurge = '1.35';
    this.showPassword = false;
    this.showRegisterForm = false;
    this.showStudentIssueForm = false;
    this.filterAllScreens = false;
    this.viewMode = 'AUTO'; // chế độ hiển thị: auto (mobile cho sv/nhân viên, desktop cho vận hành)
    this.qrModalState = { mode: 'scan', contextType: 'parking', targetId: null, cameraActive: false, scanDetected: false };
    this.qrCameraStream = null;
    this._copyTimers = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    this._lastCopyAnnouncement = '';
    this._listenersBound = false;
  }

  init() {
    this.bindGlobalUiListeners();
    this.refreshAll();
  }

  resolveCampusCode(homeCampusStr) {
    if (!homeCampusStr) return null;
    if (homeCampusStr.includes('Cơ sở 1')) return 'CAMPUS_1';
    if (homeCampusStr.includes('Cơ sở 2')) return 'CAMPUS_2';
    return null;
  }

  formatCampusLabel(campusCode) {
    if (campusCode === 'CAMPUS_1') return 'Cơ sở 1 (Quận 10)';
    if (campusCode === 'CAMPUS_2') return 'Cơ sở 2 (Dĩ An)';
    if (campusCode === 'ALL') return 'Tất cả cơ sở (Campus 1 & 2)';
    return 'All Campuses';
  }

  escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  formatRichInlineText(value) {
    const escaped = this.escapeHtml(value);
    const withProtectedIds = escaped.replace(/\b([A-Z]{2,}(?:-[A-Z0-9]+)+)\b/g, '<span class="nowrap">$1</span>');
    return withProtectedIds
      .replace(/\s*(?:-&gt;|→)\s*/g, ` <span class="inline-arrow">${UI_ICONS.arrowRight}</span> `);
  }

  formatStateLabel(state) {
    const map = {
      CONFIRMED: 'Confirmed',
      ACTIVE: 'Active',
      OCCUPIED: 'Occupied',
      NEEDS_CHECK: 'Needs Check',
      COMPLETED: 'Completed',
      PARTIALLY_COMPLETED: 'Partial Done',
      FAILED: 'Failed',
      PENDING: 'Pending',
      CANCELLED: 'Cancelled',
      EXPIRED: 'Expired',
      OVERSTAY: 'Overstay',
      REQUESTED: 'Queued',
      WAITING: 'Waiting Slot',
      SCHEDULED: 'Scheduled',
      AWAITING_PLUG_IN: 'Await Plug-In',
      CHARGING: 'Charging',
      IDLE_WARNING: 'Idle Warning',
      PAUSED: 'Paused',
      PREEMPTED: 'Deferred',
      FAULTED: 'Faulted',
      MOVED: 'Moved Hub',
      IN_USE: 'In Use',
      IN_TRANSIT: 'In Transit',
      PICKING_UP: 'Picking Up',
      DROPPING_OFF: 'Dropping Off',
      AVAILABLE: 'Available',
      RESERVED: 'Reserved',
      RETURNED: 'Returned',
      OPERATIONAL: 'Operational',
      SUSPENDED: 'Suspended',
      OUT_OF_SERVICE: 'Out of Service',
      NORMAL: 'Normal (>=30%)',
      LOW: 'Low (<30%)',
      LOW_BATTERY: 'Low Battery',
      CREATED: 'Pending',
      ASSIGNED: 'Assigned',
      ONLINE: 'Online',
      CONGESTED: 'Congested',
      LOW_FLEET: 'Low Fleet',
      CRITICAL: 'Critical',
      WARNING: 'Warning',
      URGENT: 'Urgent',
      HIGH: 'High',
      MEDIUM: 'Medium',
      OPEN: 'Open',
      RESOLVED: 'Resolved'
    };
    if (map[state]) return map[state];
    return String(state || '')
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  formatTxCategory(type) {
    const map = {
      TOP_UP: { label: 'Wallet Top-Up', toneClass: 'tone-topup', icon: UI_ICONS.wallet },
      RENTAL_FEE: { label: 'Shared Ride', toneClass: 'tone-rental', icon: UI_ICONS.bike },
      RENTAL_ADJUSTMENT: { label: 'Ride Settlement', toneClass: 'tone-rental', icon: UI_ICONS.bike },
      CHARGING_FEE: { label: 'EV Charging', toneClass: 'tone-charging', icon: UI_ICONS.bolt },
      PARKING_RESERVE: { label: 'Parking Pass', toneClass: 'tone-parking', icon: UI_ICONS.parking },
      REFUND: { label: 'Refund', toneClass: 'tone-refund', icon: UI_ICONS.refund }
    };
    return map[type] || { label: this.formatStateLabel(type), toneClass: 'tone-parking', icon: UI_ICONS.wallet };
  }

  formatDateTimeShort(isoStr) {
    const raw = String(isoStr || '');
    if (raw.endsWith('Z')) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        const day = d.getDate();
        const monthName = SHORT_MONTHS[d.getMonth()] || String(d.getMonth() + 1);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        return `${day} ${monthName}, ${hh}:${mm}`;
      }
    }
    const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}:\d{2})/);
    if (!match) return this.escapeHtml(raw.slice(0, 16).replace('T', ' '));
    const day = Number(match[3]);
    const monthName = SHORT_MONTHS[Number(match[2]) - 1] || match[2];
    const time = match[4];
    return `${day} ${monthName}, ${time}`;
  }

  formatVehicleTypeLabel(type) {
    if (type === 'E-BIKE') return 'E-Bike';
    if (type === 'E-SCOOTER') return 'E-Scooter';
    if (/^[A-Z0-9_-]+$/.test(String(type || ''))) return this.formatStateLabel(type);
    return this.escapeHtml(type);
  }

  formatIssueTypeLabel(issueType) {
    const map = {
      CHARGER_OVERHEAT: 'Charger Overheat',
      BRAKE_SENSOR_FAULT: 'Brake / Motor Sensor Fault',
      CHARGER_RELAY_FAULT: 'Charger Relay Overheat',
      BATTERY_BMS_LOCK: 'Battery BMS Lockout',
      STUDENT_REPORT: 'Commuter Issue Report'
    };
    return map[issueType] || this.formatStateLabel(issueType);
  }

  formatSlotLabel(slotStr) {
    return this.escapeHtml(String(slotStr || '').replace(/\s*•\s*/g, ', '));
  }

  renderMetaRow(items) {
    return `<div class="meta-row">${items
      .filter(Boolean)
      .map((item) => `<span class="meta-item">${item}</span>`)
      .join('')}</div>`;
  }

  initializeAuthenticatedSession(user) {
    this.isAuthenticated = true;
    const assigned = this.resolveCampusCode(user.homeCampus);
    this.assignedCampus = assigned;
    this.selectedCampus = assigned || 'ALL';
    this.campusFilter = assigned || 'ALL';
    this.syncDefaultHubToSelection();
  }

  syncDefaultHubToSelection() {
    const state = this.controller.getStateSnapshot();
    const sorted = this.getHubsForActiveSelection(state);
    if (sorted.length > 0) {
      this.selectedHubId = sorted[0].id;
    }
  }

  getHubsForActiveSelection(state) {
    const targetCampus =
      this.selectedCampus === 'CAMPUS_1' || this.selectedCampus === 'CAMPUS_2'
        ? this.selectedCampus
        : this.assignedCampus;
    return state.hubs.slice().sort((a, b) => {
      const aMatch = this.resolveCampusCode(a.campus) === targetCampus ? 1 : 0;
      const bMatch = this.resolveCampusCode(b.campus) === targetCampus ? 1 : 0;
      return bMatch - aMatch;
    });
  }

  getVehiclesForActiveSelection(state) {
    const targetCampus =
      this.selectedCampus === 'CAMPUS_1' || this.selectedCampus === 'CAMPUS_2'
        ? this.selectedCampus
        : this.assignedCampus;
    const hubMap = {};
    state.hubs.forEach((h) => {
      hubMap[h.id] = h;
    });
    return state.vehicles.slice().sort((a, b) => {
      const aMatch = this.resolveCampusCode(hubMap[a.hubId]?.campus) === targetCampus ? 1 : 0;
      const bMatch = this.resolveCampusCode(hubMap[b.hubId]?.campus) === targetCampus ? 1 : 0;
      return bMatch - aMatch;
    });
  }

  setCampusFilter(filterCode) {
    this.campusFilter = filterCode;
    this.selectedCampus = filterCode;
    this.syncDefaultHubToSelection();
    this.renderScreen();
    this.renderTopbar();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
    const passInput = document.getElementById('login-password');
    if (passInput) {
      passInput.type = this.showPassword ? 'text' : 'password';
    }
    const toggleBtn = document.getElementById('pwd-toggle-btn');
    if (toggleBtn) {
      toggleBtn.textContent = this.showPassword ? 'Hide' : 'Show';
    }
  }

  isMobileFrameActive() {
    if (this.viewMode === 'MOBILE') return true;
    if (this.viewMode === 'DESKTOP') return false;
    const scr = SCREENS.find((s) => s.id === this.activeScreenId) || SCREENS[0];
    return scr.role === 'STUDENT' || scr.role === 'FIELD_STAFF';
  }

  toggleViewMode() {
    this.viewMode = this.isMobileFrameActive() ? 'DESKTOP' : 'MOBILE';
    this.refreshAll();
  }

  showToast(message, type = 'success') {
    const banner = document.getElementById('toast-banner');
    if (!banner) return;
    banner.className = `toast-banner show ${type}`;
    const iconSvg = type === 'success' ? UI_ICONS.check : UI_ICONS.warning;
    banner.innerHTML = `
      <span style="display:inline-flex; align-items:center; gap:7px;"><span class="inline-icon">${iconSvg}</span><span>${this.formatRichInlineText(message)}</span></span>
      <button class="btn btn-sm btn-outline" onclick="document.getElementById('toast-banner').classList.remove('show')">Dismiss</button>
    `;
  }

  hideToast() {
    const banner = document.getElementById('toast-banner');
    if (banner) {
      banner.className = 'toast-banner';
      banner.innerHTML = '';
    }
  }

  getLandingScreenForRole(role) {
    if (role === 'FIELD_STAFF') return 'SCR-09';
    if (role === 'OPERATOR') return 'SCR-13';
    return 'SCR-02';
  }

  switchRole(role) {
    try {
      const user = this.controller.authService.switchRole(role);
      this.initializeAuthenticatedSession(user);
      this.activeScreenId = this.getLandingScreenForRole(user.role);
      this.refreshAll();
      this.showToast(`Signed in as ${user.name} (${user.role}).`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  quickDemoLogin(userId) {
    try {
      const user = this.controller.authService.switchUser(userId);
      this.initializeAuthenticatedSession(user);
      this.activeScreenId = this.getLandingScreenForRole(user.role);
      this.refreshAll();
      const campusMsg = this.assignedCampus ? ` — ${this.formatCampusLabel(this.assignedCampus)}` : '';
      this.showToast(`Signed in as ${user.name}${campusMsg}`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleLoginSubmit() {
    try {
      const identityEl = document.getElementById('login-identity');
      const passEl = document.getElementById('login-password');
      const identifier = identityEl ? identityEl.value.trim() : '';
      const password = passEl ? passEl.value : '';
      if (!identifier) {
        this.showToast('Please enter your university email or student/staff ID.', 'error');
        return;
      }
      const user = this.controller.authService.loginWithCredentials(identifier, password);
      this.initializeAuthenticatedSession(user);
      this.activeScreenId = this.getLandingScreenForRole(user.role);
      this.refreshAll();
      const campusMsg = this.assignedCampus ? ` — ${this.formatCampusLabel(this.assignedCampus)}` : '';
      this.showToast(`Signed in as ${user.name}${campusMsg}`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  toggleRegisterForm() {
    this.showRegisterForm = !this.showRegisterForm;
    this.refreshAll();
  }

  handleRegisterStudent() {
    try {
      const nameEl = document.getElementById('reg-name');
      const emailEl = document.getElementById('reg-email');
      const studentIdEl = document.getElementById('reg-student-id');
      const campusEl = document.getElementById('reg-campus');
      const user = this.controller.authService.registerStudent({
        name: nameEl ? nameEl.value : '',
        email: emailEl ? emailEl.value : '',
        studentId: studentIdEl ? studentIdEl.value : '',
        homeCampus: campusEl ? campusEl.value : 'Cơ sở 1 (Quận 10)'
      });
      this.showRegisterForm = false;
      this.initializeAuthenticatedSession(user);
      this.activeScreenId = this.getLandingScreenForRole(user.role);
      this.refreshAll();
      this.showToast(`Registered & signed in as ${user.name} (${user.studentId}) with 50,000 VND welcome balance.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  toggleStudentIssueForm() {
    this.showStudentIssueForm = !this.showStudentIssueForm;
    this.refreshAll();
  }

  handleSubmitStudentReport() {
    try {
      const state = this.controller.getStateSnapshot();
      const hubEl = document.getElementById('stu-issue-hub');
      const assetEl = document.getElementById('stu-issue-asset');
      const descEl = document.getElementById('stu-issue-desc');
      const ticket = this.controller.monitoringService.submitStudentReport({
        userId: state.currentUser.id,
        hubId: hubEl ? hubEl.value : 'HUB-LTK-A1',
        assetCode: assetEl ? assetEl.value : '',
        description: descEl ? descEl.value : ''
      });
      this.showStudentIssueForm = false;
      this.refreshAll();
      this.showToast(`Issue report ${ticket.id} submitted for ${ticket.assetCode}.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleSignOut() {
    this.isAuthenticated = false;
    this.assignedCampus = null;
    this.selectedCampus = 'CAMPUS_1';
    this.campusFilter = 'CAMPUS_1';
    this.selectedHubId = 'HUB-LTK-A1';
    this.pkMode = 'PARKING_ONLY';
    this.pkPlate = '59-X3 245.30';
    this.pkStart = '2026-11-14T13:00';
    this.pkEnd = '2026-11-14T17:00';
    this.chgModel = 'VinFast Feliz S (3.5 kWh)';
    this.chgCur = 28;
    this.chgTgt = 90;
    this.chgDep = '2026-11-14T11:00';
    this.chgRate = '3.3';
    this.chargingViewFilter = 'MINE';
    this.simTargetHubId = 'HUB-LTK-B4';
    this.simSurge = '1.35';
    this.showPassword = false;
    this.showRegisterForm = false;
    this.showStudentIssueForm = false;
    this.filterAllScreens = false;
    this.activeScreenId = 'SCR-01';
    this.hideToast();
    this.refreshAll();
  }

  navigate(screenId) {
    this.activeScreenId = screenId;
    this.refreshAll();
  }

  setScreen(screenId) {
    this.navigate(screenId);
  }

  toggleShowAllScreens() {
    this.filterAllScreens = !this.filterAllScreens;
    this.renderSidebar();
  }

  refreshAll() {
    this.syncShellChromeVisibility();
    this.renderSidebar();
    this.renderTopbar();
    this.renderScreen();
  }

  syncShellChromeVisibility() {
    if (typeof document.querySelector !== 'function') return;
    const sidebarEl = document.querySelector('.sidebar');
    const topbarEl = document.querySelector('.topbar');
    const isLoggedOutView = !this.isAuthenticated && this.activeScreenId === 'SCR-01';
    if (sidebarEl) {
      sidebarEl.style.display = isLoggedOutView ? 'none' : '';
    }
    if (topbarEl) {
      topbarEl.style.display = isLoggedOutView ? 'none' : '';
    }
  }

  renderSidebar() {
    const state = this.controller.getStateSnapshot();
    const rolePillsEl = document.getElementById('role-pills');
    const navEl = document.getElementById('nav-list');

    if (!this.isAuthenticated && this.activeScreenId === 'SCR-01') {
      if (rolePillsEl) rolePillsEl.innerHTML = '';
      if (navEl) navEl.innerHTML = '';
      return;
    }

    const role = state.currentUser.role;
    if (rolePillsEl) {
      rolePillsEl.innerHTML = ['STUDENT', 'FIELD_STAFF', 'OPERATOR']
        .map(
          (r) => `
          <button class="role-pill ${role === r ? 'active' : ''}" onclick="window.appUI.switchRole('${r}')">
            ${r === 'STUDENT' ? 'Student' : r === 'FIELD_STAFF' ? 'Field Staff' : 'Operator'}
          </button>
        `
        )
        .join('');
    }

    if (!navEl) return;
    const visibleScreens = this.filterAllScreens
      ? SCREENS
      : SCREENS.filter((s) => s.role === role || s.id === 'SCR-18');

    navEl.innerHTML = `
      <div class="sidebar-menu-header">
        <span>${
          this.filterAllScreens
            ? 'All Screens'
            : role === 'STUDENT'
            ? 'Student'
            : role === 'FIELD_STAFF'
            ? 'Field Staff'
            : 'Operator'
        }</span>
        <button class="role-pill" style="padding:3px 9px; font-size:10px;" onclick="window.appUI.toggleShowAllScreens()">
          ${this.filterAllScreens ? 'By Role' : 'Show All'}
        </button>
      </div>
      ${visibleScreens
        .map(
          (s) => `
        <li class="nav-item ${this.activeScreenId === s.id ? 'active' : ''}" onclick="window.appUI.navigate('${s.id}')">
          <span>${s.navLabel}</span>
        </li>
      `
        )
        .join('')}
    `;
  }

  renderTopbar() {
    const state = this.controller.getStateSnapshot();
    const scr = SCREENS.find((s) => s.id === this.activeScreenId) || SCREENS[0];
    const titleEl = document.getElementById('topbar-title');
    const subEl = document.getElementById('topbar-sub');
    const walletEl = document.getElementById('topbar-wallet');
    const userEl = document.getElementById('topbar-user');
    const viewModeBtn = document.getElementById('topbar-viewmode');
    const qrBtn = document.getElementById('topbar-qr-btn');

    if (!this.isAuthenticated && this.activeScreenId === 'SCR-01') {
      if (titleEl) titleEl.textContent = 'HCMUT Mobility';
      if (subEl) subEl.textContent = 'Sign in with your university account';
      if (walletEl) walletEl.textContent = '';
      if (userEl) userEl.textContent = '';
      if (qrBtn && qrBtn.style) qrBtn.style.display = 'none';
      return;
    }

    if (titleEl) titleEl.textContent = scr.title;
    if (subEl) subEl.textContent = scr.subtitle || 'HCMUT Campus E-Mobility Network';
    if (walletEl) {
      walletEl.innerHTML = `Ví BKPay: <span class="num-tabular">${state.currentUser.walletBalance.toLocaleString()} VND</span>`;
    }
    if (userEl) {
      userEl.innerHTML = `
        <span>${state.currentUser.name} <span class="code-chip">${state.currentUser.studentId}</span></span>
        <button class="topbar-signout-btn" onclick="window.appUI.handleSignOut()" title="Sign Out / Switch Account">Sign Out</button>
      `;
    }
    if (qrBtn && qrBtn.style) {
      qrBtn.style.display = this.isAuthenticated ? 'inline-flex' : 'none';
      qrBtn.innerHTML = `${UI_ICONS.qrScan}<span>Scan QR</span>`;
    }
    if (viewModeBtn) {
      const isMobile = this.isMobileFrameActive();
      viewModeBtn.innerHTML = `<span class="inline-icon">${isMobile ? UI_ICONS.deviceDesktop : UI_ICONS.deviceMobile}</span><span>${
        isMobile ? 'Desktop View' : 'Mobile Frame'
      }</span>`;
    }
  }

  wrapInMobileAppShell(scr, innerHtml, state) {
    const isLoggedOutLogin = !this.isAuthenticated && scr.id === 'SCR-01';
    const isStaff = scr.role === 'FIELD_STAFF';
    const homeScreenId = isStaff ? 'SCR-09' : 'SCR-02';
    const activeCampusPill =
      isStaff
        ? 'Field Ops'
        : this.selectedCampus === 'CAMPUS_2'
        ? 'Cơ sở 2'
        : this.selectedCampus === 'ALL'
        ? 'All Hubs'
        : 'Cơ sở 1';

    const tabs = isStaff
      ? [
          {
            label: 'Dispatch',
            target: 'SCR-09',
            active: scr.id === 'SCR-09',
            icon: '<path d="M3 4.5H13M3 8H13M3 11.5H9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'
          },
          {
            label: 'Transit',
            target: 'SCR-10',
            active: scr.id === 'SCR-10',
            icon: '<rect x="1.5" y="4.5" width="9" height="6" rx="1" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 6.5H13L14.5 8.5V10.5H10.5V6.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="4.5" cy="11.5" r="1.3" stroke="currentColor" stroke-width="1.3"/><circle cx="12" cy="11.5" r="1.3" stroke="currentColor" stroke-width="1.3"/>'
          },
          {
            label: 'Faults',
            target: 'SCR-11',
            active: scr.id === 'SCR-11',
            icon: '<path d="M9.5 3.5L12.5 6.5L5.5 13.5H2.5V10.5L9.5 3.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>'
          },
          {
            label: 'Audit',
            target: 'SCR-12',
            active: scr.id === 'SCR-12',
            icon: '<rect x="3" y="2.5" width="10" height="11" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 6H10.5M5.5 9H10.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
          }
        ]
      : [
          {
            label: 'Explore',
            target: 'SCR-02',
            active: scr.id === 'SCR-02',
            icon: '<path d="M2.5 7.5L8 3L13.5 7.5V13.5H10V9.5H6V13.5H2.5V7.5Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>'
          },
          {
            label: 'Parking',
            target: 'SCR-03',
            active: scr.id === 'SCR-03' || scr.id === 'SCR-04',
            icon: '<rect x="2.5" y="3.5" width="11" height="9" rx="1.5" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 2V4.5M10.5 2V4.5M2.5 6.5H13.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
          },
          {
            label: 'Charging',
            target: 'SCR-05',
            active: scr.id === 'SCR-05' || scr.id === 'SCR-06' || scr.id === 'SCR-07',
            icon: '<path d="M8.8 2L4 8.5H8L7.2 14L12 7.5H8L8.8 2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>'
          },
          {
            label: 'Profile',
            target: 'SCR-01',
            active: scr.id === 'SCR-01' || scr.id === 'SCR-08',
            icon: '<circle cx="8" cy="5.5" r="2.5" stroke="currentColor" stroke-width="1.4"/><path d="M3 13.5C3 11 5.2 9.5 8 9.5C10.8 9.5 13 11 13 13.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>'
          }
        ];

    return `
      <div class="mobile-stage">
        <div class="mobile-app-shell">
          <div class="ios-statusbar">
            <span>9:41</span>
            <div class="ios-notch-pill"></div>
            <div class="ios-status-icons">
              <svg width="15" height="11" viewBox="0 0 15 11" fill="none"><rect x="0.5" y="6.5" width="2.2" height="4" rx="0.6" fill="#241C19"/><rect x="4" y="4.5" width="2.2" height="6" rx="0.6" fill="#241C19"/><rect x="7.5" y="2.5" width="2.2" height="8" rx="0.6" fill="#241C19"/><rect x="11" y="0.5" width="2.2" height="10" rx="0.6" fill="#241C19"/></svg>
              <svg width="14" height="11" viewBox="0 0 14 11" fill="none"><path d="M7 8.5C7.83 8.5 8.5 9.17 8.5 10C8.5 10.83 7.83 11.5 7 11.5C6.17 11.5 5.5 10.83 5.5 10C5.5 9.17 6.17 8.5 7 8.5ZM3.8 6.4C5.6 4.8 8.4 4.8 10.2 6.4L11.4 5.1C9 2.9 5 2.9 2.6 5.1L3.8 6.4ZM1.2 3.7C4.5 0.7 9.5 0.7 12.8 3.7L14 2.4C10 -1.1 4 -1.1 0 2.4L1.2 3.7Z" fill="#241C19"/></svg>
              <svg width="22" height="11" viewBox="0 0 22 11" fill="none"><rect x="0.5" y="1" width="18" height="9" rx="2.5" stroke="#241C19"/><rect x="2" y="2.5" width="14" height="6" rx="1.2" fill="#241C19"/><path d="M20 4V7" stroke="#241C19" stroke-width="1.5" stroke-linecap="round"/></svg>
            </div>
          </div>

          ${
            isLoggedOutLogin
              ? ''
              : `
          <div class="ios-navbar">
            ${
              scr.id === homeScreenId
                ? `<span class="ios-nav-title">${scr.title}</span>`
                : `
                <button class="ios-back-btn" onclick="window.appUI.navigate('${homeScreenId}')">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 12L6 8L10 4" stroke="#241C19" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
                  <span class="ios-back-label">${scr.title}</span>
                </button>
              `
            }
            <div class="ios-nav-actions">
              ${
                this.isAuthenticated
                  ? `<button type="button" class="ios-qr-btn" onclick="window.appUI.openQrScannerDialog('scan')" aria-label="Open QR Scanner">${UI_ICONS.qrScan}<span>QR</span></button>`
                  : ''
              }
              <span class="ios-nav-pill">${activeCampusPill}</span>
            </div>
          </div>
          `
          }

          <div class="ios-body">
            <div class="ios-body-inner">
              ${innerHtml}
            </div>
          </div>

          ${
            isLoggedOutLogin
              ? `
          <div class="ios-footer ios-footer-minimal">
            <div class="ios-home-indicator"></div>
          </div>
          `
              : `
          <div class="ios-footer">
            <div class="ios-tabbar">
              ${tabs
                .map(
                  (t) => `
                <button class="ios-tab ${t.active ? 'active' : ''}" onclick="window.appUI.navigate('${t.target}')">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">${t.icon}</svg>
                  <span>${t.label}</span>
                </button>
              `
                )
                .join('')}
            </div>
            <div class="ios-home-indicator"></div>
          </div>
          `
          }
        </div>
      </div>
    `;
  }

  renderScreen() {
    const state = this.controller.getStateSnapshot();
    const canvas = document.getElementById('screen-canvas');
    if (!canvas) return;

    let rawHtml = '';
    switch (this.activeScreenId) {
      case 'SCR-01':
        rawHtml = this.renderSCR01(state);
        break;
      case 'SCR-02':
        rawHtml = this.renderSCR02(state);
        break;
      case 'SCR-03':
        rawHtml = this.renderSCR03(state);
        break;
      case 'SCR-04':
        rawHtml = this.renderSCR04(state);
        break;
      case 'SCR-05':
        rawHtml = this.renderSCR05(state);
        break;
      case 'SCR-06':
        rawHtml = this.renderSCR06(state);
        break;
      case 'SCR-07':
        rawHtml = this.renderSCR07(state);
        break;
      case 'SCR-08':
        rawHtml = this.renderSCR08(state);
        break;
      case 'SCR-09':
        rawHtml = this.renderSCR09(state);
        break;
      case 'SCR-10':
        rawHtml = this.renderSCR10(state);
        break;
      case 'SCR-11':
        rawHtml = this.renderSCR11(state);
        break;
      case 'SCR-12':
        rawHtml = this.renderSCR12(state);
        break;
      case 'SCR-13':
        rawHtml = this.renderSCR13(state);
        break;
      case 'SCR-14':
        rawHtml = this.renderSCR14(state);
        break;
      case 'SCR-15':
        rawHtml = this.renderSCR15(state);
        break;
      case 'SCR-16':
        rawHtml = this.renderSCR16(state);
        break;
      case 'SCR-17':
        rawHtml = this.renderSCR17(state);
        break;
      case 'SCR-18':
      default:
        rawHtml = this.renderSCR18(state);
        break;
    }

    const scr = SCREENS.find((s) => s.id === this.activeScreenId) || SCREENS[0];
    canvas.innerHTML = this.isMobileFrameActive() ? this.wrapInMobileAppShell(scr, rawHtml, state) : rawHtml;
  }

  // scr-01: màn hình đăng nhập khi chưa vào, hoặc hồ sơ cá nhân sau khi đăng nhập
  renderSCR01(state) {
    if (!this.isAuthenticated) {
      return this.renderDedicatedLoginScreen(state);
    }
    return this.renderAuthenticatedProfileScreen(state);
  }

  renderDedicatedLoginScreen() {
    const demoAccounts = [
      {
        id: 'USR-STU-01',
        name: 'Nguyễn Văn A',
        roleLabel: 'Student',
        campusLabel: 'Campus 1 (Q.10)',
        code: '2348192',
        icon: UI_ICONS.student
      },
      {
        id: 'USR-STU-02',
        name: 'Trần Thị B',
        roleLabel: 'Student',
        campusLabel: 'Campus 2 (Dĩ An)',
        code: '2461905',
        icon: UI_ICONS.student
      },
      {
        id: 'USR-STF-01',
        name: 'Lê Hoàng C',
        roleLabel: 'Field Staff',
        campusLabel: 'Operations',
        code: '2275041',
        icon: UI_ICONS.staff
      },
      {
        id: 'USR-OP-01',
        name: 'Võ Minh D',
        roleLabel: 'Operator',
        campusLabel: 'Control Center',
        code: '2190438',
        icon: UI_ICONS.operator
      }
    ];

    return `
      <div class="login-screen-wrapper">
        <div class="login-brand-header">
          <div class="login-brand-mark">BK</div>
          <h2 class="login-brand-title">HCMUT Mobility</h2>
          <p class="login-brand-subtitle">Sign in with your university account</p>
        </div>

        <div class="card login-form-card">
          ${
            this.showRegisterForm
              ? `
            <div class="form-group">
              <label for="reg-name">Full Name</label>
              <input type="text" id="reg-name" placeholder="e.g., Phạm Minh K" autocomplete="name" />
            </div>

            <div class="form-group">
              <label for="reg-email">HCMUT Email (@hcmut.edu.vn)</label>
              <input type="email" id="reg-email" placeholder="e.g., minhk.pham2510199@hcmut.edu.vn" autocomplete="email" />
            </div>

            <div class="form-group">
              <label for="reg-student-id">Student ID</label>
              <input type="text" id="reg-student-id" placeholder="e.g., 2510199" />
            </div>

            <div class="form-group">
              <label for="reg-campus">Home Campus</label>
              <select id="reg-campus">
                <option value="Cơ sở 1 (Quận 10)">Cơ sở 1 (Quận 10)</option>
                <option value="Cơ sở 2 (Dĩ An)">Cơ sở 2 (Dĩ An)</option>
              </select>
            </div>

            <button type="button" class="btn btn-primary btn-block" onclick="window.appUI.handleRegisterStudent()">
              Create Student Account
            </button>
          `
              : `
            <div class="form-group">
              <label for="login-identity">University Email or Account ID</label>
              <input
                type="text"
                id="login-identity"
                value=""
                placeholder="e.g., 2348192 or vana.nguyen2348192@hcmut.edu.vn"
                autocomplete="username"
              />
            </div>

            <div class="form-group">
              <label for="login-password">Password</label>
              <div class="password-input-wrap">
                <input
                  type="${this.showPassword ? 'text' : 'password'}"
                  id="login-password"
                  value="••••••••••••"
                  placeholder="Enter password"
                  autocomplete="current-password"
                />
                <button
                  type="button"
                  id="pwd-toggle-btn"
                  class="pwd-toggle-btn"
                  onclick="window.appUI.togglePasswordVisibility()"
                  aria-label="Toggle password visibility"
                >
                  ${this.showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="button" class="btn btn-primary btn-block" onclick="window.appUI.handleLoginSubmit()">
              Sign In with HCMUT SSO
            </button>
          `
          }

          <div style="margin-top:8px;">
            <button type="button" class="btn btn-sm btn-outline btn-block" onclick="window.appUI.toggleRegisterForm()">
              ${this.showRegisterForm ? 'Back to Sign In' : 'Register HCMUT Student'}
            </button>
          </div>
        </div>

        <div class="demo-accounts-section">
          <div class="demo-accounts-heading">Demo Accounts</div>
          <div class="demo-login-grid">
            ${demoAccounts
              .map(
                (acc) => `
              <button
                type="button"
                class="demo-account-card"
                onclick="window.appUI.quickDemoLogin('${acc.id}')"
              >
                <div class="demo-account-top">
                  <span class="demo-account-icon" aria-hidden="true">${acc.icon}</span>
                  <span class="demo-account-role">${acc.roleLabel}</span>
                </div>
                <div class="demo-account-name">${acc.name}</div>
                <div class="demo-account-meta">
                  <span>${acc.campusLabel}</span>
                  <span class="code-chip">${acc.code}</span>
                </div>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  renderAuthenticatedProfileScreen(state) {
    const u = state.currentUser;
    const assignedLabel = this.assignedCampus ? this.formatCampusLabel(this.assignedCampus) : u.homeCampus;
    const selectedLabel = this.formatCampusLabel(this.selectedCampus);
    const badgeParts = String(u.badge || '')
      .split('•')
      .map((part) => this.escapeHtml(part.trim()))
      .filter(Boolean);

    return `
      <div class="profile-screen-wrapper">
        <div class="card left-stripe-blue">
          <div class="card-header">
            <div>
              <h3 class="card-title">${u.name}</h3>
              ${this.renderMetaRow(badgeParts)}
            </div>
            <span class="state-badge state-ACTIVE">Active</span>
          </div>

          <div class="kv-list">
            <div class="kv-row">
              <span class="kv-label">ID</span>
              <span class="kv-val"><span class="code-chip">${u.studentId}</span></span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Email</span>
              <span class="kv-val mono" style="font-size:11.5px;">${u.email}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Role</span>
              <span class="kv-val"><span class="state-badge state-CONFIRMED">${this.formatStateLabel(u.role)}</span></span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Home Campus</span>
              <span class="kv-val" style="color:var(--bk-blue); font-weight:700;">${assignedLabel}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Viewing</span>
              <span class="kv-val">${selectedLabel}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Wallet</span>
              <span class="kv-val num-tabular" style="color:var(--burgundy); font-weight:700;">${u.walletBalance.toLocaleString()} VND</span>
            </div>
          </div>

          <div class="profile-actions-footer">
            ${
              u.role === 'STUDENT'
                ? `<button type="button" class="btn btn-sky" onclick="window.appUI.navigate('SCR-08')">Open Wallet</button>`
                : ''
            }
            <button type="button" class="btn btn-danger" onclick="window.appUI.handleSignOut()">
              Sign Out
            </button>
          </div>
        </div>
        ${u.role === 'STUDENT' ? this.renderStudentIssueReportSection(state) : ''}
      </div>
    `;
  }

  renderStudentIssueReportSection(state) {
    if (!state.currentUser || state.currentUser.role !== 'STUDENT') return '';
    return `
      <div class="card left-stripe-rose" style="margin-top:12px;">
        <div class="card-header">
          <span class="card-title">Report an Issue</span>
          <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.toggleStudentIssueForm()">
            ${this.showStudentIssueForm ? 'Close' : 'Report Issue'}
          </button>
        </div>
        ${
          this.showStudentIssueForm
            ? `
          <div class="form-grid">
            <div class="form-group">
              <label for="stu-issue-hub">Hub</label>
              <select id="stu-issue-hub">
                ${state.hubs.map((h) => `<option value="${h.id}">${this.escapeHtml(h.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="stu-issue-asset">Device Code</label>
              <input type="text" id="stu-issue-asset" value="BK-BIKE-01" placeholder="e.g., BK-BIKE-01 or CHG-LTK-A1-04" />
            </div>
          </div>
          <div class="form-group" style="margin-bottom:16px;">
            <label for="stu-issue-desc">What happened?</label>
            <textarea id="stu-issue-desc" rows="2" placeholder="Describe the bike, dock, or charger issue..."></textarea>
          </div>
          <button type="button" class="btn btn-primary btn-block" onclick="window.appUI.handleSubmitStudentReport()">
            Send Report
          </button>
        `
            : `<div class="item-sub">Damaged bike, stuck dock, or broken charger? Let staff know.</div>`
        }
      </div>
    `;
  }

  // scr-02: khám phá các hub và lọc theo cơ sở
  renderHubCard(h) {
    return `
      <div class="hub-card left-stripe-blue">
        <div class="item-card-top">
          <div>
            <div class="item-title">${h.name}</div>
            ${this.renderMetaRow([this.escapeHtml(h.campus), this.escapeHtml(h.location)])}
          </div>
          <span class="state-badge state-${h.status}">${this.formatStateLabel(h.status)}</span>
        </div>

        <div class="stat-mini-grid">
          <div class="stat-mini-box">
            <div class="stat-mini-label">Parking Free</div>
            <div class="stat-mini-val" style="color:var(--bk-blue);">${h.availableParkingSlots}/${h.totalParkingSlots}</div>
            <div class="stat-mini-sub">Buffer: ${h.returnBufferSlots} slots</div>
          </div>
          <div class="stat-mini-box">
            <div class="stat-mini-label">Bikes / Scooters</div>
            <div class="stat-mini-val" style="color:var(--emerald);">${h.availableEBikes} / ${h.availableEScooters}</div>
            <div class="stat-mini-sub">${h.fleetFillRatio}% Dock Fill</div>
          </div>
          <div class="stat-mini-box">
            <div class="stat-mini-label">Chargers</div>
            <div class="stat-mini-val" style="color:var(--burgundy);">${h.activeChargers}/${h.totalChargers}</div>
            <div class="stat-mini-sub">${h.currentGridLoadKw}/${h.maxGridPowerKw} kW</div>
          </div>
        </div>

        <div class="action-row-3">
          <button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.selectedHubId='${h.id}'; window.appUI.navigate('SCR-03')">Parking</button>
          <button type="button" class="btn btn-sm btn-sky" onclick="window.appUI.selectedHubId='${h.id}'; window.appUI.navigate('SCR-05')">Charge</button>
          <button type="button" class="btn btn-sm btn-blush" onclick="window.appUI.selectedHubId='${h.id}'; window.appUI.navigate('SCR-07')">Rent</button>
        </div>
      </div>
    `;
  }

  renderSCR02(state) {
    const totalHubCount = state.hubs.length;
    const filteredHubs =
      this.campusFilter === 'CAMPUS_1'
        ? state.hubs.filter((h) => this.resolveCampusCode(h.campus) === 'CAMPUS_1')
        : this.campusFilter === 'CAMPUS_2'
        ? state.hubs.filter((h) => this.resolveCampusCode(h.campus) === 'CAMPUS_2')
        : state.hubs;

    const totalSlots = filteredHubs.reduce((s, h) => s + h.availableParkingSlots, 0);
    const totalBikes = filteredHubs.reduce((s, h) => s + h.availableEBikes, 0);
    const totalScooters = filteredHubs.reduce((s, h) => s + h.availableEScooters, 0);

    return `
      <div class="kpi-grid kpi-grid-compact">
        <div class="kpi-card">
          <div class="kpi-label">Free Parking</div>
          <div class="kpi-value">${totalSlots}</div>
          <div class="kpi-sub">${filteredHubs.length} hubs</div>
        </div>
        <div class="kpi-card sky">
          <div class="kpi-label">E-Bikes</div>
          <div class="kpi-value">${totalBikes}</div>
          <div class="kpi-sub">Ready</div>
        </div>
        <div class="kpi-card blush">
          <div class="kpi-label">E-Scooters</div>
          <div class="kpi-value">${totalScooters}</div>
          <div class="kpi-sub">Ready</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Student Off</div>
          <div class="kpi-value">${state.tariffPolicy.studentDiscountPercent}%</div>
          <div class="kpi-sub">Discount</div>
        </div>
      </div>

      <div class="explore-filter-header">
        <div class="campus-filter-bar" role="tablist" aria-label="Filter hubs by campus">
          <button
            type="button"
            role="tab"
            aria-selected="${this.campusFilter === 'CAMPUS_1'}"
            class="campus-filter-pill ${this.campusFilter === 'CAMPUS_1' ? 'active' : ''}"
            onclick="window.appUI.setCampusFilter('CAMPUS_1')"
          >
            Cơ sở 1 (Q.10)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected="${this.campusFilter === 'CAMPUS_2'}"
            class="campus-filter-pill ${this.campusFilter === 'CAMPUS_2' ? 'active' : ''}"
            onclick="window.appUI.setCampusFilter('CAMPUS_2')"
          >
            Cơ sở 2 (Dĩ An)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected="${this.campusFilter === 'ALL'}"
            class="campus-filter-pill ${this.campusFilter === 'ALL' ? 'active' : ''}"
            onclick="window.appUI.setCampusFilter('ALL')"
          >
            Tất cả (${totalHubCount})
          </button>
        </div>
      </div>

      <div class="hub-cards-grid">
        ${filteredHubs.map((h) => this.renderHubCard(h)).join('')}
      </div>
    `;
  }

  // scr-03: đặt chỗ đỗ xe (chỉ gửi xe hoặc gửi kèm sạc)
  renderSCR03(state) {
    const sortedHubs = this.getHubsForActiveSelection(state);
    const selectedHub = sortedHubs.find((h) => h.id === this.selectedHubId) || sortedHubs[0];
    const startMs = new Date(this.pkStart).getTime();
    const endMs = new Date(this.pkEnd).getTime();
    const estHours = Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
      ? Math.max(1, Math.ceil((endMs - startMs) / (1000 * 60 * 60)))
      : 4;
    const estParkingVnd = Math.max(2500, estHours * state.tariffPolicy.parkingPerHourVnd);
    const defaultCombinedKwh =
      ((DefaultEvChargingConfig.combinedTargetSoc - DefaultEvChargingConfig.combinedCurrentSoc) / 100) *
      DefaultEvChargingConfig.batteryCapacityKwh;
    const estChargingVnd = Math.round(defaultCombinedKwh * state.tariffPolicy.chargingPerKwhOffPeakVnd);
    const estCombinedVnd = estParkingVnd + estChargingVnd;
    return `
      <div class="grid-2">
        <div class="card left-stripe-blue">
          <div class="card-header">
            <span class="card-title">Book Parking Slot</span>
            <span class="state-badge state-AVAILABLE">${selectedHub.reservableParkingSlotsAfterBuffer} Open</span>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label for="pk-hub">Hub</label>
              <select id="pk-hub" onchange="window.appUI.selectedHubId = this.value; window.appUI.renderScreen()">
                ${sortedHubs
                  .map(
                    (h) =>
                      `<option value="${h.id}" ${h.id === selectedHub.id ? 'selected' : ''}>${h.name} (${h.reservableParkingSlotsAfterBuffer} open)</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="pk-mode">Type</label>
              <select id="pk-mode" onchange="window.appUI.pkMode = this.value; window.appUI.renderScreen()">
                <option value="PARKING_ONLY" ${this.pkMode !== 'PARKING_AND_CHARGING' ? 'selected' : ''}>Parking Only</option>
                <option value="PARKING_AND_CHARGING" ${this.pkMode === 'PARKING_AND_CHARGING' ? 'selected' : ''}>Parking + EV Charging</option>
              </select>
            </div>
            <div class="form-group">
              <label for="pk-plate">License Plate</label>
              <input type="text" id="pk-plate" value="${this.escapeHtml(this.pkPlate)}" oninput="window.appUI.pkPlate = this.value" placeholder="e.g., 59-X3 453.04" />
            </div>
            <div class="form-group">
              <label for="pk-start">Arrival</label>
              <input type="datetime-local" id="pk-start" value="${this.escapeHtml(this.pkStart)}" onchange="window.appUI.pkStart = this.value; window.appUI.renderScreen()" />
            </div>
            <div class="form-group">
              <label for="pk-end">Departure</label>
              <input type="datetime-local" id="pk-end" value="${this.escapeHtml(this.pkEnd)}" onchange="window.appUI.pkEnd = this.value; window.appUI.renderScreen()" />
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block" onclick="window.appUI.handleCreateParkingReservation()">
            ${
              this.pkMode === 'PARKING_AND_CHARGING'
                ? `Book Slot + Charger (${estCombinedVnd.toLocaleString()} VND)`
                : `Book Slot (${estParkingVnd.toLocaleString()} VND)`
            }
          </button>
          <div class="item-sub" style="margin-top:8px; text-align:center;">
            ${
              this.pkMode === 'PARKING_AND_CHARGING'
                ? `Parking ${estParkingVnd.toLocaleString()} VND (${estHours}h) + est. EV charge ${estChargingVnd.toLocaleString()} VND`
                : `${state.tariffPolicy.parkingPerHourVnd.toLocaleString()} VND/hr × ${estHours}h`
            }
          </div>
        </div>

        <div class="card left-stripe-rose">
          <div class="card-header">
            <span class="card-title">Hub Info &amp; Rules</span>
          </div>
          <div class="kv-list">
            <div class="kv-row">
              <span class="kv-label">Hub</span>
              <span class="kv-val">${selectedHub.name}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Campus</span>
              <span class="kv-val">${selectedHub.campus}</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Open Slots</span>
              <span class="kv-val" style="color:var(--bk-blue); font-weight:700;">${selectedHub.reservableParkingSlotsAfterBuffer} bookable (${selectedHub.availableParkingSlots}/${selectedHub.totalParkingSlots} free)</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Return Buffer</span>
              <span class="kv-val">${selectedHub.returnBufferSlots} slots (15% kept for returns)</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Late Arrival</span>
              <span class="kv-val">Held 15 mins after arrival, then released</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Overstay</span>
              <span class="kv-val">2x hourly rate after departure time</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Parking Rate</span>
              <span class="kv-val">${state.tariffPolicy.parkingPerHourVnd.toLocaleString()} VND / hour</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">EV Charge Add-on</span>
              <span class="kv-val">${state.tariffPolicy.chargingPerKwhOffPeakVnd.toLocaleString()} VND / kWh (billed separately)</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Cancellation</span>
              <span class="kv-val" style="color:var(--emerald);">Free refund before check-in</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  handleCreateParkingReservation() {
    try {
      const state = this.controller.getStateSnapshot();
      const hubId = document.getElementById('pk-hub').value;
      const modeEl = document.getElementById('pk-mode');
      const includeCharging = modeEl && modeEl.value === 'PARKING_AND_CHARGING';
      const vehiclePlate = document.getElementById('pk-plate').value;
      const startTime = document.getElementById('pk-start').value;
      const endTime = document.getElementById('pk-end').value;
      const res = this.controller.parkingService.reserve({
        userId: state.currentUser.id,
        hubId,
        vehiclePlate,
        startTime,
        endTime,
        includeCharging
      });
      this.activeScreenId = 'SCR-04';
      this.refreshAll();
      const updatedState = this.controller.getStateSnapshot();
      const linkedChg = res.chargingRequestId
        ? updatedState.chargingRequests.find((c) => c.id === res.chargingRequestId)
        : null;
      const totalDeducted = res.estimatedFee + (linkedChg ? linkedChg.estimatedCost : 0);
      const feeSummary = linkedChg
        ? `Total deducted: ${totalDeducted.toLocaleString()} VND (${res.estimatedFee.toLocaleString()} parking + ${linkedChg.estimatedCost.toLocaleString()} EV).`
        : `Fee deducted: ${res.estimatedFee.toLocaleString()} VND.`;
      this.showToast(
        `Reserved slot ${res.slotCode}${res.includeCharging ? ` + Charger (${res.chargingRequestId})` : ''} (${res.id})! ${feeSummary}`,
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-04: thẻ qua cổng và quét qr check-in / check-out
  renderSCR04(state) {
    const visiblePasses =
      state.currentUser.role === 'OPERATOR'
        ? state.parkingReservations
        : state.parkingReservations.filter((r) => r.userId === state.currentUser.id);
    return `
      <div class="section-header-bar">
        <h3 class="section-heading-title">Gate Passes</h3>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handleExpireParkingHolds()">
            Check Expired
          </button>
          <button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.navigate('SCR-03')">+ Book</button>
        </div>
      </div>

      ${
        visiblePasses.length === 0
          ? `<div class="card"><div class="item-sub">No parking passes yet. Click + Book to reserve a slot.</div></div>`
          : `
      <div class="stack-list">
        ${visiblePasses
          .map((r) => {
            const linkedChg = r.chargingRequestId
              ? state.chargingRequests.find((c) => c.id === r.chargingRequestId)
              : null;
            return `
          <div class="item-card ${r.state === 'ACTIVE' || r.state === 'CONFIRMED' ? 'left-stripe-blue' : 'left-stripe-rose'}">
            <div class="item-card-top">
              <div>
                <div class="item-title">${this.escapeHtml(r.hubName)}</div>
                ${this.renderMetaRow([
                  r.state === 'CONFIRMED' ? 'Not entered yet' : r.state === 'ACTIVE' ? 'Parked inside' : 'Past pass',
                  `<span class="code-chip">${this.escapeHtml(r.id)}</span>`,
                  r.includeCharging ? `<span class="code-chip">EV: ${this.escapeHtml(r.chargingRequestId || 'Linked')}</span>` : ''
                ])}
              </div>
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <span class="state-badge state-${r.slotState || r.state}">Slot: ${this.formatStateLabel(r.slotState || r.state)}</span>
                <span class="state-badge state-${r.state}">${this.formatStateLabel(r.state)}</span>
              </div>
            </div>

            <div class="pill-row">
              <span class="meta-pill">Slot <strong class="num-tabular">${this.escapeHtml(r.slotCode)}</strong></span>
              <span class="meta-pill">Plate <span class="code-chip">${this.escapeHtml(r.vehiclePlate)}</span></span>
              <span class="meta-pill date-nowrap">${this.formatDateTimeShort(r.startTime)} <span class="inline-arrow">${UI_ICONS.arrowRight}</span> ${this.escapeHtml(r.endTime.slice(11, 16))}</span>
              ${
                r.holdExpiresAt && r.state === 'CONFIRMED'
                  ? `<span class="meta-pill">Hold Limit: <strong class="num-tabular">${this.formatDateTimeShort(r.holdExpiresAt)}</strong></span>`
                  : ''
              }
            </div>

            <div class="qr-pass-box">
              <button
                type="button"
                class="qr-thumb-btn"
                onclick="window.appUI.openQrPassDialog('parking', '${this.escapeHtml(r.id)}')"
                aria-label="Open full-size QR code for gate pass ${this.escapeHtml(r.id)}"
              >
                ${this.buildQrSvg(r.qrToken, 68)}
                <span class="qr-thumb-caption">Zoom</span>
              </button>
              <div class="qr-pass-info">
                <div style="font-size:0.625rem; text-transform:uppercase; letter-spacing:0.04em; color:var(--cocoa-muted); font-weight:700;">Gate QR Pass</div>
                <div class="qr-token-line">
                  <code id="qr-tok-${this.escapeHtml(r.id)}" class="mono" style="font-size:0.8125rem; font-weight:700; color:var(--bk-blue);">${this.escapeHtml(r.qrToken)}</code>
                  <span class="copy-wrap">
                    <button type="button" class="copy-btn" command="--copy" commandfor="qr-tok-${this.escapeHtml(r.id)}" aria-label="Copy gate QR token ${this.escapeHtml(r.qrToken)}">
                      <span class="icon-copy" aria-hidden="true">${UI_ICONS.copy}</span>
                      <span class="icon-check" aria-hidden="true">${UI_ICONS.check}</span>
                    </button>
                    <span class="copy-tip" role="status"></span>
                  </span>
                </div>
                <div style="margin-top:6px; font-size:0.75rem; color:var(--cocoa-brown);">
                  ${
                    linkedChg
                      ? `Parking: <strong class="num-tabular" style="color:var(--burgundy);">${r.estimatedFee.toLocaleString()} VND</strong> + EV: <strong class="num-tabular" style="color:var(--bk-blue);">${linkedChg.estimatedCost.toLocaleString()} VND</strong>`
                      : `Parking fee: <strong class="num-tabular" style="color:var(--burgundy);">${r.estimatedFee.toLocaleString()} VND</strong>`
                  }
                </div>
              </div>
            </div>

            ${
              r.state === 'CONFIRMED'
                ? `
                <div class="action-row-2" style="margin-top:10px;">
                  <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.openQrPassDialog('parking', '${this.escapeHtml(r.id)}')">
                    ${UI_ICONS.qrCode}<span>Show QR</span>
                  </button>
                  <button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.handleParkingCheckIn('${r.id}')">Check In (Enter)</button>
                </div>
                <div class="action-row-2" style="margin-top:6px;">
                  <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handleSensorMismatch('${r.hubId}', '${r.slotCode}')">Demo: Sensor Error</button>
                  <button type="button" class="btn btn-sm btn-danger" onclick="window.appUI.handleParkingCancel('${r.id}')">Cancel</button>
                </div>
              `
                : r.state === 'ACTIVE'
                ? `
                <div class="item-card-footer" style="margin-top:10px;">
                  <button type="button" class="btn btn-sm btn-sky btn-block" onclick="window.appUI.handleParkingCheckOut('${r.id}')">Check Out (Leave)</button>
                </div>
              `
                : ''
            }
          </div>
        `;
          })
          .join('')}
      </div>
      `
      }
    `;
  }

  handleExpireParkingHolds() {
    try {
      const expired = this.controller.parkingService.expireOverdueHolds(new Date('2026-11-14T23:59:00'));
      this.refreshAll();
      this.showToast(
        expired.length > 0
          ? `Expired ${expired.length} unclaimed parking hold(s) past 15-minute window.`
          : 'No unclaimed parking holds are currently overdue.',
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleSensorMismatch(hubId, slotCode) {
    try {
      const res = this.controller.sensorAdapter.reportSensorMismatch({
        hubId,
        slotCode,
        disagreementMinutes: 3
      });
      this.refreshAll();
      this.showToast(
        `Sensor mismatch on ${slotCode}: marked NEEDS_CHECK, alerted Operator${
          res.reassignedSlotCode ? `, and moved booking to ${res.reassignedSlotCode}` : ''
        }.`,
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleParkingCheckIn(id) {
    try {
      const res = this.controller.parkingService.checkIn(id);
      this.refreshAll();
      this.showToast(`QR Check-In verified for ${res.id} at slot ${res.slotCode} (State: Active).`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleParkingCheckOut(id) {
    try {
      const res = this.controller.parkingService.checkOut(id);
      this.refreshAll();
      this.showToast(`Checked out of ${res.slotCode} (${res.id} completed). Hub slot released!`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleParkingCancel(id) {
    try {
      const res = this.controller.parkingService.cancelReservation(id);
      this.refreshAll();
      this.showToast(`Cancelled reservation ${res.id}. Full refund of ${res.estimatedFee.toLocaleString()} VND credited!`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-05: smart ev charging request
  renderSCR05(state) {
    const sortedHubs = this.getHubsForActiveSelection(state);
    const curSoc = Number(this.chgCur) || 0;
    const tgtSoc = Number(this.chgTgt) || 0;
    const rateKw = Number(this.chgRate) || DefaultEvChargingConfig.maxChargingRateKw;
    const deltaSoc = Math.max(0, tgtSoc - curSoc);
    const estKwh = Number(((deltaSoc / 100) * DefaultEvChargingConfig.batteryCapacityKwh).toFixed(2));
    const estCost = Math.round(estKwh * state.tariffPolicy.chargingPerKwhOffPeakVnd);
    const estMins = estKwh > 0 ? Math.max(1, Math.round((estKwh / rateKw) * 60)) : 0;
    return `
      <div class="grid-2">
        <div class="card left-stripe-blue">
          <div class="card-header">
            <span class="card-title">Book EV Charger</span>
            <span class="state-badge state-SCHEDULED">Smart Queue</span>
          </div>
          <div class="form-grid">
            <div class="form-group">
              <label for="chg-hub">Hub</label>
              <select id="chg-hub" onchange="window.appUI.selectedHubId = this.value">
                ${sortedHubs
                  .map(
                    (h) =>
                      `<option value="${h.id}" ${h.id === this.selectedHubId ? 'selected' : ''}>${h.name} (${h.currentGridLoadKw}/${h.maxGridPowerKw} kW)</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="chg-model">Vehicle Model</label>
              <input type="text" id="chg-model" value="${this.escapeHtml(this.chgModel)}" oninput="window.appUI.chgModel = this.value" />
            </div>
            <div class="form-group">
              <label for="chg-cur">Current Battery (%)</label>
              <input type="number" id="chg-cur" value="${curSoc}" min="5" max="90" onchange="window.appUI.chgCur = Number(this.value); window.appUI.renderScreen()" />
            </div>
            <div class="form-group">
              <label for="chg-tgt">Target Battery (%)</label>
              <input type="number" id="chg-tgt" value="${tgtSoc}" min="30" max="100" onchange="window.appUI.chgTgt = Number(this.value); window.appUI.renderScreen()" />
            </div>
            <div class="form-group">
              <label for="chg-dep">Departure Time</label>
              <input type="datetime-local" id="chg-dep" value="${this.escapeHtml(this.chgDep)}" onchange="window.appUI.chgDep = this.value" />
            </div>
            <div class="form-group">
              <label for="chg-rate">Charger Power</label>
              <select id="chg-rate" onchange="window.appUI.chgRate = this.value; window.appUI.renderScreen()">
                <option value="2.2" ${this.chgRate === '2.2' ? 'selected' : ''}>2.2 kW Standard</option>
                <option value="3.3" ${this.chgRate === '3.3' ? 'selected' : ''}>3.3 kW Fast</option>
                <option value="6.6" ${this.chgRate === '6.6' ? 'selected' : ''}>6.6 kW Rapid</option>
              </select>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-block" onclick="window.appUI.handleSubmitCharging()">
            Book Charger (${estCost.toLocaleString()} VND)
          </button>
          <div class="item-sub" style="margin-top:8px; text-align:center;">
            ${
              deltaSoc > 0
                ? `Est. ${estKwh} kWh (~${estMins} mins at ${rateKw} kW • ${state.tariffPolicy.chargingPerKwhOffPeakVnd.toLocaleString()} VND/kWh)`
                : 'Target battery must be higher than current battery'
            }
          </div>
        </div>

        <div class="card left-stripe-rose">
          <div class="card-header">
            <span class="card-title">Rates &amp; Queue Rules</span>
          </div>
          <div class="kv-list">
            <div class="kv-row">
              <span class="kv-label">Off-Peak Rate</span>
              <span class="kv-val" style="color:var(--emerald); font-weight:700;">${state.tariffPolicy.chargingPerKwhOffPeakVnd.toLocaleString()} VND / kWh</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Peak Rate</span>
              <span class="kv-val">${state.tariffPolicy.chargingPerKwhPeakVnd.toLocaleString()} VND / kWh</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Queue Order</span>
              <span class="kv-val">Lower battery (5% group) &amp; leaving &lt;= 30m first</span>
            </div>
            <div class="kv-row">
              <span class="kv-label">Peak Cap</span>
              <span class="kv-val">Capped at 80% when hub power is full</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  handleSubmitCharging() {
    try {
      const state = this.controller.getStateSnapshot();
      const req = this.controller.chargingService.submitChargingRequest({
        userId: state.currentUser.id,
        hubId: document.getElementById('chg-hub').value,
        vehicleType: document.getElementById('chg-model').value,
        currentSoc: Number(document.getElementById('chg-cur').value),
        targetSoc: Number(document.getElementById('chg-tgt').value),
        departureTime: document.getElementById('chg-dep').value,
        maxChargingRateKw: Number(document.getElementById('chg-rate').value)
      });
      this.activeScreenId = 'SCR-06';
      this.refreshAll();
      this.showToast(`Booked charger ${req.chargerId} (${req.id}) — est. ${req.estimatedCost.toLocaleString()} VND.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-06: charging monitor
  formatPlainChargingNote(c) {
    const rankMatch = String(c.priorityReason || '').match(/Rank #(\d+)\/(\d+)/i);
    const prefix = rankMatch ? `Queue #${rankMatch[1]} of ${rankMatch[2]}` : 'Queue order';
    const bandStart = c.socBand * 5;
    const bandEnd = bandStart + 4;
    const reasons = [];
    if (c.currentSoc < 30) {
      reasons.push('low battery priority (<30%)');
    } else {
      reasons.push(`${bandStart}–${bandEnd}% battery group`);
    }
    if (c.laxityHours <= 0.5) {
      reasons.push('leaving within 30m');
    }
    if (c.throttledByGrid) {
      reasons.push('power reduced (hub busy)');
    }
    if (c.cutoffAt80Applied) {
      reasons.push('capped at 80% (peak)');
    }
    return `${prefix}: ${reasons.join(', ')}`;
  }

  renderSCR06(state, isOperatorView = false) {
    const showAllMode = isOperatorView || state.currentUser.role === 'OPERATOR';
    const myRequests = state.chargingRequests.filter((c) => c.userId === state.currentUser.id);
    const visibleRequests = showAllMode || this.chargingViewFilter === 'ALL' ? state.chargingRequests : myRequests;

    return `
      <div class="section-header-bar">
        <h3 class="section-heading-title">${showAllMode ? `Charging Sessions (${visibleRequests.length})` : 'Charging Queue'}</h3>
        ${
          showAllMode
            ? ''
            : `<button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.navigate('SCR-05')">+ Book Charger</button>`
        }
      </div>

      ${
        !showAllMode
          ? `
        <div class="explore-filter-header" style="margin-bottom:10px;">
          <div class="campus-filter-bar" role="tablist" aria-label="Filter charging sessions" style="grid-template-columns: 1fr 1fr;">
            <button
              type="button"
              role="tab"
              aria-selected="${this.chargingViewFilter === 'MINE'}"
              class="campus-filter-pill ${this.chargingViewFilter === 'MINE' ? 'active' : ''}"
              onclick="window.appUI.chargingViewFilter = 'MINE'; window.appUI.renderScreen()"
            >
              My Sessions (${myRequests.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected="${this.chargingViewFilter === 'ALL'}"
              class="campus-filter-pill ${this.chargingViewFilter === 'ALL' ? 'active' : ''}"
              onclick="window.appUI.chargingViewFilter = 'ALL'; window.appUI.renderScreen()"
            >
              All Hub Queue (${state.chargingRequests.length})
            </button>
          </div>
        </div>
      `
          : ''
      }

      ${
        visibleRequests.length === 0
          ? `<div class="card"><div class="item-sub">You have no charging sessions yet. Book a charger or switch to All Hub Queue to view station activity.</div></div>`
          : `
      <div class="session-card-grid">
        ${visibleRequests
          .map((c) => {
            const canControl = showAllMode || c.userId === state.currentUser.id;
            return `
          <div class="item-card left-stripe-blue">
            <div class="item-card-top">
              <div>
                <div class="item-title">${this.formatVehicleTypeLabel(c.vehicleType)}</div>
                ${this.renderMetaRow([`<span class="code-chip">${this.escapeHtml(c.id)}</span>`, this.escapeHtml(c.userName)])}
              </div>
              <span class="state-badge state-${c.state}">${this.formatStateLabel(c.state)}</span>
            </div>

            <div class="meta-row" style="margin: 6px 0 8px; color:var(--bk-blue); font-weight:600;">
              <span class="meta-item">${this.escapeHtml(c.hubName)}</span>
              <span class="meta-item"><span class="code-chip">${this.escapeHtml(c.chargerId)}</span></span>
            </div>

            <div class="soc-progress-box">
              <div style="display:flex; justify-content:space-between; align-items:baseline; gap:8px;">
                <span class="num-tabular" style="font-size:0.875rem; font-weight:700; color:var(--ink); display:inline-flex; align-items:center; flex-wrap:wrap; gap:2px;">
                  <span>${c.currentSoc}%</span>
                  <span class="inline-arrow">${UI_ICONS.arrowRight}</span>
                  <span>${c.targetSoc}%</span>
                  <span style="font-weight:500; color:var(--cocoa-muted); font-size:0.75rem; margin-left:4px;">(${c.energyNeededKwh} kWh)</span>
                </span>
                <span class="num-tabular" style="font-size:0.75rem; font-weight:700; color:var(--burgundy); white-space:nowrap;">${c.estimatedCost.toLocaleString()} VND</span>
              </div>
              <div class="progress-bar">
                <div class="progress-fill" style="width:${c.currentSoc}%"></div>
              </div>
            </div>

            <div class="pill-row" style="margin-top:8px;">
              <span class="meta-pill">${c.allocatedPowerKw > 0 ? `Power <strong class="num-tabular">${c.allocatedPowerKw} kW</strong>` : 'Waiting for power'}</span>
              <span class="meta-pill">Time spare <strong class="num-tabular">${c.laxityHours}h</strong></span>
              ${c.throttledByGrid ? `<span class="meta-pill">Power reduced</span>` : ''}
              ${c.cutoffAt80Applied ? `<span class="meta-pill">80% peak cap</span>` : ''}
            </div>

            <div class="priority-reason-box">
              ${this.escapeHtml(this.formatPlainChargingNote(c))}
            </div>

            ${
              !canControl
                ? ''
                : c.state === 'SCHEDULED' || c.state === 'REQUESTED' || c.state === 'WAITING'
                ? `
                <div class="item-card-footer" style="margin-top:10px;">
                  <button type="button" class="btn btn-sm btn-primary btn-block" onclick="window.appUI.handleStartCharge('${c.id}')">Start Charging</button>
                </div>
              `
                : c.state === 'CHARGING'
                ? `
                <div class="action-row-2" style="margin-top:10px;">
                  <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handleChargerFault('${c.id}')">Report Fault</button>
                  <button type="button" class="btn btn-sm btn-sky" onclick="window.appUI.handleCompleteCharge('${c.id}')">Stop &amp; Unplug</button>
                </div>
              `
                : c.state === 'PAUSED' || c.state === 'PREEMPTED'
                ? `
                <div class="item-card-footer" style="margin-top:10px;">
                  <button type="button" class="btn btn-sm btn-primary btn-block" onclick="window.appUI.handleResumeCharge('${c.id}')">Resume</button>
                </div>
              `
                : ''
            }
          </div>
        `;
          })
          .join('')}
      </div>
      `
      }
    `;
  }

  handleStartCharge(id) {
    try {
      const req = this.controller.chargingService.startChargingSession(id);
      this.refreshAll();
      this.showToast(`Session ${req.id} is now charging at ${req.allocatedPowerKw} kW.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleResumeCharge(id) {
    try {
      const req = this.controller.chargingService.resumeChargingSession(id);
      this.refreshAll();
      this.showToast(`Resumed session ${req.id} at ${req.allocatedPowerKw} kW.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleChargerFault(id) {
    try {
      const res = this.controller.chargingService.handleChargerFault(id);
      this.refreshAll();
      this.showToast(
        `Charger fault on ${res.faultedChargerId}: recorded ${res.request.energyDeliveredKwh} kWh and ${
          res.replacementChargerId ? `reassigned to ${res.replacementChargerId}` : `transitioned to ${res.request.state}`
        }.`,
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleCompleteCharge(id) {
    try {
      const req = this.controller.chargingService.completeChargingSession(id);
      this.refreshAll();
      this.showToast(`Session ${req.id} completed! Battery reached ${req.currentSoc}% SoC.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-07: thuê và trả xe điện dùng chung
  renderSCR07(state) {
    const sortedVehicles = this.getVehiclesForActiveSelection(state);
    const hubMap = {};
    state.hubs.forEach((h) => {
      hubMap[h.id] = h;
    });

    return `
      <div class="grid-2">
        <div>
          <div class="section-header-bar">
            <div>
              <h3 class="section-heading-title">Campus Shared Bikes</h3>
              <p class="item-sub" style="margin-top:2px;">Pay 30m deposit to unlock; final fare settles on dock return.</p>
            </div>
            <span class="state-badge state-AVAILABLE">${sortedVehicles.filter((v) => v.isReservable(30)).length} Ready</span>
          </div>
          <div class="stack-list">
            ${sortedVehicles
              .map((v) => {
                const vHub = hubMap[v.hubId];
                const isReady = v.isReservable(30);
                return `
              <div class="item-card left-stripe-blue">
                <div class="item-card-top">
                  <div>
                    <div class="item-title">${this.escapeHtml(v.model)}</div>
                    ${this.renderMetaRow([
                      `<span class="code-chip">${this.escapeHtml(v.code)}</span>`,
                      this.formatVehicleTypeLabel(v.type),
                      vHub ? this.escapeHtml(vHub.name) : this.escapeHtml(v.hubId)
                    ])}
                  </div>
                  <span class="state-badge state-${isReady ? 'CONFIRMED' : 'ACTIVE'}">${this.formatStateLabel(v.status)}</span>
                </div>

                <div class="pill-row" style="margin-top:6px;">
                  <span class="meta-pill">Status: <strong>${this.formatStateLabel(v.usageState)}</strong></span>
                  <span class="meta-pill">Condition: <strong>${this.formatStateLabel(v.technicalState)}</strong></span>
                  <span class="meta-pill">Battery: <strong>${this.formatStateLabel(v.energyState)}</strong></span>
                </div>

                <div style="margin: 8px 0 6px;">
                  <div style="display:flex; justify-content:space-between; font-size:0.75rem; gap:8px;">
                    <span>Battery: <strong class="num-tabular">${v.soc}%</strong> <span class="num-tabular" style="color:var(--cocoa-muted);">(${v.rangeKm} km • min 30%)</span></span>
                    <span class="num-tabular" style="font-weight:700; color:var(--burgundy); white-space:nowrap;">${v.ratePer30Min.toLocaleString()} VND / 30m</span>
                  </div>
                  <div class="progress-bar"><div class="progress-fill" style="width:${v.soc}%"></div></div>
                </div>

                ${
                  isReady
                    ? `
                    <div class="action-row-2" style="margin-top:8px;">
                      <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.openQrPassDialog('vehicle', '${this.escapeHtml(v.id)}')">
                        ${UI_ICONS.qrCode}<span>Bike QR</span>
                      </button>
                      <button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.handleRentVehicle('${v.id}')">Rent Now (30m)</button>
                    </div>
                  `
                    : ''
                }
              </div>
            `;
              })
              .join('')}
          </div>
        </div>

        <div>
          <div class="section-header-bar">
            <h3 class="section-heading-title">My Rides</h3>
          </div>
          <div class="stack-list">
            ${(() => {
              const visibleRentals =
                state.currentUser.role === 'OPERATOR'
                  ? state.vehicleRentals
                  : state.vehicleRentals.filter((r) => r.userId === state.currentUser.id);
              if (visibleRentals.length === 0) {
                return `<div class="card"><div class="item-sub">No bike or scooter rides yet.</div></div>`;
              }
              return visibleRentals
                .map(
                  (r) => `
              <div class="item-card ${r.state === 'IN_USE' ? 'left-stripe-blue' : 'left-stripe-rose'}">
                <div class="item-card-top">
                  <div>
                    <div class="item-title"><span class="nowrap">${this.escapeHtml(r.vehicleCode)}</span> <span style="font-weight:500; color:var(--cocoa-muted); font-size:0.75rem;">(${this.formatVehicleTypeLabel(r.vehicleType)})</span></div>
                    ${this.renderMetaRow(['Rental', `<span class="code-chip">${this.escapeHtml(r.id)}</span>`])}
                  </div>
                  <span class="state-badge state-${r.state}">${this.formatStateLabel(r.state)}</span>
                </div>

                <div class="route-box">
                  <span>${this.escapeHtml(r.originHubName)}</span>
                  <span class="inline-arrow">${UI_ICONS.arrowRight}</span>
                  <span>${this.escapeHtml(r.destinationHubName || 'In Transit')}</span>
                </div>

                <div class="pill-row">
                  <span class="meta-pill">Unlock PIN <strong class="code-chip">${this.escapeHtml(r.unlockPin)}</strong></span>
                  <span class="meta-pill">Fee <strong class="num-tabular">${(r.state === 'COMPLETED' && r.actualCost > 0 ? r.actualCost : r.estimatedCost).toLocaleString()} VND</strong></span>
                </div>

                ${
                  r.state === 'IN_USE'
                    ? `
                    <div class="action-row-2" style="margin-top:10px;">
                      <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.openQrScannerDialog('scan', 'rental')">
                        ${UI_ICONS.qrScan}<span>Scan Dock QR</span>
                      </button>
                      <button type="button" class="btn btn-sm btn-sky" onclick="window.appUI.handleReturnVehicle('${r.id}', 'HUB-LTK-B4')">
                        Return B4-B6 Hub
                      </button>
                    </div>
                  `
                    : ''
                }
              </div>
            `
                )
                .join('');
            })()}
          </div>
        </div>
      </div>
      ${state.currentUser && state.currentUser.role === 'STUDENT' ? this.renderStudentIssueReportSection(state) : ''}
    `;
  }

  handleRentVehicle(vehicleId) {
    try {
      const state = this.controller.getStateSnapshot();
      const rental = this.controller.rentalService.rentVehicle({
        userId: state.currentUser.id,
        vehicleId,
        plannedDurationMins: 30
      });
      this.refreshAll();
      this.showToast(`Unlocked ${rental.vehicleCode}. PIN: ${rental.unlockPin} (State: In Use).`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleReturnVehicle(rentalId, destinationHubId) {
    try {
      const rental = this.controller.rentalService.returnVehicle({ rentalId, destinationHubId });
      this.refreshAll();
      this.showToast(`Returned ${rental.vehicleCode} to ${rental.destinationHubName} (State: Completed).`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-08: ví bkpay và lịch sử giao dịch
  renderSCR08(state) {
    return `
      <div class="grid-2">
        <div class="card left-stripe-blue">
          <div class="card-header">
            <span class="card-title">BKPay Wallet</span>
            <span class="state-badge state-ACTIVE">Linked</span>
          </div>
          <div class="wallet-balance-box">
            <div class="kpi-label">Balance</div>
            <div class="kpi-value" style="color:var(--burgundy);">${state.currentUser.walletBalance.toLocaleString()} VND</div>
            ${this.renderMetaRow([
              this.escapeHtml(state.currentUser.name),
              `ID <span class="code-chip">${this.escapeHtml(state.currentUser.studentId)}</span>`
            ])}
          </div>
          <div class="form-group" style="margin-bottom:16px;">
            <label for="wallet-amount">Top-Up Amount (10,000 – 10,000,000 VND)</label>
            <input type="number" id="wallet-amount" value="50000" min="10000" max="10000000" step="10000" />
          </div>
          <div class="action-row-2">
            <button type="button" class="btn btn-primary" onclick="window.appUI.handleTopUp()">Top Up</button>
            <button type="button" class="btn btn-blush" onclick="document.getElementById('wallet-amount').value=100000; window.appUI.handleTopUp()">+100,000 VND</button>
          </div>
          <div style="margin-top:8px;">
            <button type="button" class="btn btn-sm btn-outline btn-block" onclick="window.appUI.openQrPassDialog('vietqr', '${this.escapeHtml(state.currentUser.id)}')">
              ${UI_ICONS.qrCode}<span>Show VietQR</span>
            </button>
          </div>
        </div>

        <div>
          <div class="section-header-bar">
            <h3 class="section-heading-title">Transactions</h3>
            <span class="state-badge state-CONFIRMED">${state.transactions.length} items</span>
          </div>
          <div class="stack-list">
            ${state.transactions
              .map((t) => {
                const cat = this.formatTxCategory(t.type);
                const isPos = t.amount >= 0;
                const absAmt = Math.abs(t.amount).toLocaleString();
                const signedAmt = `${isPos ? '+' : '−'}${absAmt} VND`;
                return `
              <div class="item-card ledger-card">
                <div class="ledger-row">
                  <div class="ledger-icon-box ${cat.toneClass}" aria-hidden="true">
                    ${cat.icon}
                  </div>
                  <div class="ledger-main">
                    <div class="ledger-title">${this.formatRichInlineText(t.description)}</div>
                    <div class="ledger-meta">
                      <span class="cat-chip ${cat.toneClass}">${cat.label}</span>
                      <span class="date-nowrap">${this.formatDateTimeShort(t.timestamp)}</span>
                      <span class="code-chip">${this.escapeHtml(t.id)}</span>
                    </div>
                  </div>
                  <div class="ledger-right">
                    <div class="ledger-amount ${isPos ? 'pos' : 'neg'}">${signedAmt}</div>
                    <div class="ledger-balance">Bal: ${t.balanceAfter.toLocaleString()} VND</div>
                  </div>
                </div>
              </div>
            `;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  handleTopUp() {
    try {
      const state = this.controller.getStateSnapshot();
      const amount = Number(document.getElementById('wallet-amount').value);
      const res = this.controller.authService.topUpWallet(state.currentUser.id, amount);
      this.refreshAll();
      this.showToast(`Topped up ${amount.toLocaleString()} VND! New balance: ${res.user.walletBalance.toLocaleString()} VND.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-09: danh sách lệnh điều phối cho nhân viên
  renderTransferTaskList(tasks, headingTitle = 'Transfer Tasks', showExpireBtn = true) {
    return `
      <div class="section-header-bar">
        <h3 class="section-heading-title">${this.escapeHtml(headingTitle)}</h3>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          ${
            showExpireBtn
              ? `<button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handleExpireRedistributionTasks()">Check Expired (&gt;30m)</button>`
              : ''
          }
          <span class="state-badge state-ASSIGNED">${tasks.length} tasks</span>
        </div>
      </div>

      ${
        tasks.length === 0
          ? `<div class="card"><div class="item-sub">No active transfers right now.</div></div>`
          : `
      <div class="session-card-grid">
        ${tasks
          .map(
            (t) => `
          <div class="item-card ${t.priority === 'URGENT' || t.priority === 'HIGH' ? 'left-stripe-rose' : 'left-stripe-blue'}">
            <div class="item-card-top">
              <div>
                <div class="item-title"><span class="num-tabular">${t.quantity}</span> × ${this.formatVehicleTypeLabel(t.vehicleType)}</div>
                ${this.renderMetaRow([
                  `<span class="code-chip">${this.escapeHtml(t.id)}</span>`,
                  this.escapeHtml(t.assignedStaffName),
                  `${t.travelTimeMinutes || 12}m`
                ])}
              </div>
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; justify-content:flex-end;">
                <span class="state-badge state-${t.priority === 'URGENT' ? 'CRITICAL' : 'WARNING'}">${this.formatStateLabel(t.priority)}</span>
                <span class="state-badge state-${t.state}">${this.formatStateLabel(t.state)}</span>
              </div>
            </div>

            <div class="route-box">
              <span><strong>${this.escapeHtml(t.sourceHubName)}</strong></span>
              <span class="inline-arrow">${UI_ICONS.arrowRight}</span>
              <span><strong>${this.escapeHtml(t.targetHubName)}</strong></span>
            </div>

            <div class="item-sub" style="margin-top:6px;">
              ${this.formatRichInlineText(t.reason)}
              ${
                t.state === 'PARTIALLY_COMPLETED'
                  ? `<div style="margin-top:4px; color:var(--burgundy); font-weight:600;">Delivered ${t.deliveredQuantity}/${t.quantity} (${t.failedQuantity} returned — ${this.escapeHtml(t.failureReason)})</div>`
                  : t.state === 'FAILED' || t.state === 'EXPIRED'
                  ? `<div style="margin-top:4px; color:var(--burgundy); font-weight:600;">${this.escapeHtml(t.failureReason)}</div>`
                  : ''
              }
            </div>

            ${
              !['COMPLETED', 'PARTIALLY_COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(t.state)
                ? `
                <div class="item-card-footer" style="margin-top:10px;">
                  <button type="button" class="btn btn-sm btn-primary btn-block" onclick="window.appUI.handleAdvanceTask('${t.id}')">
                    ${
                      t.state === 'CREATED' || t.state === 'PENDING'
                        ? 'Accept'
                        : t.state === 'ASSIGNED' || t.state === 'PICKING_UP'
                        ? 'Pick Up'
                        : 'Drop Off'
                    }
                  </button>
                </div>
                <div class="action-row-3" style="margin-top:6px;">
                  ${
                    t.quantity > 1
                      ? `<button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handlePartialTask('${t.id}', ${Math.max(1, t.quantity - 1)})">Partial (${Math.max(1, t.quantity - 1)}/${t.quantity})</button>`
                      : ''
                  }
                  <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handleFailTask('${t.id}')">Failed</button>
                  <button type="button" class="btn btn-sm btn-danger" onclick="window.appUI.handleCancelTask('${t.id}')">Cancel</button>
                </div>
              `
                : ''
            }
          </div>
        `
          )
          .join('')}
      </div>
      `
      }
    `;
  }

  renderSCR09(state) {
    return this.renderTransferTaskList(state.redistributionTasks, 'Transfer Tasks', true);
  }

  handleAdvanceTask(taskId) {
    try {
      const task = this.controller.redistributionService.advanceTaskState(taskId);
      this.refreshAll();
      this.showToast(`Task ${task.id} updated: ${this.formatStateLabel(task.state)}.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handlePartialTask(taskId, deliveredQty) {
    try {
      const task = this.controller.redistributionService.completeTaskPartially(taskId, {
        deliveredQuantity: deliveredQty,
        failureReason: '1 vehicle dock bay obstructed during drop-off'
      });
      this.refreshAll();
      this.showToast(
        `Task ${task.id}: delivered ${task.deliveredQuantity}/${task.quantity} (${task.failedQuantity} returned).`,
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleFailTask(taskId) {
    try {
      const task = this.controller.redistributionService.failTask(taskId, 'Carrier vehicle or route obstacle reported');
      this.refreshAll();
      this.showToast(`Task ${task.id} marked Failed. Held vehicles released.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleCancelTask(taskId) {
    try {
      const task = this.controller.redistributionService.cancelTask(taskId);
      this.refreshAll();
      this.showToast(`Task ${task.id} cancelled.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleExpireRedistributionTasks() {
    try {
      const expired = this.controller.redistributionService.expireUnacceptedTasks(new Date('2026-11-15T00:00:00Z'));
      this.refreshAll();
      this.showToast(
        expired.length > 0
          ? `Expired ${expired.length} unaccepted task(s) past 30 mins.`
          : 'No unaccepted tasks past 30 mins.',
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-10: cập nhật tiến độ vận chuyển xe giữa các hub
  renderSCR10(state) {
    const openTasks = state.redistributionTasks.filter(
      (t) => !['COMPLETED', 'PARTIALLY_COMPLETED', 'FAILED', 'CANCELLED', 'EXPIRED'].includes(t.state)
    );
    return `
      ${this.renderTransferTaskList(openTasks, 'In-Progress Transfers', false)}
      <div class="section-header-bar" style="margin-top:14px;">
        <h3 class="section-heading-title">Hub Dock Space</h3>
        <span class="state-badge state-ONLINE">${state.hubs.length} Hubs</span>
      </div>
      <div class="grid-2">
        ${state.hubs
          .map(
            (h) => `
          <div class="item-card left-stripe-blue">
            <div class="item-card-top">
              <div>
                <div class="item-title">${this.escapeHtml(h.name)}</div>
                ${this.renderMetaRow([`<span class="code-chip">${this.escapeHtml(h.code)}</span>`, `Min keep: ${h.minSourceStock}`])}
              </div>
              <span class="state-badge state-AVAILABLE">${h.availableVehicleDockBays} Free Docks</span>
            </div>
            <div class="pill-row" style="margin-top:6px;">
              <span class="meta-pill">Bikes <strong class="num-tabular">${h.availableEBikes}</strong></span>
              <span class="meta-pill">Scooters <strong class="num-tabular">${h.availableEScooters}</strong></span>
              <span class="meta-pill">Used <strong class="num-tabular">${h.totalSharedVehicles}/${h.vehicleCapacity}</strong></span>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  // scr-11: báo cáo hư hỏng và bảo trì thiết bị
  renderSCR11(state) {
    return `
      <div class="grid-2">
        <div class="card left-stripe-rose">
          <div class="card-header">
            <span class="card-title">New Fault Report</span>
          </div>
          <p class="item-sub" style="margin-bottom:12px;">Reporting a fault pauses new bookings on that bike or charger until fixed.</p>
          <div class="form-grid">
            <div class="form-group">
              <label for="mnt-hub">Hub</label>
              <select id="mnt-hub">
                ${state.hubs.map((h) => `<option value="${h.id}">${h.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="mnt-asset">Device Code</label>
              <input type="text" id="mnt-asset" value="BK-SCT-08" />
            </div>
            <div class="form-group">
              <label for="mnt-type">Issue Type</label>
              <select id="mnt-type">
                <option value="BRAKE_SENSOR_FAULT">Brake / Motor Sensor Fault</option>
                <option value="CHARGER_RELAY_FAULT">Charger Relay Overheat</option>
                <option value="BATTERY_BMS_LOCK">Battery BMS Lockout</option>
              </select>
            </div>
            <div class="form-group">
              <label for="mnt-sev">Severity</label>
              <select id="mnt-sev">
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
                <option value="MEDIUM">Medium</option>
              </select>
            </div>
          </div>
          <div class="form-group" style="margin-bottom:16px;">
            <label for="mnt-desc">Notes</label>
            <textarea id="mnt-desc" rows="2">Rear brake cable loose during shift check.</textarea>
          </div>
          <button type="button" class="btn btn-primary btn-block" onclick="window.appUI.handleReportMaintenance()">Submit Report</button>
        </div>

        <div>
          <div class="section-header-bar">
            <h3 class="section-heading-title">Fault Tickets</h3>
            <span class="state-badge state-OPEN">${state.maintenanceTickets.length} total</span>
          </div>
          <div class="stack-list">
            ${state.maintenanceTickets
              .map(
                (m) => `
              <div class="item-card ${m.status === 'OPEN' ? 'left-stripe-rose' : 'left-stripe-blue'}">
                <div class="item-card-top">
                  <div>
                    <div class="item-title">${this.formatIssueTypeLabel(m.issueType)}</div>
                    ${this.renderMetaRow([
                      `<span class="code-chip">${this.escapeHtml(m.assetCode)}</span>`,
                      `<span class="code-chip">${this.escapeHtml(m.id)}</span>`,
                      this.escapeHtml(m.hubName)
                    ])}
                  </div>
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; justify-content:flex-end;">
                    <span class="state-badge state-${m.severity}">${this.formatStateLabel(m.severity)}</span>
                    <span class="state-badge state-${m.status}">${this.formatStateLabel(m.status)}</span>
                  </div>
                </div>
                <div class="item-sub" style="margin-top:6px; color:var(--ink);">
                  ${this.formatRichInlineText(m.description)}
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  handleReportMaintenance() {
    try {
      const ticket = this.controller.redistributionService.reportMaintenance({
        hubId: document.getElementById('mnt-hub').value,
        assetCode: document.getElementById('mnt-asset').value,
        issueType: document.getElementById('mnt-type').value,
        severity: document.getElementById('mnt-sev').value,
        description: document.getElementById('mnt-desc').value
      });
      this.refreshAll();
      this.showToast(`Ticket ${ticket.id} logged for ${ticket.assetCode}.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-12: bàn giao ca và kiểm kê trạm
  renderSCR12(state) {
    return `
      <div class="section-header-bar">
        <h3 class="section-heading-title">Hub Stock Check</h3>
        <span class="state-badge state-ONLINE">${state.hubs.length} Hubs</span>
      </div>

      <div class="stack-list">
        ${state.hubs
          .map((h) => {
            const okChargers = Object.values(h.chargerStates || {}).filter((st) => st !== 'OUT_OF_SERVICE').length || h.totalChargers;
            return `
          <div class="item-card left-stripe-blue">
            <div class="item-card-top">
              <div>
                <div class="item-title">${this.escapeHtml(h.name)}</div>
                ${this.renderMetaRow([`<span class="code-chip">${this.escapeHtml(h.code)}</span>`, this.escapeHtml(h.campus)])}
              </div>
              <span class="state-badge state-${h.status}">${this.formatStateLabel(h.status)}</span>
            </div>

            <div class="stat-mini-grid">
              <div class="stat-mini-box">
                <div class="stat-mini-label">Bikes / Scooters</div>
                <div class="stat-mini-val num-tabular" style="color:var(--bk-blue);">${h.availableEBikes} / ${h.availableEScooters}</div>
                <div class="stat-mini-sub">Min keep: ${h.minSourceStock}</div>
              </div>
              <div class="stat-mini-box">
                <div class="stat-mini-label">Free Docks</div>
                <div class="stat-mini-val num-tabular" style="color:var(--emerald);">${h.availableVehicleDockBays}</div>
                <div class="stat-mini-sub">${h.totalSharedVehicles}/${h.vehicleCapacity} used</div>
              </div>
              <div class="stat-mini-box">
                <div class="stat-mini-label">Chargers OK</div>
                <div class="stat-mini-val num-tabular" style="color:var(--burgundy);">${okChargers}/${h.totalChargers}</div>
                <div class="stat-mini-sub">Parking free: ${h.availableParkingSlots}</div>
              </div>
            </div>
          </div>
        `;
          })
          .join('')}
      </div>
    `;
  }

  // scr-13: màn hình giám sát telemetry và chạy mô phỏng what-if
  renderSCR13(state) {
    const latestSim = state.simulationSnapshots && state.simulationSnapshots[0];
    return `
      <div class="section-header-bar" style="margin-bottom:12px;">
        <div>
          <h3 class="section-heading-title" style="font-size:1.125rem;">Live Hub Status</h3>
          <p style="font-size:0.75rem; color:var(--text-muted);">Parking, power load &amp; shared vehicles across all 4 hubs.</p>
        </div>
        <button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.handleTelemetryTick()">Refresh Sensors</button>
      </div>

      <div class="card left-stripe-rose" style="margin-bottom:14px;">
        <div class="card-header">
          <div>
            <span class="card-title">What-If Demand Simulation</span>
            <div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">Tests a 30-min demand surge on a separate copy — live hub numbers do not change until you apply.</div>
          </div>
          <span class="state-badge state-SCHEDULED">Read-Only Preview</span>
        </div>

        <div class="form-grid" style="margin-bottom:10px;">
          <div class="form-group">
            <label for="sim-target-hub">Target Hub</label>
            <select id="sim-target-hub" onchange="window.appUI.simTargetHubId = this.value">
              ${state.hubs
                .map(
                  (h) =>
                    `<option value="${h.id}" ${h.id === this.simTargetHubId ? 'selected' : ''}>${this.escapeHtml(h.name)} (${h.availableEBikes} bikes, ${h.availableVehicleDockBays} free docks)</option>`
                )
                .join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="sim-surge">Demand Scenario (Next 30m)</label>
            <select id="sim-surge" onchange="window.appUI.simSurge = this.value">
              <option value="1.0" ${this.simSurge === '1.0' ? 'selected' : ''}>1.0x — Normal baseline</option>
              <option value="1.35" ${this.simSurge === '1.35' ? 'selected' : ''}>1.35x — Class change rush (+35%)</option>
              <option value="1.6" ${this.simSurge === '1.6' ? 'selected' : ''}>1.6x — Exam / event peak (+60%)</option>
              <option value="2.0" ${this.simSurge === '2.0' ? 'selected' : ''}>2.0x — Heavy surge (+100%)</option>
            </select>
          </div>
        </div>
        <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handleRunSimulation()">Run Simulation</button>

        ${
          latestSim
            ? `
            <div style="margin-top:12px; padding-top:10px; border-top:1px solid var(--border-soft); display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; font-size:0.8125rem;">
              <div>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
                  <span class="code-chip">${this.escapeHtml(latestSim.id)}</span>
                  <span class="state-badge state-${latestSim.applied ? 'COMPLETED' : 'ACTIVE'}">${latestSim.applied ? 'Applied' : 'Ready to Apply'}</span>
                  <span class="code-chip">Valid &lt;= 30m &amp; &lt;= 10% fleet drift</span>
                </div>
                <div>${this.formatRichInlineText(latestSim.recommendation.reason)}</div>
              </div>
              ${
                !latestSim.applied
                  ? `
                  <div style="display:flex; gap:6px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.handleApplySimulation('${latestSim.id}')">Create Transfer</button>
                    <button type="button" class="btn btn-sm btn-outline" onclick="window.appUI.handleTestExpiredSimulation('${latestSim.id}')">Test &gt;30m Expired</button>
                  </div>
                `
                  : ''
              }
            </div>
          `
            : ''
        }
      </div>

      <div class="grid-2">
        ${state.hubs
          .map(
            (h) => `
          <div class="card left-stripe-blue" style="margin-bottom:0;">
            <div class="card-header">
              <span class="card-title">${this.escapeHtml(h.name)} <span class="code-chip">${this.escapeHtml(h.code)}</span></span>
              <span class="state-badge state-${h.status}">${this.formatStateLabel(h.status)}</span>
            </div>
            <div class="hub-metrics-grid">
              <div>
                <div style="color:var(--text-muted);">Parking</div>
                <strong class="num-tabular">${h.occupiedParkingSlots}/${h.totalParkingSlots} slots (${h.occupancyRatio}%)</strong>
                <div class="progress-bar"><div class="progress-fill" style="width:${h.occupancyRatio}%"></div></div>
              </div>
              <div>
                <div style="color:var(--text-muted);">Power Load</div>
                <strong class="num-tabular">${h.currentGridLoadKw} / ${h.maxGridPowerKw} kW</strong>
                <div class="progress-bar"><div class="progress-fill" style="width:${Math.round((h.currentGridLoadKw / h.maxGridPowerKw) * 100)}%"></div></div>
              </div>
              <div>
                <div style="color:var(--text-muted);">Shared Vehicles</div>
                <strong class="num-tabular">${h.totalSharedVehicles}/${h.vehicleCapacity} (min keep: ${h.minSourceStock})</strong>
              </div>
              <div>
                <div style="color:var(--text-muted);">Temp &amp; Buffer</div>
                ${this.renderMetaRow([
                  `<strong class="num-tabular">${h.temperatureC} °C</strong>`,
                  `Buffer <strong class="num-tabular">${h.returnBufferSlots} slots</strong>`
                ])}
              </div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    `;
  }

  handleTelemetryTick() {
    this.controller.monitoringService.simulateTelemetryTick();
    this.refreshAll();
    this.showToast('Updated live sensor readings across all 4 hubs.', 'success');
  }

  handleRunSimulation() {
    try {
      const hubEl = document.getElementById('sim-target-hub');
      const surgeEl = document.getElementById('sim-surge');
      if (hubEl && hubEl.value) this.simTargetHubId = hubEl.value;
      if (surgeEl && surgeEl.value) this.simSurge = surgeEl.value;
      const snap = this.controller.monitoringService.runWhatIfSimulation({
        targetHubId: this.simTargetHubId || 'HUB-LTK-B4',
        demandSurgeMultiplier: Number(this.simSurge) || 1.35
      });
      this.refreshAll();
      this.showToast(`Simulation ${snap.id} ready (live hub data unchanged).`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleApplySimulation(snapshotId) {
    try {
      const res = this.controller.monitoringService.applyCoordinationRecommendation(snapshotId);
      this.refreshAll();
      this.showToast(`Created transfer ${res.task.id} from simulation ${snapshotId}.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleTestExpiredSimulation(snapshotId) {
    try {
      const future = new Date(Date.now() + 35 * 60 * 1000);
      this.controller.monitoringService.applyCoordinationRecommendation(snapshotId, future);
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-14: grid & charging scheduler
  renderSCR14(state) {
    return `
      <div class="card left-stripe-blue">
        <div class="card-header">
          <div>
            <span class="card-title">Balance Charger Power</span>
            <div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">Priority: 5% battery group → leaving &lt;= 30m → longest wait. Caps at 80% or throttles to 3.3 kW when full.</div>
          </div>
          <span class="state-badge state-ONLINE">Load Cap Active</span>
        </div>
        <div style="display:flex; gap:8px; margin-bottom:4px; flex-wrap:wrap;">
          ${state.hubs
            .map(
              (h) => `
            <button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.handleRunScheduler('${h.id}')">
              Rebalance ${h.code} (${h.currentGridLoadKw}/${h.maxGridPowerKw} kW)
            </button>
          `
            )
            .join('')}
        </div>
      </div>
      ${this.renderSCR06(state, true)}
    `;
  }

  handleRunScheduler(hubId) {
    try {
      const res = this.controller.chargingService.generateSchedule(hubId);
      this.refreshAll();
      this.showToast(
        `${res.hubName}: balanced ${res.scheduledCount} session(s) at ${res.currentGridLoadKw}/${res.maxGridPowerKw} kW.`,
        'success'
      );
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-15: phát hiện lệch xe và tạo lệnh điều chuyển
  renderSCR15(state) {
    return `
      <div class="grid-2">
        <div class="card left-stripe-blue">
          <div class="card-header">
            <span class="card-title">New Vehicle Transfer</span>
          </div>
          <p class="item-sub" style="margin-bottom:12px;">Checks: route &lt;= 20m, keeps min stock at source, free docks at target, max 3 open tasks/staff.</p>
          <div class="form-grid">
            <div class="form-group">
              <label for="rds-src">From Hub</label>
              <select id="rds-src">
                ${state.hubs.map((h) => `<option value="${h.id}">${h.name} (Bikes: ${h.availableEBikes}, Min: ${h.minSourceStock})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="rds-tgt">To Hub</label>
              <select id="rds-tgt">
                ${state.hubs
                  .slice()
                  .reverse()
                  .map((h) => `<option value="${h.id}">${h.name} (Free docks: ${h.availableVehicleDockBays})</option>`)
                  .join('')}
              </select>
            </div>
            <div class="form-group">
              <label for="rds-type">Vehicle Type</label>
              <select id="rds-type">
                <option value="E-BIKE">E-Bike</option>
                <option value="E-SCOOTER">E-Scooter</option>
              </select>
            </div>
            <div class="form-group">
              <label for="rds-qty">Quantity</label>
              <input type="number" id="rds-qty" value="4" min="1" max="15" />
            </div>
          </div>
          <button type="button" class="btn btn-primary" onclick="window.appUI.handleCreateRedistributionTask()">
            Create Transfer
          </button>
        </div>

        <div class="card">
          <div class="card-header">
            <span class="card-title">Hub Stock &amp; Free Docks</span>
            <span class="state-badge state-ONLINE">Live</span>
          </div>
          ${state.hubs
            .map(
              (h) => `
            <div style="margin-bottom:12px;">
              <div class="fleet-fill-row">
                <strong>${this.escapeHtml(h.name)}</strong>
                <span class="num-tabular">${h.totalSharedVehicles}/${h.vehicleCapacity} (${h.availableVehicleDockBays} free • min ${h.minSourceStock})</span>
              </div>
              <div class="progress-bar"><div class="progress-fill" style="width:${h.fleetFillRatio}%"></div></div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
      ${this.renderTransferTaskList(state.redistributionTasks, 'All Transfer Tasks', true)}
    `;
  }

  handleCreateRedistributionTask() {
    try {
      const task = this.controller.redistributionService.createTask({
        sourceHubId: document.getElementById('rds-src').value,
        targetHubId: document.getElementById('rds-tgt').value,
        vehicleType: document.getElementById('rds-type').value,
        quantity: Number(document.getElementById('rds-qty').value),
        priority: 'URGENT',
        reason: 'Operator manual rebalancing dispatch'
      });
      this.refreshAll();
      this.showToast(`Created ${task.id} (${task.quantity} ${this.formatVehicleTypeLabel(task.vehicleType)}) for ${task.assignedStaffName}.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-16: xử lý cảnh báo và phiếu bảo trì
  renderSCR16(state) {
    return `
      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <span id="scr16-alerts-title" class="card-title">System Alerts</span>
            <span class="state-badge state-WARNING">${state.alerts.filter((a) => !a.acknowledged).length} Unread</span>
          </div>
          <div tabindex="0" role="region" aria-labelledby="scr16-alerts-title" class="table-wrapper">
            <table class="data-table">
              <thead><tr><th>ID</th><th>Hub</th><th>Alert</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${state.alerts
                  .map(
                    (a) => `
                  <tr>
                    <td class="nowrap" data-label="ID"><div class="td-val"><span class="code-chip">${this.escapeHtml(a.id)}</span></div></td>
                    <td class="col-hub" data-label="Hub"><div class="td-val">${this.escapeHtml(a.hubName)}</div></td>
                    <td class="col-message" data-label="Alert"><div class="td-val"><span class="state-badge state-${a.severity}">${this.formatStateLabel(a.severity)}</span> ${this.formatRichInlineText(a.message)}</div></td>
                    <td class="nowrap" data-label="Status"><div class="td-val">${a.acknowledged ? 'Read' : 'Unread'}</div></td>
                    <td class="nowrap" data-label="Action"><div class="td-val">
                      ${
                        !a.acknowledged
                          ? `<button type="button" class="btn btn-sm btn-primary" onclick="window.appUI.handleAckAlert('${a.id}')">Confirm</button>`
                          : `<span class="meta-item" style="color:var(--emerald); font-weight:600; font-size:0.75rem;"><span class="inline-icon">${UI_ICONS.check}</span> Done</span>`
                      }
                    </div></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <span id="scr16-maint-title" class="card-title">Repair Tickets</span>
            <span class="state-badge state-OPEN">${state.maintenanceTickets.filter((t) => t.status === 'OPEN').length} Open</span>
          </div>
          <div tabindex="0" role="region" aria-labelledby="scr16-maint-title" class="table-wrapper">
            <table class="data-table">
              <thead><tr><th>ID</th><th>Device</th><th>Issue</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${state.maintenanceTickets
                  .map(
                    (t) => `
                  <tr>
                    <td class="nowrap" data-label="ID"><div class="td-val"><span class="code-chip">${this.escapeHtml(t.id)}</span></div></td>
                    <td class="col-asset" data-label="Device"><div class="td-val"><span class="code-chip">${this.escapeHtml(t.assetCode)}</span><div class="table-subtext">${this.escapeHtml(t.hubName)}</div></div></td>
                    <td class="col-issue" data-label="Issue"><div class="td-val"><strong>${this.formatIssueTypeLabel(t.issueType)}</strong><div class="table-subtext">${this.formatRichInlineText(t.description)}</div></div></td>
                    <td class="nowrap" data-label="Status"><div class="td-val"><span class="state-badge state-${t.status}">${this.formatStateLabel(t.status)}</span></div></td>
                    <td class="nowrap" data-label="Action"><div class="td-val">
                      ${
                        t.status === 'OPEN'
                          ? `<button type="button" class="btn btn-sm btn-sky" onclick="window.appUI.handleResolveTicket('${t.id}')">Mark Fixed</button>`
                          : `<span class="meta-item" style="color:var(--emerald); font-weight:600; font-size:0.75rem;"><span class="inline-icon">${UI_ICONS.check}</span> Closed</span>`
                      }
                    </div></td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  handleAckAlert(id) {
    try {
      this.controller.monitoringService.acknowledgeAlert(id);
      this.refreshAll();
      this.showToast(`Alert ${id} confirmed.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  handleResolveTicket(id) {
    try {
      this.controller.monitoringService.resolveMaintenanceTicket(id);
      this.refreshAll();
      this.showToast(`Ticket ${id} marked fixed & device restored.`, 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-17: cấu hình biểu phí và sức chứa trạm
  renderSCR17(state) {
    const p = state.tariffPolicy;
    return `
      <div class="card left-stripe-blue">
        <div class="card-header">
          <span class="card-title">Service Rates</span>
          <span class="state-badge state-ACTIVE">Active</span>
        </div>
        <div class="form-grid">
          <div class="form-group">
            <label for="tf-park">Parking (VND / hour)</label>
            <input type="number" id="tf-park" value="${p.parkingPerHourVnd}" step="500" />
          </div>
          <div class="form-group">
            <label for="tf-chg-off">Off-Peak Charging (VND / kWh)</label>
            <input type="number" id="tf-chg-off" value="${p.chargingPerKwhOffPeakVnd}" step="100" />
          </div>
          <div class="form-group">
            <label for="tf-chg-pk">Peak Charging (VND / kWh)</label>
            <input type="number" id="tf-chg-pk" value="${p.chargingPerKwhPeakVnd}" step="100" />
          </div>
          <div class="form-group">
            <label for="tf-bike">E-Bike Rental (VND / 30m)</label>
            <input type="number" id="tf-bike" value="${p.eBikePer30MinVnd}" step="1000" />
          </div>
          <div class="form-group">
            <label for="tf-sct">E-Scooter Rental (VND / 30m)</label>
            <input type="number" id="tf-sct" value="${p.eScooterPer30MinVnd}" step="1000" />
          </div>
        </div>
        <button type="button" class="btn btn-primary" onclick="window.appUI.handleSaveTariff()">Save Rates</button>
      </div>
    `;
  }

  handleSaveTariff() {
    try {
      this.controller.monitoringService.updateTariffPolicy({
        parkingPerHourVnd: Number(document.getElementById('tf-park').value),
        chargingPerKwhOffPeakVnd: Number(document.getElementById('tf-chg-off').value),
        chargingPerKwhPeakVnd: Number(document.getElementById('tf-chg-pk').value),
        eBikePer30MinVnd: Number(document.getElementById('tf-bike').value),
        eScooterPer30MinVnd: Number(document.getElementById('tf-sct').value)
      });
      this.refreshAll();
      this.showToast('Saved new service rates across all hubs.', 'success');
    } catch (err) {
      this.showToast(err.message, 'error');
    }
  }

  // scr-18: system audit log
  renderSCR18(state) {
    return `
      <div class="card">
        <div class="card-header">
          <span id="scr18-audit-title" class="card-title">Activity Log</span>
          <span class="state-badge state-ACTIVE">${state.umlTraceLog.length} events</span>
        </div>
        <div tabindex="0" role="region" aria-labelledby="scr18-audit-title" class="table-wrapper">
          <table class="data-table data-table-audit">
            <thead>
              <tr>
                <th>ID</th>
                <th>Time</th>
                <th>Action</th>
                <th>User / Source</th>
                <th>Details</th>
                <th>Item</th>
                <th>Status Change</th>
              </tr>
            </thead>
            <tbody>
              ${state.umlTraceLog
                .map(
                  (t) => `
                <tr>
                  <td class="nowrap" data-label="ID"><div class="td-val"><span class="code-chip">${this.escapeHtml(t.id)}</span></div></td>
                  <td class="nowrap" data-label="Time"><div class="td-val"><span class="date-nowrap">${this.formatDateTimeShort(t.timestamp)}</span></div></td>
                  <td class="col-operation" data-label="Action"><div class="td-val">
                    <strong>${this.escapeHtml(String(t.useCase || '').replace(/^(?:\s*UC-\d+(?:\s*\/\s*UC-\d+)*\s*)/i, ''))}</strong>
                  </div></td>
                  <td class="nowrap" data-label="User / Source"><div class="td-val">${this.escapeHtml(t.actor)}</div></td>
                  <td class="col-pipeline" data-label="Details"><div class="td-val"><small>${this.formatRichInlineText(t.sequence)}</small></div></td>
                  <td class="nowrap" data-label="Item"><div class="td-val"><span class="code-chip">${this.escapeHtml(t.entity)}</span></div></td>
                  <td class="nowrap" data-label="Status Change"><div class="td-val td-val-inline">
                    <span class="state-badge state-PENDING">${this.formatStateLabel(t.fromState)}</span>
                    <span class="inline-arrow">${UI_ICONS.arrowRight}</span>
                    <span class="state-badge state-ACTIVE">${this.formatStateLabel(t.toState)}</span>
                  </div></td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // tạo mã qr, popup quét mã và nút copy nhanh
  bindGlobalUiListeners() {
    if (this._listenersBound || typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
      return;
    }
    this._listenersBound = true;

    if (typeof window !== 'undefined' && 'CommandEvent' in window) {
      document.addEventListener(
        'command',
        (event) => {
          if (event.command && event.command.startsWith('--copy') && event.source && event.target) {
            this.handleCopyTarget(event.source, event.target);
          }
        },
        true
      );
    } else {
      document.addEventListener('click', (event) => {
        const button = event.target?.closest?.('button[command^="--copy"]');
        if (!button) return;
        const targetId = button.getAttribute('commandfor');
        const target = targetId ? document.getElementById(targetId) : null;
        if (target) {
          this.handleCopyTarget(button, target);
        }
      });
    }

    const dialog = document.getElementById('qr-hub-dialog');
    if (dialog && typeof dialog.addEventListener === 'function') {
      dialog.addEventListener('close', () => {
        this.stopCameraStream();
        if ('returnValue' in dialog) {
          dialog.returnValue = '';
        }
      });

      if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
        let pressedOutside = false;
        const outside = (e) => {
          const r = dialog.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        dialog.addEventListener('pointerdown', (e) => {
          pressedOutside = outside(e);
        });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && outside(e) && dialog.open) {
            dialog.close();
          }
          pressedOutside = false;
        });
      }
    }
  }

  legacyCopyText(text) {
    if (typeof document.createElement !== 'function' || !document.body) return false;
    const field = Object.assign(document.createElement('textarea'), { value: text });
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }

  async handleCopyTarget(button, target) {
    const raw =
      typeof target.matches === 'function' && target.matches('input, textarea')
        ? target.value
        : (target.innerText || target.textContent || '').trim();
    if (!raw) return;

    let ok = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(raw);
        ok = true;
      } else {
        ok = this.legacyCopyText(raw);
      }
    } catch {
      ok = this.legacyCopyText(raw);
    }

    const tip = button.nextElementSibling;
    if (this._copyTimers && this._copyTimers.get(button)) {
      clearTimeout(this._copyTimers.get(button));
    }
    button.removeAttribute('data-copied');
    button.removeAttribute('data-failed');
    void button.offsetWidth;
    button.setAttribute(ok ? 'data-copied' : 'data-failed', '');

    let msg = ok ? 'Copied' : 'Copy failed';
    if (msg === this._lastCopyAnnouncement) msg += '\u00A0';
    this._lastCopyAnnouncement = msg;

    if (tip) {
      tip.textContent = '';
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          tip.textContent = msg;
        });
      } else {
        tip.textContent = msg;
      }
    }

    const timer = setTimeout(() => {
      button.removeAttribute('data-copied');
      button.removeAttribute('data-failed');
      if (tip) tip.textContent = '';
    }, 2000);
    if (this._copyTimers) {
      this._copyTimers.set(button, timer);
    }
  }

  buildQrSvg(payload, size = 120) {
    const str = String(payload || 'QR-BKHCM');
    const N = 21;
    let seed = 2166136261;
    for (let i = 0; i < str.length; i++) {
      seed ^= str.charCodeAt(i);
      seed = Math.imul(seed, 16777619);
    }
    const nextBit = () => {
      seed ^= seed << 13;
      seed ^= seed >>> 17;
      seed ^= seed << 5;
      return (seed >>> 0) & 1;
    };

    const inFinderZone = (r, c) =>
      (r < 8 && c < 8) || (r < 8 && c >= N - 8) || (r >= N - 8 && c < 8);

    const rects = [];
    const finderOrigins = [
      [0, 0],
      [0, N - 7],
      [N - 7, 0]
    ];
    for (const [fr, fc] of finderOrigins) {
      const fx = fc + 2;
      const fy = fr + 2;
      rects.push(`<rect x="${fx}" y="${fy}" width="7" height="7" rx="1.1" fill="#241C19"/>`);
      rects.push(`<rect x="${fx + 1}" y="${fy + 1}" width="5" height="5" rx="0.6" fill="#FFFFFF"/>`);
      rects.push(`<rect x="${fx + 2}" y="${fy + 2}" width="3" height="3" rx="0.4" fill="#004B8D"/>`);
    }

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (inFinderZone(r, c)) continue;
        let on = false;
        if (r === 6 || c === 6) {
          on = (r + c) % 2 === 0;
        } else if (r === N - 8 && c === 8) {
          on = true;
        } else {
          on = nextBit() === 1;
        }
        if (on) {
          rects.push(`<rect x="${c + 2}" y="${r + 2}" width="0.92" height="0.92" rx="0.16" fill="#241C19"/>`);
        }
      }
    }

    return `<svg width="${size}" height="${size}" viewBox="0 0 25 25" fill="none" role="img" aria-label="QR Code ${this.escapeHtml(str)}"><rect x="0.25" y="0.25" width="24.5" height="24.5" rx="2.4" fill="#FFFFFF" stroke="#E2D6C8" stroke-width="0.4"/>${rects.join('')}</svg>`;
  }

  openQrPassDialog(contextType = 'parking', targetId = null) {
    this.stopCameraStream();
    this.qrModalState = {
      mode: 'pass',
      contextType,
      targetId,
      cameraActive: false,
      scanDetected: false
    };
    this.renderQrDialogContent();
    const dialog = document.getElementById('qr-hub-dialog');
    if (dialog && typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
  }

  openQrScannerDialog(mode = 'scan', contextType = null) {
    if (mode !== 'scan') this.stopCameraStream();
    const state = this.controller.getStateSnapshot();
    const resolvedContext = contextType || (this.activeScreenId === 'SCR-07' ? 'rental' : 'parking');
    let fallbackTarget = this.qrModalState.targetId;
    if (!fallbackTarget) {
      if (resolvedContext === 'rental') {
        const activeRnt = state.vehicleRentals.find((r) => r.state === 'IN_USE');
        const availVeh = state.vehicles.find((v) => v.status === 'AVAILABLE');
        fallbackTarget = activeRnt ? activeRnt.id : availVeh ? availVeh.id : null;
      } else {
        const nextPass =
          state.parkingReservations.find((r) => r.state === 'CONFIRMED' || r.state === 'ACTIVE') ||
          state.parkingReservations[0];
        fallbackTarget = nextPass ? nextPass.id : null;
      }
    }

    this.qrModalState = {
      mode,
      contextType: resolvedContext,
      targetId: fallbackTarget,
      cameraActive: false,
      scanDetected: false
    };
    this.renderQrDialogContent();
    const dialog = document.getElementById('qr-hub-dialog');
    if (dialog && typeof dialog.showModal === 'function' && !dialog.open) {
      dialog.showModal();
    }
  }

  closeQrDialog() {
    this.stopCameraStream();
    const dialog = document.getElementById('qr-hub-dialog');
    if (dialog && typeof dialog.close === 'function' && dialog.open) {
      dialog.close();
    }
  }

  stopCameraStream() {
    if (this.qrCameraStream && typeof this.qrCameraStream.getTracks === 'function') {
      this.qrCameraStream.getTracks().forEach((track) => track.stop());
    }
    this.qrCameraStream = null;
    if (this.qrModalState) {
      this.qrModalState.cameraActive = false;
    }
  }

  async startQrCamera() {
    const statusEl = document.getElementById('qr-camera-status');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      if (statusEl) {
        statusEl.textContent = 'Camera hardware unavailable here — tap a QR target below to simulate scanning.';
      }
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      this.qrCameraStream = stream;
      this.qrModalState.cameraActive = true;
      const videoEl = document.getElementById('qr-camera-video');
      if (videoEl) {
        videoEl.srcObject = stream;
        if (videoEl.style) videoEl.style.display = 'block';
      }
      if (statusEl) {
        statusEl.textContent = 'Live camera active — align gate or bike QR within frame (or simulate below).';
      }
    } catch {
      if (statusEl) {
        statusEl.textContent = 'Camera permission denied or no webcam found — use Simulation Targets or Manual Code below.';
      }
    }
  }

  simulateQrDetection(payloadToken) {
    const reticle = document.getElementById('qr-reticle');
    const statusEl = document.getElementById('qr-camera-status');
    const inputEl = document.getElementById('qr-manual-input');
    if (inputEl) inputEl.value = payloadToken;
    if (reticle && reticle.classList) reticle.classList.add('detected');
    if (statusEl) statusEl.textContent = `Detected QR: ${payloadToken} — Verifying...`;

    const reduceMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    setTimeout(
      () => {
        this.processScannedQrToken(payloadToken);
      },
      reduceMotion ? 0 : 280
    );
  }

  submitManualQrEntry(event) {
    if (event && typeof event.preventDefault === 'function') {
      event.preventDefault();
    }
    const inputEl = document.getElementById('qr-manual-input');
    const code = inputEl ? inputEl.value.trim() : '';
    if (!code) {
      this.showToast('Please enter or scan a QR token (e.g., QR-BKHCM-RES1001).', 'error');
      return;
    }
    this.processScannedQrToken(code);
  }

  processScannedQrToken(rawToken) {
    const token = String(rawToken || '').trim();
    const upper = token.toUpperCase();
    const state = this.controller.getStateSnapshot();

    const reservation = state.parkingReservations.find(
      (r) => r.qrToken.toUpperCase() === upper || r.id.toUpperCase() === upper
    );
    if (reservation) {
      if (reservation.state === 'CONFIRMED') {
        this.handleParkingCheckIn(reservation.id);
        this.openQrPassDialog('parking', reservation.id);
        return;
      }
      if (reservation.state === 'ACTIVE') {
        this.handleParkingCheckOut(reservation.id);
        this.closeQrDialog();
        return;
      }
      this.openQrPassDialog('parking', reservation.id);
      this.showToast(`Pass ${reservation.id} is ${this.formatStateLabel(reservation.state)}.`, 'info');
      return;
    }

    const vehicle = state.vehicles.find(
      (v) =>
        `QR-VEH-${v.code}`.toUpperCase() === upper ||
        v.code.toUpperCase() === upper ||
        v.id.toUpperCase() === upper
    );
    if (vehicle) {
      this.handleRentVehicle(vehicle.id);
      this.closeQrDialog();
      return;
    }

    const rental = state.vehicleRentals.find((r) => r.id.toUpperCase() === upper);
    if (rental && rental.state === 'IN_USE') {
      this.handleReturnVehicle(rental.id, 'HUB-LTK-B4');
      this.closeQrDialog();
      return;
    }

    const scannedHub = state.hubs.find(
      (h) => h.id.toUpperCase() === upper || h.code.toUpperCase() === upper || `QR-DOCK-${h.code}`.toUpperCase() === upper
    );
    if (scannedHub) {
      const activeRental = state.vehicleRentals.find((r) => r.state === 'IN_USE');
      if (activeRental) {
        this.handleReturnVehicle(activeRental.id, scannedHub.id);
        this.closeQrDialog();
        return;
      }
      this.showToast(`Scanned Dock ${scannedHub.name} — no active vehicle rental in progress.`, 'info');
      return;
    }

    if (upper.startsWith('VIETQR-')) {
      this.closeQrDialog();
      this.handleTopUp();
      return;
    }

    const errEl = document.getElementById('qr-camera-status');
    if (errEl) {
      errEl.textContent = `Unrecognized QR code "${token}". Try a demo code below.`;
    }
    this.showToast(`Unrecognized QR token: ${token}`, 'error');
  }

  renderQrDialogContent() {
    const dialog = document.getElementById('qr-hub-dialog');
    if (!dialog) return;

    const state = this.controller.getStateSnapshot();
    const { mode, contextType, targetId } = this.qrModalState;

    const showAllPassData = state.currentUser.role === 'OPERATOR' || state.currentUser.role === 'FIELD_STAFF';
    const visibleReservations = showAllPassData
      ? state.parkingReservations
      : state.parkingReservations.filter((r) => r.userId === state.currentUser.id);
    const visibleRentals = showAllPassData
      ? state.vehicleRentals
      : state.vehicleRentals.filter((r) => r.userId === state.currentUser.id);

    const reservation =
      visibleReservations.find((r) => r.id === targetId) ||
      visibleReservations.find((r) => r.state === 'CONFIRMED' || r.state === 'ACTIVE') ||
      visibleReservations[0];

    const vehicle =
      state.vehicles.find((v) => v.id === targetId) ||
      state.vehicles.find((v) => v.status === 'AVAILABLE') ||
      state.vehicles[0];

    const hubMap = {};
    state.hubs.forEach((h) => {
      hubMap[h.id] = h;
    });

    let passPanelHtml = '';
    if (contextType === 'vehicle' && vehicle) {
      const vehQrToken = `QR-VEH-${vehicle.code}`;
      const vHub = hubMap[vehicle.hubId];
      passPanelHtml = `
        <div class="qr-hero-card">
          <div class="qr-code-frame">${this.buildQrSvg(vehQrToken, 172)}</div>
          <div style="font-family:var(--font-display); font-weight:700; font-size:0.9375rem; color:var(--ink);">
            ${this.escapeHtml(vehicle.model)}
          </div>
          ${this.renderMetaRow([
            `<span class="code-chip">${this.escapeHtml(vehicle.code)}</span>`,
            this.formatVehicleTypeLabel(vehicle.type),
            vHub ? this.escapeHtml(vHub.name) : this.escapeHtml(vehicle.hubId)
          ])}
          <div class="qr-token-line">
            <code id="qr-dialog-token" class="code-chip">${this.escapeHtml(vehQrToken)}</code>
            <span class="copy-wrap">
              <button type="button" class="copy-btn" command="--copy" commandfor="qr-dialog-token" aria-label="Copy vehicle QR token">
                <span class="icon-copy" aria-hidden="true">${UI_ICONS.copy}</span>
                <span class="icon-check" aria-hidden="true">${UI_ICONS.check}</span>
              </button>
              <span class="copy-tip" role="status"></span>
            </span>
          </div>
          <div class="qr-pass-actions" style="margin-top:4px;">
            ${
              vehicle.status === 'AVAILABLE'
                ? `<button type="button" class="btn btn-primary" onclick="window.appUI.processScannedQrToken('${this.escapeHtml(vehQrToken)}')">Unlock via QR (${vehicle.ratePer30Min.toLocaleString()} VND / 30m)</button>`
                : `<span class="state-badge state-ACTIVE">${this.formatStateLabel(vehicle.status)}</span>`
            }
          </div>
        </div>
      `;
    } else if (contextType === 'vietqr') {
      const amountInput = document.getElementById('wallet-amount');
      const amountVal = amountInput && Number(amountInput.value) >= 10000 ? Number(amountInput.value) : 50000;
      const vietQrToken = `VIETQR-BKPAY-${state.currentUser.studentId}-${amountVal}`;
      passPanelHtml = `
        <div class="qr-hero-card">
          <div class="qr-code-frame">${this.buildQrSvg(vietQrToken, 172)}</div>
          <div style="font-family:var(--font-display); font-weight:700; font-size:0.9375rem; color:var(--ink);">
            BKPay VietQR Deposit
          </div>
          ${this.renderMetaRow([
            this.escapeHtml(state.currentUser.name),
            `Amount <strong class="num-tabular" style="color:var(--burgundy);">${amountVal.toLocaleString()} VND</strong>`
          ])}
          <div class="qr-token-line">
            <code id="qr-dialog-token" class="code-chip">${this.escapeHtml(vietQrToken)}</code>
            <span class="copy-wrap">
              <button type="button" class="copy-btn" command="--copy" commandfor="qr-dialog-token" aria-label="Copy VietQR reference">
                <span class="icon-copy" aria-hidden="true">${UI_ICONS.copy}</span>
                <span class="icon-check" aria-hidden="true">${UI_ICONS.check}</span>
              </button>
              <span class="copy-tip" role="status"></span>
            </span>
          </div>
          <div class="qr-pass-actions" style="margin-top:4px;">
            <button type="button" class="btn btn-primary" onclick="window.appUI.processScannedQrToken('${this.escapeHtml(vietQrToken)}')">
              Confirm VietQR Paid (+${amountVal.toLocaleString()} VND)
            </button>
          </div>
        </div>
      `;
    } else if (reservation) {
      passPanelHtml = `
        <div class="qr-hero-card">
          <div class="qr-code-frame">${this.buildQrSvg(reservation.qrToken, 176)}</div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; justify-content:center;">
            <span style="font-family:var(--font-display); font-weight:700; font-size:0.9375rem; color:var(--ink);">
              ${this.escapeHtml(reservation.hubName)}
            </span>
            <span class="state-badge state-${reservation.state}">${this.formatStateLabel(reservation.state)}</span>
          </div>
          ${this.renderMetaRow([
            `Slot <strong class="num-tabular">${this.escapeHtml(reservation.slotCode)}</strong>`,
            `Plate <span class="code-chip">${this.escapeHtml(reservation.vehiclePlate)}</span>`,
            `<span class="date-nowrap">${this.formatDateTimeShort(reservation.startTime)}</span>`
          ])}
          <div class="qr-token-line">
            <code id="qr-dialog-token" class="code-chip">${this.escapeHtml(reservation.qrToken)}</code>
            <span class="copy-wrap">
              <button type="button" class="copy-btn" command="--copy" commandfor="qr-dialog-token" aria-label="Copy gate QR token">
                <span class="icon-copy" aria-hidden="true">${UI_ICONS.copy}</span>
                <span class="icon-check" aria-hidden="true">${UI_ICONS.check}</span>
              </button>
              <span class="copy-tip" role="status"></span>
            </span>
          </div>
          <div class="qr-pass-actions" style="margin-top:4px;">
            ${
              reservation.state === 'CONFIRMED'
                ? `<button type="button" class="btn btn-primary" onclick="window.appUI.processScannedQrToken('${this.escapeHtml(reservation.qrToken)}')">Simulate Gate Barrier Scan (Check-In)</button>`
                : reservation.state === 'ACTIVE'
                ? `<button type="button" class="btn btn-sky" onclick="window.appUI.processScannedQrToken('${this.escapeHtml(reservation.qrToken)}')">Simulate Exit Barrier Scan (Check-Out)</button>`
                : `<button type="button" class="btn btn-outline" onclick="window.appUI.openQrScannerDialog('scan', 'parking')">Open QR Scanner</button>`
            }
          </div>
        </div>
      `;
    } else {
      passPanelHtml = `
        <div class="qr-hero-card">
          <p class="item-sub">No parking reservation found yet. Book a slot in Smart Parking first to generate a Gate QR Pass.</p>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.appUI.closeQrDialog(); window.appUI.navigate('SCR-03')">Reserve Parking Slot</button>
        </div>
      `;
    }

    const activeRentals = visibleRentals.filter((r) => r.state === 'IN_USE');
    const pendingRes = visibleReservations.filter((r) => r.state === 'CONFIRMED' || r.state === 'ACTIVE');
    const readyBikes = state.vehicles.filter((v) => v.isReservable(30)).slice(0, 2);

    const scanTargets = [
      ...pendingRes.map((r) => ({
        token: r.qrToken,
        title: `${r.state === 'CONFIRMED' ? 'Gate Check-In' : 'Gate Check-Out'} — ${r.slotCode}`,
        sub: `${r.hubName} (${r.id})`,
        badge: r.state === 'CONFIRMED' ? 'Check-In' : 'Check-Out'
      })),
      ...activeRentals.map((r) => ({
        token: r.id,
        title: `Dock Return QR — ${r.vehicleCode}`,
        sub: `Return active rental ${r.id} at B4-B6 Dock`,
        badge: 'Return'
      })),
      ...readyBikes.map((v) => ({
        token: `QR-VEH-${v.code}`,
        title: `Unlock Vehicle — ${v.code}`,
        sub: `${v.model} (${v.soc}% SoC, ${v.ratePer30Min.toLocaleString()} VND/30m)`,
        badge: 'Unlock'
      }))
    ];

    const scannerPanelHtml = `
      <div class="qr-scanner-stage">
        <video id="qr-camera-video" class="qr-camera-video" autoplay muted playsinline style="display:none;"></video>
        <div id="qr-reticle" class="qr-reticle" aria-hidden="true">
          <span class="qr-corner tl"></span>
          <span class="qr-corner tr"></span>
          <span class="qr-corner bl"></span>
          <span class="qr-corner br"></span>
          <span class="qr-scan-beam"></span>
        </div>
        <div id="qr-camera-status" class="qr-scanner-caption">
          Align gate barrier, bike frame, or dock QR inside the viewfinder
        </div>
        <button type="button" class="btn btn-sm btn-outline" style="position:relative; z-index:2; margin-top:10px; background:rgba(255,255,255,0.92);" onclick="window.appUI.startQrCamera()">
          ${UI_ICONS.camera}<span>Use Live Camera</span>
        </button>
      </div>

      <form onsubmit="window.appUI.submitManualQrEntry(event)" style="display:flex; flex-direction:column; gap:6px;">
        <label for="qr-manual-input" style="font-size:0.6875rem; font-weight:700; color:var(--cocoa-brown); text-transform:uppercase; letter-spacing:0.03em;">Manual QR / Token Entry</label>
        <div class="qr-manual-row">
          <input id="qr-manual-input" type="text" placeholder="e.g., QR-BKHCM-RES1001 or BK-BIKE-01" value="${reservation ? this.escapeHtml(reservation.qrToken) : ''}" autofocus />
          <button type="submit" class="btn btn-primary btn-sm">Verify</button>
        </div>
      </form>

      <div>
        <div style="font-size:0.6875rem; font-weight:700; color:var(--cocoa-muted); text-transform:uppercase; letter-spacing:0.04em; margin-bottom:6px;">
          Quick Test Codes
        </div>
        <div class="qr-targets-list">
          ${
            scanTargets.length > 0
              ? scanTargets
                  .map(
                    (t) => `
              <button type="button" class="qr-target-btn" onclick="window.appUI.simulateQrDetection('${this.escapeHtml(t.token)}')">
                <span>
                  <span class="qr-target-title" style="display:block;">${this.escapeHtml(t.title)}</span>
                  <span class="qr-target-sub" style="display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin-top:3px;">
                    <span>${this.escapeHtml(t.sub)}</span>
                    <span class="code-chip">${this.escapeHtml(t.token)}</span>
                  </span>
                </span>
                <span class="state-badge state-CONFIRMED">${this.escapeHtml(t.badge)}</span>
              </button>
            `
                  )
                  .join('')
              : `<div class="item-sub">No active passes or shared vehicles pending right now.</div>`
          }
        </div>
      </div>
    `;

    dialog.innerHTML = `
      <div class="qr-dialog-header">
        <div>
          <h2 id="qr-dialog-title" class="qr-dialog-title">${mode === 'pass' ? 'Digital QR Pass' : 'QR Gate & Dock Scanner'}</h2>
          <p class="qr-dialog-sub">${mode === 'pass' ? 'Show this QR code at the parking barrier or dock post' : 'Scan or simulate any reservation, dock, or vehicle QR'}</p>
        </div>
        <form method="dialog">
          <button type="submit" class="qr-dialog-close" aria-label="Close QR dialog" ${mode === 'pass' ? 'autofocus' : ''}>
            ${UI_ICONS.close}
          </button>
        </form>
      </div>

      <div class="qr-dialog-body">
        <div class="qr-mode-tabs" role="tablist" aria-label="QR Mode">
          <button
            type="button"
            role="tab"
            aria-selected="${mode === 'pass'}"
            class="qr-mode-tab ${mode === 'pass' ? 'active' : ''}"
            onclick="window.appUI.openQrPassDialog('${this.escapeHtml(contextType)}', ${targetId ? `'${this.escapeHtml(targetId)}'` : 'null'})"
          >
            ${UI_ICONS.qrCode}<span>My QR Pass</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected="${mode === 'scan'}"
            class="qr-mode-tab ${mode === 'scan' ? 'active' : ''}"
            onclick="window.appUI.openQrScannerDialog('scan', '${this.escapeHtml(contextType)}')"
          >
            ${UI_ICONS.qrScan}<span>QR Scanner</span>
          </button>
        </div>

        ${mode === 'pass' ? passPanelHtml : scannerPanelHtml}
      </div>
    `;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.appUI = new SmartMobilityAppUI();
  window.appUI.init();
});


})();
