import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { BookingsService } from "../bookings/bookings.service";
import { ContractsService } from "../contracts/contracts.service";
import { RfqService } from "../rfq/rfq.service";
import { RemoteBookingsService } from "../remote-bookings/remote-bookings.service";

// Operational polling interval; the actual deadlines remain transaction rules.
export const TRANSACTION_POLL_INTERVAL_MS = 60_000;

@Injectable()
export class TransactionSchedulerService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(TransactionSchedulerService.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(
    private readonly bookings: BookingsService,
    private readonly contracts: ContractsService,
    private readonly rfq: RfqService,
    private readonly remoteBookings: RemoteBookingsService,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap(): void {
    if (this.config.get("APP_ENV") === "test") return;
    void this.poll();
    this.timer = setInterval(() => void this.poll(), TRANSACTION_POLL_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async poll(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      for (const [name, run] of [
        ["booking requests", () => this.remoteBookings.expireDueRequests()],
        ["bookings", () => this.bookings.closeOverdue()],
        ["work orders", () => this.rfq.closeOverdueWorkOrders()],
        ["milestones", () => this.contracts.closeOverdueMilestones()],
      ] as const) {
        try {
          await run();
        } catch (error) {
          this.logger.error(`Transaction poll failed for ${name}: ${error instanceof Error ? error.message : error}`);
        }
      }
    } finally {
      this.running = false;
    }
  }
}
