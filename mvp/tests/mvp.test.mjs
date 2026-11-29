// bộ test tự động kiểm tra các luồng chính của mvp (chạy: node tests/mvp.test.mjs)

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { AppController } from '../src/controllers/AppController.js';
import {
  UserRole,
  VehicleUsageState,
  VehicleTechnicalState,
  VehicleEnergyState,
  ParkingSlotState,
  ParkingReservationState,
  ChargingRequestState,
  VehicleRentalState,
  RedistributionTaskState
} from '../src/domain/enums.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('==============================================================');
console.log(' SMART E-MOBILITY HUB MVP - AUTOMATED VERIFICATION SUITE');
console.log('==============================================================');

const app = new AppController();
let passed = 0;

function runTest(id, name, fn) {
  try {
    fn();
    passed++;
    console.log(`[PASS] ${id}: ${name}`);
  } catch (err) {
    console.error(`[FAIL] ${id}: ${name}`);
    console.error('       Reason:', err.message);
    process.exit(1);
  }
}

// tc-01: đăng nhập, đổi vai trò và nạp ví
runTest('TC-01', 'Auth & E-Wallet Top-Up Validation (UC-01, UC-10)', () => {
  const stu = app.authService.getCurrentUser();
  assert.equal(stu.studentId, '2348192');
  assert.equal(stu.homeCampus, 'Cơ sở 1 (Quận 10)');

  // kiểm tra đăng nhập sv cơ sở 2
  const stu2 = app.authService.loginWithCredentials('2461905', 'demo123');
  assert.equal(stu2.id, 'USR-STU-02');
  assert.equal(stu2.name, 'Trần Thị B');
  assert.equal(stu2.homeCampus, 'Cơ sở 2 (Dĩ An)');

  // trả về tài khoản sv cơ sở 1 cho các test sau
  app.authService.switchUser('USR-STU-01');

  const before = stu.walletBalance;
  app.authService.topUpWallet(stu.id, 50000);
  assert.equal(stu.walletBalance, before + 50000);

  // chặn nạp tiền dưới mức tối thiểu 10.000đ
  assert.throws(() => app.authService.topUpWallet(stu.id, 2000), /Minimum top-up amount/);

  // chặn số tiền lẻ, vô cực và vượt hạn mức 10.000.000đ/lần
  const afterValid = stu.walletBalance;
  assert.throws(() => app.authService.topUpWallet(stu.id, 10000.75), /whole number/);
  assert.throws(() => app.authService.topUpWallet(stu.id, '1e400'), /whole number/);
  assert.throws(() => app.authService.topUpWallet(stu.id, 'abc'), /whole number/);
  assert.throws(() => app.authService.topUpWallet(stu.id, '50000000000000000000'), /Maximum top-up amount/);
  assert.throws(() => app.authService.topUpWallet(stu.id, 10000001), /Maximum top-up amount/);
  assert.equal(stu.walletBalance, afterValid);
  app.authService.topUpWallet(stu.id, 10000000);
  assert.equal(stu.walletBalance, afterValid + 10000000);
});

// tc-02: vòng đời đặt chỗ đỗ xe và phát hiện trùng lịch
runTest('TC-02', 'Parking Reservation State-Chart & Conflict Detection (UC-04, UC-05)', () => {
  const stu = app.authService.getCurrentUser();
  const res = app.parkingService.reserve({
    userId: stu.id,
    hubId: 'HUB-DA-H1',
    vehiclePlate: '59-K2 888.99',
    startTime: '2026-11-14T13:00',
    endTime: '2026-11-14T15:00'
  });
  assert.equal(res.state, ParkingReservationState.CONFIRMED);

  // đặt trùng khung giờ cùng biển số phải báo lỗi
  assert.throws(() => {
    app.parkingService.reserve({
      userId: stu.id,
      hubId: 'HUB-LTK-A1',
      vehiclePlate: '59-K2 888.99',
      startTime: '2026-11-14T14:00',
      endTime: '2026-11-14T16:00'
    });
  }, /Reservation conflict/);

  // chuyển trạng thái: confirmed -> active -> completed
  app.parkingService.checkIn(res.id);
  assert.equal(res.state, ParkingReservationState.ACTIVE);

  // không cho hủy khi đã vào bãi (active -> cancelled)
  assert.throws(() => app.parkingService.cancelReservation(res.id), /Invalid State Transition/);

  app.parkingService.checkOut(res.id);
  assert.equal(res.state, ParkingReservationState.COMPLETED);
});

// tc-03: đặt lịch sạc thông minh và cân bằng tải
runTest('TC-03', 'Smart EV Charging Laxity Calculation & Grid Load Scheduler (UC-07, UC-16)', () => {
  const stu = app.authService.getCurrentUser();
  const req = app.chargingService.submitChargingRequest({
    userId: stu.id,
    hubId: 'HUB-LTK-A1',
    vehicleType: 'VinFast Klara S',
    currentSoc: 25,
    targetSoc: 85,
    batteryCapacityKwh: 3.5,
    departureTime: '2026-11-14T10:30',
    maxChargingRateKw: 3.3
  });
  assert.equal(req.state, ChargingRequestState.SCHEDULED);
  assert.ok(req.priorityScore >= 50);

  app.chargingService.startChargingSession(req.id);
  assert.equal(req.state, ChargingRequestState.CHARGING);

  app.chargingService.completeChargingSession(req.id);
  assert.equal(req.state, ChargingRequestState.COMPLETED);
  assert.equal(req.currentSoc, 85);
});

// tc-04: luồng thuê và trả xe điện dùng chung
runTest('TC-04', 'Shared E-Bike / E-Scooter Rental & Return Lifecycle (UC-09)', () => {
  const stu = app.authService.getCurrentUser();
  const rental = app.rentalService.rentVehicle({
    userId: stu.id,
    vehicleId: 'VEH-01',
    plannedDurationMins: 30
  });
  assert.equal(rental.state, VehicleRentalState.IN_USE);

  // xe đang thuê phải ở trạng thái in_use và không cho người khác thuê
  assert.throws(() => {
    app.rentalService.rentVehicle({
      userId: stu.id,
      vehicleId: 'VEH-01',
      plannedDurationMins: 30
    });
  }, /currently IN_USE/);

  app.rentalService.returnVehicle({
    rentalId: rental.id,
    destinationHubId: 'HUB-LTK-B4'
  });
  assert.equal(rental.state, VehicleRentalState.COMPLETED);
  assert.equal(
    rental.actualCost,
    app.rentalService.calculateSub3DistanceDurationFare(rental.plannedDurationMins, rental.distanceKm)
  );
});

