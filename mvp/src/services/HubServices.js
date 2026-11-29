// các service chính của hệ thống: lock, mô phỏng cảm biến, auth, gửi xe, sạc, thuê xe, điều phối và giám sát

import {
  User,
  ParkingReservation,
  ChargingRequest,
  SharedVehicle,
  VehicleRental,
  RedistributionTask
} from '../domain/entities.js';
import {
  UserRole,
  VehicleUsageState,
  VehicleTechnicalState,
  VehicleEnergyState,
  ParkingSlotState,
  ParkingReservationState,
  ChargingRequestState,
  VehicleRentalState,
  RedistributionTaskState,
  DefaultEvChargingConfig
} from '../domain/enums.js';

// khóa tài nguyên trong bộ nhớ để tránh đặt trùng cùng lúc
export class LockManager {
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
export class SimulatedIoTSensorAdapter {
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

export class AuthUserService {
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

export class ParkingReservationService {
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

export class SmartChargingSchedulerService {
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

export class VehicleRentalService {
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

export class RedistributionService {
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

export class HubMonitoringService {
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
