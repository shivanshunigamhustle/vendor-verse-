import { Module } from "@nestjs/common";
import { BookingsModule } from "../bookings/bookings.module";
import { ContractsModule } from "../contracts/contracts.module";
import { RfqModule } from "../rfq/rfq.module";
import { RemoteBookingsModule } from "../remote-bookings/remote-bookings.module";
import { TransactionSchedulerService } from "./transaction-scheduler.service";

@Module({
  imports: [BookingsModule, ContractsModule, RfqModule, RemoteBookingsModule],
  providers: [TransactionSchedulerService],
})
export class TransactionSchedulerModule {}