// tc-05: điều phối xe của nhân viên và tạo phiếu bảo trì
runTest('TC-05', 'Vehicle Redistribution State-Chart & Fleet Rebalancing (UC-12, UC-17)', () => {
  const hubB4Before = app.repo.hubs.find((h) => h.id === 'HUB-LTK-B4').availableEBikes;
  const task = app.redistributionService.createTask({
    sourceHubId: 'HUB-DA-H1',
    targetHubId: 'HUB-LTK-B4',
    vehicleType: 'E-BIKE',
    quantity: 4,
    priority: 'URGENT',
    reason: 'Automated test rebalancing'
  });
  assert.equal(task.state, RedistributionTaskState.ASSIGNED);

  // chạy hết quy trình assigned -> in_transit -> completed
  app.redistributionService.advanceTaskState(task.id);
  assert.equal(task.state, RedistributionTaskState.IN_TRANSIT);

  app.redistributionService.advanceTaskState(task.id);
  assert.equal(task.state, RedistributionTaskState.COMPLETED);

  const hubB4After = app.repo.hubs.find((h) => h.id === 'HUB-LTK-B4').availableEBikes;
  assert.equal(hubB4After, hubB4Before + 4);
});

// tc-06: cập nhật telemetry, xác nhận cảnh báo và đổi bảng giá
runTest('TC-06', 'Hub Operator Telemetry, Alert Triage & Tariff Policy Update (UC-15, UC-18, UC-19)', () => {
  app.authService.switchRole(UserRole.OPERATOR);
  const alert = app.monitoringService.acknowledgeAlert('ALT-6001');
  assert.equal(alert.acknowledged, true);

  const policy = app.monitoringService.updateTariffPolicy({ parkingPerHourVnd: 3000 });
  assert.equal(policy.parkingPerHourVnd, 3000);
});

// tc-07: kiểm tra cú pháp file bundle chạy trên trình duyệt
runTest('TC-07', 'Browser Bundle Syntax & Runtime Compilation Check (ISSUE-001)', () => {
  const bundlePath = path.resolve(__dirname, '../dist/app.bundle.js');
  const bundleCode = fs.readFileSync(bundlePath, 'utf8');
  assert.ok(bundleCode.length > 50000, 'Bundle should contain full application source');
  assert.ok(!/^\s*import\s+/m.test(bundleCode), 'Bundle must not contain raw ES module import statements');
  assert.doesNotThrow(() => new vm.Script(bundleCode, { filename: 'dist/app.bundle.js' }));
});

// tc-08: cập nhật bảng giá thuê xe và kiểm tra giá trị âm
runTest('TC-08', 'Dynamic Tariff Sync to Shared Vehicles & Input Validation (ISSUE-002)', () => {
  app.monitoringService.updateTariffPolicy({
    eBikePer30MinVnd: 11000,
    eScooterPer30MinVnd: 16000
  });
  const eBike = app.repo.vehicles.find((v) => v.type === 'E-BIKE' && v.status === 'AVAILABLE');
  assert.equal(eBike.ratePer30Min, 11000);

  // từ chối mức giá âm
  assert.throws(
    () => app.monitoringService.updateTariffPolicy({ parkingPerHourVnd: -500 }),
    /Invalid tariff rate/
  );
});

// tc-09: ưu tiên cảnh báo quá tải (>= 90%) trước thiếu xe
runTest('TC-09', 'Telemetry Near-Capacity (>=90%) Congestion Priority over Low Fleet (BR-21, ISSUE-003)', () => {
  const hubB4 = app.repo.hubs.find((h) => h.id === 'HUB-LTK-B4');
  const prevOccupied = hubB4.occupiedParkingSlots;
  const prevBikes = hubB4.availableEBikes;
  const prevScooters = hubB4.availableEScooters;

  // giả lập cùng lúc bãi đầy >= 90% và xe <= 20%
  hubB4.occupiedParkingSlots = Math.ceil(hubB4.totalParkingSlots * 0.95);
  hubB4.availableEBikes = 1;
  hubB4.availableEScooters = 0;

  app.monitoringService.simulateTelemetryTick();
  assert.equal(hubB4.status, 'CONGESTED');

  // restore original state
  hubB4.occupiedParkingSlots = prevOccupied;
  hubB4.availableEBikes = prevBikes;
  hubB4.availableEScooters = prevScooters;
});

// tc-10: kiểm tra 15% buffer trả xe và lý do xếp hạng sạc
runTest('TC-10', 'Hub 15% Return Buffer (BR-18) & Explainable Charging Priority Reason (SR-05)', () => {
  const hubA1 = app.repo.hubs.find((h) => h.id === 'HUB-LTK-A1');
  assert.equal(hubA1.returnBufferSlots, Math.ceil(hubA1.totalParkingSlots * 0.15));
  assert.equal(
    hubA1.reservableParkingSlotsAfterBuffer,
    Math.max(0, hubA1.totalParkingSlots - hubA1.returnBufferSlots - hubA1.occupiedParkingSlots)
  );

  const req = app.repo.chargingRequests[0];
  assert.ok(typeof req.priorityReason === 'string' && req.priorityReason.length > 0);
});

