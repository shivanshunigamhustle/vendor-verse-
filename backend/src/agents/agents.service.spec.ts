import { NotFoundException } from "@nestjs/common";
import { DatabaseService } from "../database/database.service";
import { AuditService } from "../platform/audit.service";
import { AgentsService } from "./agents.service";

const user = { userId: "agent", sessionId: "session" };
const rows = (items: unknown[]) => ({ rows: items, rowCount: items.length });

function harness() {
  const query = jest.fn();
  const clientQuery = jest.fn();
  const record = jest.fn();
  const database = { query, transaction: (fn: (client: unknown) => Promise<unknown>) => fn({ query: clientQuery }) } as unknown as DatabaseService;
  return { service: new AgentsService(database, { record } as unknown as AuditService), query, clientQuery, record };
}

describe("AgentsService", () => {
  it("does not update a task outside the agent's assignment", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(rows([]));
    await expect(h.service.updateTask(user, "task", { completed: true })).rejects.toBeInstanceOf(NotFoundException);
    expect(h.clientQuery.mock.calls[0][1]).toEqual(["task", "agent", true]);
    expect(h.record).not.toHaveBeenCalled();
  });

  it("assigns a task to the lead's agent and audits the creation", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(rows([{ id: "task" }]));
    await expect(h.service.createTask(user, { leadId: "lead", title: "  Collect details  " })).resolves.toEqual({ id: "task" });
    expect(h.clientQuery.mock.calls[0][1]).toEqual(["lead", "agent", "Collect details"]);
    expect(h.record).toHaveBeenCalledWith(expect.objectContaining({ action: "agent_task.created" }), expect.anything());
  });
  it("scopes dated follow-up activities to the active assigned agent", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(rows([{ id: "activity", lead_id: "lead", activity_type: "call", follow_up_at: new Date("2026-12-15T10:00:00Z"), prospect_name: "Prospect", business_name: null }]));
    const result = await h.service.followUps(user);
    expect(h.query.mock.calls[0][1]).toEqual(["agent", 0]);
    expect(h.query.mock.calls[0][0]).toContain("l.assigned_agent_user_id = $1 AND p.status = 'active'");
    expect(h.query.mock.calls[0][0]).toContain("CASE WHEN a.follow_up_at >= CURRENT_TIMESTAMP THEN a.follow_up_at END ASC");
    expect(h.query.mock.calls[0][0]).toContain("CASE WHEN a.follow_up_at < CURRENT_TIMESTAMP THEN a.follow_up_at END DESC");
    expect(result.items[0]).toMatchObject({ id: "activity", leadId: "lead", prospectName: "Prospect" });
  });
  it("returns a next page only when another follow-up exists", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(rows(Array.from({ length: 101 }, (_, id) => ({ id: String(id) }))));
    const first = await h.service.followUps(user, 100);
    expect(first.items).toHaveLength(100);
    expect(first.nextOffset).toBe(200);
    expect(h.query.mock.calls[0][1]).toEqual(["agent", 100]);
    h.query.mockResolvedValueOnce(rows([{ id: "last" }]));
    const last = await h.service.followUps(user, 200);
    expect(last.nextOffset).toBeNull();
  });
  it("does not create a lead for an inactive profile", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(rows([]));
    await expect(h.service.create(user, { prospectName: "Prospect" })).rejects.toBeInstanceOf(NotFoundException);
    expect(h.clientQuery).toHaveBeenCalledTimes(1);
  });

  it("scopes lead detail to the assigned agent", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(rows([]));
    await expect(h.service.get(user, "lead")).rejects.toBeInstanceOf(NotFoundException);
    expect(h.query.mock.calls[0][1]).toEqual(["lead", "agent"]);
  });

  it("audits a new lead in the creation transaction", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(rows([{}]));
    h.clientQuery.mockResolvedValueOnce(rows([{
      id: "lead", assigned_agent_user_id: "agent", created_by_user_id: "agent",
      prospect_name: "Prospect", business_name: null, contact_details: {}, status: "new",
      converted_vendor_id: null, created_at: new Date(), updated_at: new Date(),
    }]));
    const lead = await h.service.create(user, { prospectName: "Prospect" });
    expect(lead.id).toBe("lead");
    expect(h.record).toHaveBeenCalledWith(expect.objectContaining({ action: "sales_lead.created" }), expect.anything());
  });
});
