// các model chính: user, hub, đặt chỗ, sạc, xe dùng chung và điều phối

import {
  VehicleUsageState,
  VehicleTechnicalState,
  VehicleEnergyState,
  ParkingSlotState,
  ParkingReservationState,
  ChargingRequestState,
  VehicleRentalState,
  RedistributionTaskState,
  assertValidTransition
} from './enums.js';

export class User {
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

export class Hub {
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

export class ParkingReservation {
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

export class ChargingRequest {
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

export class SharedVehicle {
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

export class VehicleRental {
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

export class RedistributionTask {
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