// tc-11: kiểm tra khởi chạy bundle và render đủ 18 màn hình
runTest('TC-11', 'Browser Bundle Boot & All 18 Screens (SCR-01..SCR-18) Render Verification', () => {
  const bundlePath = path.resolve(__dirname, '../dist/app.bundle.js');
  const bundleCode = fs.readFileSync(bundlePath, 'utf8');

  const elements = {};
  const getEl = (id) => {
    if (!elements[id]) {
      elements[id] = { id, innerHTML: '', textContent: '', className: '', value: '', classList: { remove() {} } };
    }
    return elements[id];
  };

  let domReadyCallback = null;
  const sandbox = {
    window: {
      addEventListener(evt, cb) {
        if (evt === 'DOMContentLoaded') domReadyCallback = cb;
      }
    },
    document: {
      getElementById: getEl
    },
    console,
    Math,
    Date,
    Number,
    String,
    Object,
    Array,
    Error
  };

  vm.createContext(sandbox);
  vm.runInContext(bundleCode, sandbox);
  assert.ok(typeof domReadyCallback === 'function', 'DOMContentLoaded listener must be registered');
  domReadyCallback();
  assert.ok(sandbox.window.appUI, 'window.appUI must be instantiated on DOMContentLoaded');

  const disallowedSpecTagRegex = /\b(UC|BR|SR|NIFR)-\d+|S_min|\bEDF\b/i;

  // kiểm tra màn hình đăng nhập ban đầu và form đăng ký sv
  const loggedOutHtml = getEl('screen-canvas').innerHTML;
  assert.ok(loggedOutHtml && loggedOutHtml.length > 100, 'Logged-out SCR-01 must render non-empty HTML content');
  assert.equal(disallowedSpecTagRegex.test(loggedOutHtml), false, 'Logged-out SCR-01 must not expose spec IDs');
  sandbox.window.appUI.toggleRegisterForm();
  const regFormHtml = getEl('screen-canvas').innerHTML;
  assert.ok(regFormHtml.includes('id="reg-email"'), 'SCR-01 Register toggle must render student signup form');
  assert.equal(disallowedSpecTagRegex.test(regFormHtml), false, 'SCR-01 Register form must not expose spec IDs');
  sandbox.window.appUI.toggleRegisterForm();

  // đăng nhập và tạo dữ liệu mô phỏng để mọi màn hình đều có nội dung
  sandbox.window.appUI.quickDemoLogin('USR-OP-01');
  sandbox.window.appUI.handleRunSimulation();

  for (let i = 1; i <= 18; i++) {
    const scrId = `SCR-${String(i).padStart(2, '0')}`;
    sandbox.window.appUI.navigate(scrId);
    const html = getEl('screen-canvas').innerHTML;
    assert.ok(html && html.length > 100, `${scrId} must render non-empty HTML content`);
    const match = html.match(disallowedSpecTagRegex);
    assert.equal(match, null, `${scrId} must not expose spec IDs in rendered UI (found: ${match ? match[0] : ''})`);
  }

  for (const containerId of ['desktop-nav', 'mobile-bottom-nav', 'topbar']) {
    const containerHtml = getEl(containerId).innerHTML;
    if (containerHtml) {
      const m = containerHtml.match(disallowedSpecTagRegex);
      assert.equal(m, null, `${containerId} must not expose spec IDs in rendered UI (found: ${m ? m[0] : ''})`);
    }
  }

  // kiểm tra form báo sự cố nhanh của sv trên scr-07
  sandbox.window.appUI.quickDemoLogin('USR-STU-01');
  sandbox.window.appUI.navigate('SCR-07');
  sandbox.window.appUI.toggleStudentIssueForm();
  const studentIssueHtml = getEl('screen-canvas').innerHTML;
  assert.ok(studentIssueHtml.includes('id="stu-issue-asset"'), 'SCR-07 must render inline Student Issue Report form');
  assert.equal(disallowedSpecTagRegex.test(studentIssueHtml), false, 'Student Issue Report form must not expose spec IDs');
});

// tc-12: sai mật khẩu 5 lần bị khóa 15 phút
runTest('TC-12', 'BR-16 5-Attempt Login Lockout (15m) & Official UC/BR Trace Normalization', () => {
  const testApp = new AppController();
  const now = new Date('2026-11-14T08:00:00Z');

  for (let i = 1; i <= 4; i++) {
    assert.throws(
      () => testApp.authService.loginWithCredentials('2348192', 'WRONG_PASSWORD', now),
      new RegExp(`Attempt ${i}/5`)
    );
  }
  // lần sai thứ 5 sẽ khóa tài khoản 15 phút
  assert.throws(
    () => testApp.authService.loginWithCredentials('2348192', 'WRONG_PASSWORD', now),
    /Account locked for 15 minutes after 5 failed login attempts/
  );

  // nhập đúng mật khẩu lúc +10 phút vẫn bị chặn
  const after10Min = new Date('2026-11-14T08:10:00Z');
  assert.throws(
    () => testApp.authService.loginWithCredentials('2348192', 'demo123', after10Min),
    /temporarily locked for 15 minutes/
  );

  // sau 16 phút thì mở khóa và reset bộ đếm sai
  const after16Min = new Date('2026-11-14T08:16:00Z');
  const unlockedUser = testApp.authService.loginWithCredentials('2348192', 'demo123', after16Min);
  assert.equal(unlockedUser.failedLoginAttempts, 0);
  assert.equal(testApp.repo.umlTraceLog[0].useCase, 'Log in');
  assert.equal(testApp.repo.umlTraceLog[0].ruleRef, '5-Attempt Lockout Policy');
});

