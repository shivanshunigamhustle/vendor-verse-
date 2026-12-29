import { ConfigService } from "@nestjs/config";
import { BookingsService } from "../bookings/bookings.service";
import { ContractsService } from "../contracts/contracts.service";
import { RfqService } from "../rfq/rfq.service";
import { RemoteBookingsService } from "../remote-bookings/remote-bookings.service";
import { TransactionSchedulerService } from "./transaction-scheduler.service";

describe("transaction scheduler", () => {
  const setup = () => {
    const bookings = { closeOverdue: jest.fn().mockResolvedValue(0) };
    const contracts = { closeOverdueMilestones: jest.fn().mockResolvedValue(0) };
    const rfq = { closeOverdueWorkOrders: jest.fn().mockResolvedValue(0) };
    const remoteBookings = { expireDueRequests: jest.fn().mockResolvedValue(undefined) };
    const config = { get: jest.fn().mockReturnValue("test") };
    const service = new TransactionSchedulerService(bookings as unknown as BookingsService, contracts as unknown as ContractsService, rfq as unknown as RfqService, remoteBookings as unknown as RemoteBookingsService, config as unknown as ConfigService);
    return { bookings, contracts, rfq, remoteBookings, service };
  };

  it("continues with other transaction types when one fails", async () => {
    const { bookings, contracts, rfq, service } = setup();
    bookings.closeOverdue.mockRejectedValueOnce(new Error("database error"));
    await service.poll();
    expect(rfq.closeOverdueWorkOrders).toHaveBeenCalledTimes(1);
    expect(contracts.closeOverdueMilestones).toHaveBeenCalledTimes(1);
  });

  it("does not overlap polls in the same process", async () => {
    const { bookings, rfq, service } = setup();
    let release!: () => void;
    bookings.closeOverdue.mockReturnValueOnce(new Promise<void>((resolve) => { release = resolve; }));
    const first = service.poll();
    await service.poll();
    await Promise.resolve();
    expect(bookings.closeOverdue).toHaveBeenCalledTimes(1);
    release();
    await first;
    expect(rfq.closeOverdueWorkOrders).toHaveBeenCalledTimes(1);
  });
});
