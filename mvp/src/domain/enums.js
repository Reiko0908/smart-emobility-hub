// enum vai trò, trạng thái xe/slot/phiên và quy tắc chuyển trạng thái

export const UserRole = Object.freeze({
  STUDENT: 'STUDENT',
  FIELD_STAFF: 'FIELD_STAFF',
  OPERATOR: 'OPERATOR',
  MAINTENANCE: 'MAINTENANCE'
});

// thông số pin sạc mặc định dùng chung giữa service và giao diện ước tính giá
export const DefaultEvChargingConfig = Object.freeze({
  batteryCapacityKwh: 3.5,
  combinedCurrentSoc: 30,
  combinedTargetSoc: 80,
  maxChargingRateKw: 3.3
});

// 3 vùng trạng thái song song của xe dùng chung (sử dụng, kỹ thuật, năng lượng)
export const VehicleUsageState = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  IN_USE: 'IN_USE',
  IN_TRANSIT: 'IN_TRANSIT'
});

export const VehicleTechnicalState = Object.freeze({
  OPERATIONAL: 'OPERATIONAL',
  SUSPENDED: 'SUSPENDED',
  OUT_OF_SERVICE: 'OUT_OF_SERVICE'
});

export const VehicleEnergyState = Object.freeze({
  NORMAL: 'NORMAL',
  LOW: 'LOW',
  CHARGING: 'CHARGING'
});

// parking slot states
export const ParkingSlotState = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  RESERVED: 'RESERVED',
  OCCUPIED: 'OCCUPIED',
  NEEDS_CHECK: 'NEEDS_CHECK',
  OUT_OF_SERVICE: 'OUT_OF_SERVICE'
});

export const ParkingReservationState = Object.freeze({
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
export const ChargingRequestState = Object.freeze({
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

export const VehicleRentalState = Object.freeze({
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
export const RedistributionTaskState = Object.freeze({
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

export const StateTransitionRules = Object.freeze({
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

export function assertValidTransition(entityType, currentState, nextState) {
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