// tc-13: 3 nhóm trạng thái xe dùng chung, ngưỡng pin 30% và tự động sạc
runTest('TC-13', 'SharedVehicle 3 Orthogonal State Regions & BR-11 Battery Boundaries (29%, 30%, 31%)', () => {
  const testApp = new AppController();
  const veh = testApp.repo.vehicles.find((v) => v.id === 'VEH-02');

  // trạng thái ban đầu: available, operational, normal
  assert.equal(veh.usageState, VehicleUsageState.AVAILABLE);
  assert.equal(veh.technicalState, VehicleTechnicalState.OPERATIONAL);
  assert.equal(veh.energyState, VehicleEnergyState.NORMAL);
  assert.equal(veh.isReservable(30), true);

  // mốc 29%: chuyển sang pin yếu, khóa đặt và tạo yêu cầu sạc tự động
  const chgCountBefore = testApp.repo.chargingRequests.length;
  testApp.sensorAdapter.ingestVehicleBatteryTelemetry({ vehicleId: veh.id, soc: 29 });
  assert.equal(veh.energyState, VehicleEnergyState.LOW);
  assert.equal(veh.isReservable(30), false);
  assert.equal(testApp.repo.chargingRequests.length, chgCountBefore + 1);
  assert.throws(
    () => testApp.rentalService.rentVehicle({ userId: 'USR-STU-01', vehicleId: veh.id }),
    /below safe rental threshold \(30%\)/
  );

  // mốc 30%: vừa đủ ngưỡng đặt xe
  veh.soc = 30;
  assert.equal(veh.energyState, VehicleEnergyState.NORMAL);
  assert.equal(veh.isReservable(30), true);

  // mốc 31%: đặt xe bình thường
  veh.soc = 31;
  assert.equal(veh.isReservable(30), true);

  // bị tạm ngưng kỹ thuật thì không cho đặt dù pin đầy và đang rảnh
  veh.setTechnicalState(VehicleTechnicalState.SUSPENDED);
  assert.equal(veh.isReservable(30), false);
  assert.throws(
    () => testApp.rentalService.rentVehicle({ userId: 'USR-STU-01', vehicleId: veh.id }),
    /Technical state: SUSPENDED/
  );
});

// tc-14: khóa thiết bị khi có lỗi nặng và chỉ mở lại khi sửa pass
runTest('TC-14', 'BR-19 Blocking Fault Suspension & BR-23 Repair Pass + Sensor Normal Verification', () => {
  const testApp = new AppController();
  const veh = testApp.repo.vehicles.find((v) => v.code === 'BK-SCT-08');
  assert.equal(veh.technicalState, VehicleTechnicalState.OPERATIONAL);

  const ticket = testApp.redistributionService.reportMaintenance({
    hubId: 'HUB-DA-KTX',
    assetCode: 'BK-SCT-08',
    issueType: 'BRAKE_SENSOR_FAULT',
    severity: 'HIGH',
    description: 'Blocking brake fault reported.',
    blockingFault: true
  });
  assert.equal(veh.technicalState, VehicleTechnicalState.SUSPENDED);
  assert.equal(veh.isReservable(30), false);

  // chặn mở lại nếu chưa sửa pass hoặc cảm biến còn lỗi
  assert.throws(
    () => testApp.monitoringService.resolveMaintenanceTicket(ticket.id, { repairResult: 'FAIL', sensorNormal: true }),
    /Requires repairResult="PASS" and normal sensor reading/
  );
  assert.throws(
    () => testApp.monitoringService.resolveMaintenanceTicket(ticket.id, { repairResult: 'PASS', sensorNormal: false }),
    /Requires repairResult="PASS" and normal sensor reading/
  );
  assert.equal(veh.technicalState, VehicleTechnicalState.SUSPENDED);

  // sửa đạt và cảm biến ổn thì đưa xe về hoạt động lại
  testApp.monitoringService.resolveMaintenanceTicket(ticket.id, { repairResult: 'PASS', sensorNormal: true });
  assert.equal(veh.technicalState, VehicleTechnicalState.OPERATIONAL);
  assert.equal(veh.isReservable(30), true);
});

// tc-15: giới hạn 1 xe mỗi sv, hết hạn giữ xe sau 15 phút và khóa tài nguyên
runTest('TC-15', 'BR-17 Single Active Reservation Limit, BR-04 15m Hold Expiry Idempotency & SR-02 Lock', () => {
  const testApp = new AppController();
  const t0 = new Date('2026-11-14T09:00:00Z');

  // sv đặt trước xe veh-01 (giữ 15 phút)
  const hold = testApp.rentalService.reserveVehicle({
    userId: 'USR-STU-02',
    vehicleId: 'VEH-01',
    now: t0
  });
  assert.equal(hold.state, VehicleRentalState.RESERVED);
  const veh1 = testApp.repo.vehicles.find((v) => v.id === 'VEH-01');
  assert.equal(veh1.usageState, VehicleUsageState.RESERVED);

  // cùng 1 sv đặt thêm xe thứ 2 cùng lúc phải bị chặn
  assert.throws(
    () => testApp.rentalService.reserveVehicle({ userId: 'USR-STU-02', vehicleId: 'VEH-02', now: t0 }),
    /Reservation conflict:/
  );

  // check concurrent lock conflict
  testApp.lockManager.acquireLock('vehicle:VEH-02');
  assert.throws(
    () => testApp.rentalService.rentVehicle({ userId: 'USR-STU-01', vehicleId: 'VEH-02' }),
    /Resource lock conflict:/
  );
  testApp.lockManager.releaseLock('vehicle:VEH-02');

  // sau 10 phút vẫn còn hạn giữ xe
  const at10m = new Date('2026-11-14T09:10:00Z');
  assert.equal(testApp.rentalService.expireVehicleHolds(at10m).length, 0);

  // quá 15 phút thì tự hủy và trả xe về sẵn sàng
  const at16m = new Date('2026-11-14T09:16:00Z');
  const expired = testApp.rentalService.expireVehicleHolds(at16m);
  assert.equal(expired.length, 1);
  assert.equal(hold.state, VehicleRentalState.EXPIRED);
  assert.equal(veh1.usageState, VehicleUsageState.AVAILABLE);

  // chạy lại hàm kiểm tra hết hạn lần nữa không tạo chuyển trạng thái trùng
  assert.equal(testApp.rentalService.expireVehicleHolds(new Date('2026-11-14T09:20:00Z')).length, 0);
});

