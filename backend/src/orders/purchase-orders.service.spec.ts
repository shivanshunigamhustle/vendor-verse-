import { ConflictException, NotFoundException } from "@nestjs/common";
import { AuthenticatedUser } from "../auth/authenticated-user.decorator";
import { DatabaseService } from "../database/database.service";
import { AuditService } from "../platform/audit.service";
import { OutboxService } from "../platform/outbox.service";
import { PurchaseOrdersService } from "./purchase-orders.service";

const user: AuthenticatedUser = { userId: "supplier", sessionId: "session" };
const result = (rows: unknown[] = []) => ({ rows, rowCount: rows.length });
function harness() {
  const query = jest.fn(), clientQuery = jest.fn();
  const record = jest.fn().mockResolvedValue(undefined), enqueue = jest.fn().mockResolvedValue(undefined);
  const database = { query, transaction: (fn: (client: unknown) => unknown) => fn({ query: clientQuery }) } as unknown as DatabaseService;
  return { query, clientQuery, record, service: new PurchaseOrdersService(database, { record } as unknown as AuditService, { enqueue } as unknown as OutboxService) };
}

describe("purchase order disputes", () => {
  it("does not read dispute data for a non-party", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(result());
    await expect(h.service.get(user, "order")).rejects.toBeInstanceOf(NotFoundException);
    expect(h.query).toHaveBeenCalledTimes(1);
  });

  it("returns dispute outcomes without exposing the other party's case reference", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(result([{ id: "order", state: "delivered", terms_snapshot: {} }]))
      .mockResolvedValueOnce(result()).mockResolvedValueOnce(result())
      .mockResolvedValueOnce(result([
        { id: "own", support_case_id: "case-1", opened_by_user_id: "supplier", case_resolved: false, outcome: null },
        { id: "other", support_case_id: "case-2", opened_by_user_id: "buyer", case_resolved: true, outcome: "replace" },
      ]));
    const order = await h.service.get(user, "order");
    expect(order.disputes).toMatchObject([
      { id: "own", supportCaseId: "case-1", supportCaseResolved: false },
      { id: "other", supportCaseId: null, supportCaseResolved: true, outcome: "replace" },
    ]);
    expect(h.query.mock.calls[0][1]).toEqual(["order", "supplier"]);
  });

  it("rejects a case already linked to a dispute", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(result([{ id: "order", state: "delivered", party: "supplier" }]))
      .mockResolvedValueOnce(result([{}])).mockResolvedValueOnce(result([{}]));
    await expect(h.service.openDispute(user, "order", { supportCaseId: "case" })).rejects.toBeInstanceOf(ConflictException);
    expect(h.record).not.toHaveBeenCalled();
    expect(h.clientQuery).toHaveBeenCalledTimes(3);
  });

  it("links a case for an eligible order and records the change", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(result([{ id: "order", state: "delivered", party: "supplier" }]))
      .mockResolvedValueOnce(result([{}])).mockResolvedValueOnce(result())
      .mockResolvedValueOnce(result([{ id: "dispute" }]));
    await expect(h.service.openDispute(user, "order", { supportCaseId: "case" })).resolves.toEqual({ id: "dispute", purchaseOrderId: "order", outcome: null });
    expect(h.clientQuery.mock.calls[1][1]).toEqual(["case", "order"]);
    expect(h.record).toHaveBeenCalled();
  });

  it("refuses an outcome until support resolves the linked case", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(result([{ id: "dispute", purchase_order_id: "order", buyer_user_id: "buyer", buyer_vendor_id: null, supplier_vendor_id: "vendor", resolved_at: null }]))
      .mockResolvedValueOnce(result([{}]));
    await expect(h.service.resolveDispute(user, "dispute", { outcome: "replace" })).rejects.toBeInstanceOf(ConflictException);
    expect(h.record).not.toHaveBeenCalled();
    expect(h.clientQuery).toHaveBeenCalledTimes(2);
  });
});
