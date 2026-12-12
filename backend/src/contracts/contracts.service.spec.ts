import { ConflictException } from "@nestjs/common";
import { AuthenticatedUser } from "../auth/authenticated-user.decorator";
import { DatabaseService } from "../database/database.service";
import { AuditService } from "../platform/audit.service";
import { OutboxService } from "../platform/outbox.service";
import { ContractsService } from "./contracts.service";

const user: AuthenticatedUser = { userId: "u1", sessionId: "s1" };
const result = (rows: unknown[] = []) => ({ rows, rowCount: rows.length });
function harness() {
  const query = jest.fn();
  const record = jest.fn().mockResolvedValue(undefined);
  const enqueue = jest.fn().mockResolvedValue(undefined);
  const database = { transaction: (fn: (client: unknown) => unknown) => fn({ query }) } as unknown as DatabaseService;
  return { query, record, enqueue, service: new ContractsService(database, { record } as unknown as AuditService, { enqueue } as unknown as OutboxService) };
}
describe("contract version acceptance", () => {
  it("rejects a counter based on stale terms before writing a version", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(result([{ current_version: 3, state: "negotiating", party: "vendor" }]));
    await expect(h.service.counter(user, "contract-1", { scope: { title: "Changed" }, expectedVersion: 2 })).rejects.toThrow(ConflictException);
    expect(h.query).toHaveBeenCalledTimes(1);
    expect(h.record).not.toHaveBeenCalled();
  });
  it("rejects a changed version before writing an acceptance", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(result([{ current_version: 3, state: "negotiating", party: "vendor" }]));
    await expect(h.service.accept(user, "contract-1", 2)).rejects.toThrow(ConflictException);
    expect(h.query).toHaveBeenCalledTimes(1);
    expect(h.record).not.toHaveBeenCalled();
  });
  it("accepts the reviewed version and records the acceptance", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(result([{ current_version: 3, state: "negotiating", party: "vendor" }]))
      .mockResolvedValueOnce(result([{ id: "acceptance" }]))
      .mockResolvedValueOnce(result([{ count: "1" }]))
      .mockResolvedValueOnce(result([{ id: "contract-1", current_version: 3, state: "negotiating", scope: {}, schedule: {}, price_schedule: {}, term: {} }]));
    await expect(h.service.accept(user, "contract-1", 3)).resolves.toMatchObject({ currentVersion: 3, state: "negotiating" });
    expect(h.query.mock.calls[1][1]).toEqual(["contract-1", 3, "vendor", "u1"]);
    expect(h.record).toHaveBeenCalled();
  });
});


describe("contract milestone details", () => {
  it("returns the stored milestone amount, currency and terms", async () => {
    const query = jest.fn().mockResolvedValueOnce(result([{ id: "contract-1", current_version: 1, state: "active", scope: {}, schedule: {}, price_schedule: {}, term: {} }]))
      .mockResolvedValueOnce(result([]))
      .mockResolvedValueOnce(result([{ id: "milestone-1", title: "Design", amount_minor: "12500", currency: "INR", terms: { note: "draft" } }]));
    const service = new ContractsService({ query } as unknown as DatabaseService, {} as AuditService, {} as OutboxService);
    const contract = await service.get(user, "contract-1");
    expect(contract.milestones[0]).toMatchObject({ amount_minor: "12500", currency: "INR", terms: { note: "draft" } });
    expect(query.mock.calls[2][0]).toContain("amount_minor, currency");
  });
});