// tc-16: đặt chỗ kèm sạc, hoàn tác khi lỗi, cảm biến lệch và buffer 15%
runTest('TC-16', 'UC-05 Combined Parking+Charging, BR-18 Buffer, SR-02 Rollback, SR-01 & BR-05 Sensor Mismatch', () => {
  const testApp = new AppController();

  // 1. đặt chỗ gửi xe kèm sạc
  const combinedRes = testApp.parkingService.reserve({
    userId: 'USR-STU-02',
    hubId: 'HUB-DA-H1',
    vehiclePlate: '60-B1 777.88',
    startTime: '2026-11-14T13:00',
    endTime: '2026-11-14T16:00',
    includeCharging: true,
    chargingParams: { currentSoc: 30, targetSoc: 80 }
  });
  assert.equal(combinedRes.includeCharging, true);
  assert.ok(combinedRes.chargingRequestId, 'Combined reservation must create & link a ChargingRequest');
  assert.equal(combinedRes.slotState, ParkingSlotState.RESERVED);

  // 2. cảm biến xác nhận xe vào và rời bãi
  testApp.sensorAdapter.confirmSlotArrival(combinedRes.id);
  assert.equal(combinedRes.state, ParkingReservationState.ACTIVE);
  assert.equal(combinedRes.slotState, ParkingSlotState.OCCUPIED);

  // 3. lệch cảm biến quá 2 phút -> needs_check, cảnh báo và đổi slot
  const origSlot = combinedRes.slotCode;
  const alertsBefore = testApp.repo.alerts.length;
  const mismatch = testApp.sensorAdapter.reportSensorMismatch({
    hubId: 'HUB-DA-H1',
    slotCode: origSlot,
    disagreementMinutes: 3
  });
  assert.equal(mismatch.slotState, ParkingSlotState.NEEDS_CHECK);
  assert.equal(testApp.repo.alerts.length, alertsBefore + 1);
  assert.ok(mismatch.reassignedSlotCode && mismatch.reassignedSlotCode !== origSlot, 'Affected student must be moved to replacement slot');

  // 4. rollback hoàn toàn nếu đặt kèm sạc bị hết trụ
  const hubB4 = testApp.repo.hubs.find((h) => h.id === 'HUB-LTK-B4');
  const stu1 = testApp.repo.users.find((u) => u.id === 'USR-STU-01');
  const walletBefore = stu1.walletBalance;
  const occupiedBefore = hubB4.occupiedParkingSlots;
  // cho toàn bộ trụ ở b4 ngừng hoạt động để ép lỗi ở bước sạc
  Object.keys(hubB4.chargerStates).forEach((k) => {
    hubB4.chargerStates[k] = 'OUT_OF_SERVICE';
  });
  // đảm bảo b4 còn chỗ trống ngoài buffer để bước đặt chỗ qua được
  hubB4.occupiedParkingSlots = 20;
  const occupiedTestStart = hubB4.occupiedParkingSlots;

  assert.throws(
    () =>
      testApp.parkingService.reserve({
        userId: stu1.id,
        hubId: 'HUB-LTK-B4',
        vehiclePlate: '59-Z9 111.22',
        startTime: '2026-11-14T15:00',
        endTime: '2026-11-14T17:00',
        includeCharging: true
      }),
    /Combined Parking \+ Charging failed/
  );
  // kiểm tra ví và số chỗ trống đã hoàn lại nguyên vẹn
  assert.equal(stu1.walletBalance, walletBefore);
  assert.equal(hubB4.occupiedParkingSlots, occupiedTestStart);

  // 5. chạm ngưỡng 15% buffer thì chặn không cho đặt thêm
  hubB4.occupiedParkingSlots = hubB4.totalParkingSlots - hubB4.returnBufferSlots; // 30 - 5 = 25 (hết chỗ đặt mới, còn 5 slot buffer)
  assert.equal(hubB4.availableParkingSlots, 5);
  assert.equal(hubB4.reservableParkingSlotsAfterBuffer, 0);
  assert.throws(
    () =>
      testApp.parkingService.reserve({
        userId: stu1.id,
        hubId: 'HUB-LTK-B4',
        vehiclePlate: '59-Z9 333.44',
        startTime: '2026-11-14T18:00',
        endTime: '2026-11-14T19:00'
      }),
    /15% return buffer/
  );
  hubB4.occupiedParkingSlots = occupiedBefore;
});

// tc-17: các ràng buộc khi tạo lệnh điều phối xe
runTest('TC-17', 'Redistribution Rules: Min Stock, Eligibility, Route <=20m, Capacity Guard & <3 Staff Load', () => {
  const testApp = new AppController();

  // tuyến đường đang đóng phải từ chối
  assert.throws(
    () =>
      testApp.redistributionService.createTask({
        sourceHubId: 'HUB-DA-H1',
        targetHubId: 'HUB-LTK-B4',
        vehicleType: 'E-BIKE',
        quantity: 2,
        routeOpen: false
      }),
    /Route unavailable:/
  );

  // mốc 21 phút bị từ chối, 20 phút được phép
  assert.throws(
    () =>
      testApp.redistributionService.createTask({
        sourceHubId: 'HUB-DA-H1',
        targetHubId: 'HUB-LTK-B4',
        vehicleType: 'E-BIKE',
        quantity: 2,
        travelTimeMinutes: 21
      }),
    /Route travel time exceeded:/
  );

  // rút xe làm hub nguồn dưới tồn kho tối thiểu phải chặn
  assert.throws(
    () =>
      testApp.redistributionService.createTask({
        sourceHubId: 'HUB-LTK-A1',
        targetHubId: 'HUB-LTK-B4',
        vehicleType: 'E-BIKE',
        quantity: 13 // còn lại 1 xe < mức tối thiểu
      }),
    /Minimum stock protection:/
  );

  // chuyển vượt số dock trống của hub đích phải chặn
  assert.throws(
    () =>
      testApp.redistributionService.createTask({
        sourceHubId: 'HUB-DA-H1',
        targetHubId: 'HUB-LTK-A1', // a1 đang có 23/25 xe nên chỉ còn 2 chỗ
        vehicleType: 'E-BIKE',
        quantity: 5
      }),
    /Destination capacity guard:/
  );

  // nhân viên đang có 2 lệnh mở, nhận thêm lệnh thứ 3 vẫn hợp lệ
  const task3 = testApp.redistributionService.createTask({
    sourceHubId: 'HUB-DA-H1',
    targetHubId: 'HUB-LTK-B4',
    vehicleType: 'E-BIKE',
    quantity: 2,
    travelTimeMinutes: 20
  });
  assert.equal(task3.state, RedistributionTaskState.ASSIGNED);

  // giao lệnh thứ 4 cho cùng nhân viên phải báo lỗi
  assert.throws(
    () =>
      testApp.redistributionService.createTask({
        sourceHubId: 'HUB-DA-H1',
        targetHubId: 'HUB-LTK-B4',
        vehicleType: 'E-BIKE',
        quantity: 2
      }),
    /workload limit reached:/
  );
});

