// điều phối ui với các service nghiệp vụ và bộ giả lập cảm biến

import { InMemoryRepository } from '../repositories/InMemoryRepository.js';
import {
  LockManager,
  SimulatedIoTSensorAdapter,
  AuthUserService,
  ParkingReservationService,
  SmartChargingSchedulerService,
  VehicleRentalService,
  RedistributionService,
  HubMonitoringService
} from '../services/HubServices.js';

export class AppController {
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