// tc-18: các trạng thái kết thúc của lệnh điều phối (một phần, thất bại, hủy, hết hạn)
runTest('TC-18', 'Redistribution Exception States: PARTIALLY_COMPLETED, FAILED, CANCELLED & 30m EXPIRED (BR-22)', () => {
  const testApp = new AppController();
  const hubA1 = testApp.repo.hubs.find((h) => h.id === 'HUB-LTK-A1');
  const hubB4 = testApp.repo.hubs.find((h) => h.id === 'HUB-LTK-B4');
  const a1Before = hubA1.availableEBikes;
  const b4Before = hubB4.availableEBikes;

  // 1. hoàn thành một phần lệnh rds-4001 (giao 4/6 xe, 2 xe ở lại a1)
  const partialTask = testApp.redistributionService.completeTaskPartially('RDS-4001', {
    deliveredQuantity: 4,
    failureReason: '2 dock bays blocked at B4'
  });
  assert.equal(partialTask.state, RedistributionTaskState.PARTIALLY_COMPLETED);
  assert.equal(partialTask.deliveredQuantity, 4);
  assert.equal(partialTask.failedQuantity, 2);
  assert.equal(hubB4.availableEBikes, b4Before + 4);
  assert.equal(hubA1.availableEBikes, a1Before - 4);

  // 2. lệnh rds-4002 quá 30 phút chưa nhận sẽ hết hạn
  const expiredList = testApp.redistributionService.expireUnacceptedTasks(
    new Date(Date.now() + 35 * 60 * 1000)
  );
  assert.ok(expiredList.some((t) => t.id === 'RDS-4002'));
  const rds4002 = testApp.repo.redistributionTasks.find((t) => t.id === 'RDS-4002');
  assert.equal(rds4002.state, RedistributionTaskState.EXPIRED);

  // 3. tạo lệnh mới để test trạng thái failed và cancelled
  const failCandidate = testApp.redistributionService.createTask({
    sourceHubId: 'HUB-DA-H1',
    targetHubId: 'HUB-LTK-B4',
    vehicleType: 'E-BIKE',
    quantity: 2
  });
  testApp.redistributionService.advanceTaskState(failCandidate.id); // assigned -> in_transit
  testApp.redistributionService.failTask(failCandidate.id, 'Carrier breakdown');
  assert.equal(failCandidate.state, RedistributionTaskState.FAILED);

  const cancelCandidate = testApp.redistributionService.createTask({
    sourceHubId: 'HUB-DA-H1',
    targetHubId: 'HUB-LTK-B4',
    vehicleType: 'E-BIKE',
    quantity: 2
  });
  testApp.redistributionService.cancelTask(cancelCandidate.id);
  assert.equal(cancelCandidate.state, RedistributionTaskState.CANCELLED);
});

// tc-19: sắp xếp ưu tiên sạc theo nhóm pin 5% và cập nhật lý do xếp hạng
runTest('TC-19', 'BR-07 Transitive 5% SoC Bands (20%, 24%, 28%), Departure Tie-Break & SR-05 Dynamic Priority Reason', () => {
  const testApp = new AppController();
  // xóa bớt yêu cầu cũ ở h1 để kiểm tra thứ tự dễ đối chiếu
  testApp.repo.chargingRequests = [];

  // tạo 3 yêu cầu sạc: r1 (28%, đi sau 20p), r2 (24%, đi sau 3h), r3 (20%, đi sau 25p)
  const r1 = testApp.chargingService.submitChargingRequest({
    userId: 'USR-STU-01',
    hubId: 'HUB-DA-H1',
    vehicleType: 'EV-Band25-29',
    currentSoc: 28,
    targetSoc: 80,
    departureTime: '2026-11-14T08:25:00'
  });
  const r2 = testApp.chargingService.submitChargingRequest({
    userId: 'USR-STU-02',
    hubId: 'HUB-DA-H1',
    vehicleType: 'EV-Band20-24-Relaxed',
    currentSoc: 24,
    targetSoc: 80,
    departureTime: '2026-11-14T13:00:00'
  });
  const r3 = testApp.chargingService.submitChargingRequest({
    userId: 'USR-OP-01',
    hubId: 'HUB-DA-H1',
    vehicleType: 'EV-Band20-24-Urgent',
    currentSoc: 20,
    targetSoc: 80,
    departureTime: '2026-11-14T08:20:00'
  });

  const schedule = testApp.chargingService.generateSchedule('HUB-DA-H1', { trigger: 'OPERATOR_MANUAL' });
  // r3 và r2 cùng nhóm 20-24% nên xếp trên r1 (28%); trong đó r3 sắp đi nên đứng đầu
  assert.equal(schedule.requests[0].id, r3.id);
  assert.equal(schedule.requests[1].id, r2.id);
  assert.equal(schedule.requests[2].id, r1.id);

  // check updated priority reason
  assert.match(r3.priorityReason, /Rank #1\/3/);
  assert.match(r3.priorityReason, /Band 20-24%/);
  assert.match(r1.priorityReason, /Rank #3\/3/);
});

// tc-20: xử lý lỗi trụ sạc, lưu lượng điện đã sạc và chuyển sang trụ rảnh
runTest('TC-20', 'BR-09 Charger Fault Safe Stop, Delivered Energy Recording & Same-Hub Reassignment', () => {
  const testApp = new AppController();
  const activeReq = testApp.repo.chargingRequests.find((r) => r.id === 'CHG-2001');
  const origChargerId = activeReq.chargerId;
  const hubA1 = testApp.repo.hubs.find((h) => h.id === activeReq.hubId);

  const faultResult = testApp.chargingService.handleChargerFault(activeReq.id);
  assert.equal(faultResult.faultedChargerId, origChargerId);
  assert.equal(hubA1.chargerStates[origChargerId], 'OUT_OF_SERVICE');
  assert.ok(activeReq.energyDeliveredKwh > 0, 'Delivered energy must be recorded before safe stop');
  assert.ok(faultResult.replacementChargerId, 'Must reassign to an available charger at the same Hub');
  assert.notEqual(faultResult.replacementChargerId, origChargerId);
  assert.notEqual(
    faultResult.replacementChargerId,
    'CHG-LTK-A1-07',
    'Must not duplicate charger already assigned to CHG-2002'
  );
  assert.equal(activeReq.state, ChargingRequestState.SCHEDULED);
});

// tc-21: giới hạn tải lưới, cắt sạc ở 80%, giảm tải 3.3 kw và tạm dừng/tiếp tục
runTest('TC-21', 'BR-10, NIFR-05 (80% Cutoff) & NIFR-07 (3.3 kW Throttling, Pause/Preempt & Resume under P_max)', () => {
  const testApp = new AppController();
  const hubB4 = testApp.repo.hubs.find((h) => h.id === 'HUB-LTK-B4');

  // thêm yêu cầu công suất cao ở b4 để tổng tải vượt mức điện cho phép
  const rHigh = testApp.repo.chargingRequests.find((r) => r.id === 'CHG-2003'); // pin 20%, tối đa 6.6 kw
  const rLowPriority = testApp.chargingService.submitChargingRequest({
    userId: 'USR-STU-02',
    hubId: 'HUB-LTK-B4',
    vehicleType: 'VinFast Evo200',
    currentSoc: 65,
    targetSoc: 90,
    maxChargingRateKw: 3.3,
    departureTime: '2026-11-14T17:00:00'
  });

  // giới hạn công suất sạc còn 4.0 kw với ngưỡng tối thiểu 3.3 kw và trần pin 80%
  const res = testApp.chargingService.generateSchedule('HUB-LTK-B4', {
    availableEvPowerKw: 4.0,
    strict33KwMin: true,
    usePausedState: true,
    enforce80PercentCutoff: true
  });

  // tổng tải không được vượt quá công suất tối đa của hub
  assert.ok(res.currentGridLoadKw <= hubB4.maxGridPowerKw);
  // yêu cầu ưu tiên cao bị giảm dòng về khoảng 3.3 - 4.0 kw và giới hạn 80% pin
  assert.ok(rHigh.allocatedPowerKw >= 3.3 && rHigh.allocatedPowerKw <= 4.0);
  assert.equal(rHigh.throttledByGrid, true);
  assert.equal(rHigh.cutoffAt80Applied, true);

  // yêu cầu ưu tiên thấp bị tạm dừng vì không đủ 3.3 kw tối thiểu
  assert.equal(rLowPriority.state, ChargingRequestState.PAUSED);
  assert.equal(rLowPriority.allocatedPowerKw, 0);

  // khi có điện lại thì tiếp tục từ paused sang charging
  testApp.chargingService.resumeChargingSession(rLowPriority.id);
  assert.equal(rLowPriority.state, ChargingRequestState.CHARGING);
});

// tc-22: chạy mô phỏng what-if độc lập và kiểm tra hạn snapshot (<= 30p, lệch <= 10%)
runTest('TC-22', 'UC-16 What-If Simulation Isolation (SR-04) & UC-17 Coordination Validity (BR-15)', () => {
  const testApp = new AppController();
  const liveBikesBefore = testApp.repo.hubs.map((h) => h.availableEBikes);

  const sim = testApp.monitoringService.runWhatIfSimulation({
    demandSurgeMultiplier: 1.5,
    targetHubId: 'HUB-LTK-B4',
    createdAt: '2026-11-14T08:00:00Z'
  });
  // dữ liệu thật không được thay đổi sau khi chạy mô phỏng
  assert.deepEqual(
    testApp.repo.hubs.map((h) => h.availableEBikes),
    liveBikesBefore
  );

  // từ chối áp dụng nếu snapshot quá 30 phút
  assert.throws(
    () => testApp.monitoringService.applyCoordinationRecommendation(sim.id, new Date('2026-11-14T08:31:00Z')),
    /Simulation snapshot expired:/
  );

  // trong 30 phút và lệch <= 10% thì chuyển thành lệnh điều phối thật
  const applied = testApp.monitoringService.applyCoordinationRecommendation(
    sim.id,
    new Date('2026-11-14T08:10:00Z')
  );
  assert.equal(applied.snapshot.applied, true);
  assert.equal(applied.task.state, RedistributionTaskState.ASSIGNED);
});

// tc-23: kiểm tra wrapper bảng, cuộn trong khung mobile và viewport safe-area
runTest('TC-23', 'Responsive Table Wrappers, Mobile Frame Scroll Clearance & Safe Area Support', () => {
  const projectRoot = path.resolve(__dirname, '..');
  const htmlContent = fs.readFileSync(path.join(projectRoot, 'dist/index.html'), 'utf8');
  const cssContent = fs.readFileSync(path.join(projectRoot, 'dist/styles.css'), 'utf8');
  const bundleCode = fs.readFileSync(path.join(projectRoot, 'dist/app.bundle.js'), 'utf8');

  assert.match(htmlContent, /viewport-fit=cover/, 'dist/index.html viewport meta must include viewport-fit=cover');
  assert.match(cssContent, /\.table-wrapper\b/, 'dist/styles.css must define .table-wrapper scroll container');
  assert.match(cssContent, /container:\s*data-table\s*\/\s*inline-size/, 'Table wrapper must use inline-size container query');
  assert.match(cssContent, /safe-area-inset-bottom/, 'Styles must pad edge UI with env(safe-area-inset-bottom)');
  assert.match(cssContent, /\.ios-body-inner\b/, 'Styles must include .ios-body-inner for non-collapsing bottom scroll padding');

  const elements = {};
  const getEl = (id) => {
    if (!elements[id]) {
      elements[id] = { id, innerHTML: '', textContent: '', className: '', value: '', style: {}, classList: { remove() {} } };
    }
    return elements[id];
  };
  let domReadyCallback = null;
  const sandbox = {
    window: {
      addEventListener(evt, cb) {
        if (evt === 'DOMContentLoaded') domReadyCallback = cb;
      }
    },
    document: { getElementById: getEl },
    console,
    Math,
    Date,
    Number,
    String,
    Object,
    Array,
    Error
  };

  vm.createContext(sandbox);
  vm.runInContext(bundleCode, sandbox);
  domReadyCallback();
  sandbox.window.appUI.quickDemoLogin('USR-OP-01');
  sandbox.window.appUI.viewMode = 'MOBILE';

  for (const scrId of ['SCR-16', 'SCR-18']) {
    sandbox.window.appUI.navigate(scrId);
    const html = getEl('screen-canvas').innerHTML;
    assert.ok(html.includes('class="ios-body-inner"'), `${scrId} in mobile mode must render .ios-body-inner`);
    assert.ok(html.includes('class="table-wrapper"'), `${scrId} must wrap data tables in .table-wrapper`);
    assert.ok(html.includes('tabindex="0" role="region" aria-labelledby="'), `${scrId} tables must be keyboard-accessible named regions`);
  }

  // kiểm tra cột thiết bị trên scr-16 không bị ép nowrap gây tràn chữ
  sandbox.window.appUI.navigate('SCR-16');
  const scr16Html = getEl('screen-canvas').innerHTML;
  assert.ok(scr16Html.includes('class="col-asset"'), 'SCR-16 maintenance asset cell must use .col-asset');
  assert.ok(scr16Html.includes('class="col-issue"'), 'SCR-16 maintenance issue cell must use .col-issue');
});

// tc-24: đối soát cước trả xe, đăng ký tài khoản sv và gửi báo cáo sự cố
runTest('TC-24', 'BR-05 Rental Fare Settlement (Debit/Refund), UC-01 Student Registration & UC-10 Student Issue Report', () => {
  const testApp = new AppController();

  // 1. thu bù cước khi thực tế cao hơn tạm tính
  const stu1 = testApp.repo.users.find((u) => u.id === 'USR-STU-01');
  const stu1Initial = stu1.walletBalance;
  const r1 = testApp.rentalService.rentVehicle({
    userId: stu1.id,
    vehicleId: 'VEH-01',
    plannedDurationMins: 30
  });
  assert.equal(r1.estimatedCost, 10000);
  testApp.rentalService.returnVehicle({
    rentalId: r1.id,
    destinationHubId: 'HUB-LTK-B4',
    actualDurationMins: 40,
    distanceKm: 3
  });
  const expectedFare1 = testApp.rentalService.calculateSub3DistanceDurationFare(40, 3); // 5000 + 40000 + 6000 = 51000
  assert.equal(expectedFare1, 51000);
  assert.equal(r1.actualCost, expectedFare1);
  assert.equal(stu1.walletBalance, stu1Initial - expectedFare1);
  assert.equal(testApp.repo.transactions[0].type, 'RENTAL_ADJUSTMENT');
  assert.equal(testApp.repo.transactions[0].amount, -(expectedFare1 - r1.estimatedCost));

  // 2. hoàn tiền chênh lệch khi thực tế thấp hơn tạm tính
  const stu2 = testApp.repo.users.find((u) => u.id === 'USR-STU-02');
  const stu2Initial = stu2.walletBalance;
  const r2 = testApp.rentalService.rentVehicle({
    userId: stu2.id,
    vehicleId: 'VEH-02',
    plannedDurationMins: 30
  });
  assert.equal(r2.estimatedCost, 14000);
  testApp.rentalService.returnVehicle({
    rentalId: r2.id,
    destinationHubId: 'HUB-LTK-A1',
    actualDurationMins: 2,
    distanceKm: 0.5
  });
  const expectedFare2 = testApp.rentalService.calculateSub3DistanceDurationFare(2, 0.5); // 5000 + 2000 + 1000 = 8000
  assert.equal(expectedFare2, 8000);
  assert.equal(r2.actualCost, expectedFare2);
  assert.equal(stu2.walletBalance, stu2Initial - expectedFare2);
  assert.equal(testApp.repo.transactions[0].type, 'REFUND');
  assert.equal(testApp.repo.transactions[0].amount, r2.estimatedCost - expectedFare2);

  // 3. đăng ký tài khoản với email @hcmut.edu.vn và mssv không trùng
  assert.throws(
    () =>
      testApp.authService.registerStudent({
        name: 'External User',
        email: 'user@gmail.com',
        studentId: '2510199',
        homeCampus: 'Cơ sở 1 (Quận 10)'
      }),
    /@hcmut\.edu\.vn/
  );

  const traceBeforeReg = testApp.repo.umlTraceLog.length;
  const newStu = testApp.authService.registerStudent({
    name: 'Phạm Minh K',
    email: 'minhk.pham2510199@hcmut.edu.vn',
    studentId: '2510199',
    homeCampus: 'Cơ sở 2 (Dĩ An)'
  });
  assert.equal(newStu.role, UserRole.STUDENT);
  assert.equal(newStu.walletBalance, 50000);
  assert.equal(testApp.repo.umlTraceLog.length, traceBeforeReg + 1);

  assert.throws(
    () =>
      testApp.authService.registerStudent({
        name: 'Duplicate Student',
        email: 'dup.student2510199@hcmut.edu.vn',
        studentId: '2510199',
        homeCampus: 'Cơ sở 1 (Quận 10)'
      }),
    /already registered/
  );

  // 4. sinh viên gửi báo cáo sự cố vào danh sách bảo trì
  const ticket = testApp.monitoringService.submitStudentReport({
    userId: newStu.id,
    hubId: 'HUB-DA-H1',
    assetCode: 'BK-SCT-19',
    description: 'Front headlight flickering during evening ride.'
  });
  assert.equal(ticket.status, 'OPEN');
  assert.equal(ticket.severity, 'MEDIUM');
  assert.equal(testApp.repo.maintenanceTickets[0].id, ticket.id);
  assert.equal(testApp.repo.umlTraceLog.length, traceBeforeReg + 2);
});

console.log('--------------------------------------------------------------');
console.log(`ALL ${passed}/24 TEST SUITES PASSED SUCCESSFULLY!`);
console.log('==============================================================');
