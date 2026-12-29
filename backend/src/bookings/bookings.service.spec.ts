import { BadRequestException, ConflictException, NotFoundException } from "@nestjs/common";
import { AuthenticatedUser } from "../auth/authenticated-user.decorator";
import { DatabaseService } from "../database/database.service";
import { AuditService } from "../platform/audit.service";
import { OutboxService } from "../platform/outbox.service";
import { BookingsService } from "./bookings.service";

const user: AuthenticatedUser = { userId: "customer-1", sessionId: "session-1" };
const result = (rows: unknown[] = []) => ({ rows, rowCount: rows.length });

function harness() {
  const query = jest.fn();
  const clientQuery = jest.fn();
  const record = jest.fn().mockResolvedValue(undefined);
  const enqueue = jest.fn().mockResolvedValue(undefined);
  const database = {
    query,
    transaction: (operation: (client: unknown) => unknown) =>
      operation({ query: clientQuery }),
  } as unknown as DatabaseService;
  return {
    service: new BookingsService(
      database,
      { record } as unknown as AuditService,
      { enqueue } as unknown as OutboxService,
    ),
    query,
    clientQuery,
    record,
    enqueue,
  };
}

describe("BookingsService", () => {
  it("resolves overlapping confirmed bookings from different listings", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(result([
      { id: "keep", state: "confirmed", listing_id: "one", slot_start: new Date("2099-01-01T10:00Z"), slot_end: new Date("2099-01-01T11:00Z"), capacity_id: null },
      { id: "cancel", state: "confirmed", listing_id: "two", slot_start: new Date("2099-01-01T10:30Z"), slot_end: new Date("2099-01-01T11:30Z"), capacity_id: null },
    ])).mockResolvedValue(result());
    await expect(h.service.resolveConflicts(user, { keepBookingId: "keep", cancelBookingIds: ["cancel"] })).resolves.toEqual({ keptBookingId: "keep", cancelledBookingIds: ["cancel"] });
  });
  it("requires an idempotency key before creating a booking", async () => {
    const h = harness();
    await expect(
      h.service.create(user, {
        listingId: "listing-1",
        mode: "scheduled",
        slotStart: "2099-01-01T10:00:00.000Z",
        slotEnd: "2099-01-01T11:00:00.000Z",
        timeZone: "Asia/Kolkata",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(h.clientQuery).not.toHaveBeenCalled();
  });

  it("creates a scheduled booking with its configured deadline and capacity check", async () => {
    const h = harness();
    const start = "2099-01-01T10:00:00.000Z";
    const end = "2099-01-01T11:00:00.000Z";
    h.clientQuery
      .mockResolvedValueOnce(
        result([
          {
            id: "listing-1",
            vendor_id: "vendor-1",
            category_id: "category-1",
            config_version_number: 1,
            title: "Repair service",
            price_min_minor: "5000",
            price_currency: "INR",
            time_zone: "Asia/Kolkata",
            instant_booking_enabled: false,
            content_state: "approved",
            owner_user_id: "vendor-owner",
            account_status: "active",
            configuration: { responseDeadlineSeconds: 3600 },
          },
        ]),
      )
      .mockResolvedValueOnce(result([{ id: "capacity-1" }]))
      .mockResolvedValueOnce(result([{ id: "booking-1" }]))
      .mockResolvedValueOnce(result([{ id: "snapshot-1" }]))
      .mockResolvedValueOnce(result());
    h.query.mockResolvedValueOnce(
      result([
        {
          id: "booking-1",
          customer_user_id: user.userId,
          vendor_id: "vendor-1",
          listing_id: "listing-1",
          booking_mode: "scheduled",
          series_id: null,
          occurrence_number: null,
          accepted_terms_snapshot_id: null,
          state: "requested",
          requested_terms: {},
          slot_start: new Date(start),
          slot_end: new Date(end),
          time_zone: "Asia/Kolkata",
          response_due_at: new Date("2099-01-01T12:00:00.000Z"),
          capacity_id: "capacity-1",
          decline_reason: null,
          cancellation_reason: null,
          created_at: new Date("2098-01-01T00:00:00.000Z"),
          updated_at: new Date("2098-01-01T00:00:00.000Z"),
        },
      ]),
    ).mockResolvedValueOnce(result());

    const booking = await h.service.create(
      user,
      {
        listingId: "listing-1",
        mode: "scheduled",
        slotStart: start,
        slotEnd: end,
        timeZone: "Asia/Kolkata",
        capacityId: "capacity-1",
      },
      "request-1",
    );

    expect(booking).toMatchObject({
      id: "booking-1",
      state: "requested",
      capacityId: "capacity-1",
      timeZone: "Asia/Kolkata",
    });
    expect(h.clientQuery.mock.calls[1][0]).toContain("availability_capacity");
    expect(h.clientQuery.mock.calls[2][0]).toContain("response_due_at");
    expect(h.clientQuery.mock.calls[3][0]).toContain("booking_events");
    expect(h.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "booking.create" }),
      expect.anything(),
    );
  });

  it("does not expose modifications for an inaccessible booking", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(result());
    await expect(h.service.get(user, "booking-1")).rejects.toBeInstanceOf(NotFoundException);
    expect(h.query).toHaveBeenCalledTimes(1);
  });

  it("returns an open proposal with its author for a booking party", async () => {
    const h = harness();
    h.query.mockResolvedValueOnce(result([{ id: "booking-1", customer_user_id: user.userId }]))
      .mockResolvedValueOnce(result([{ id: "mod-1", proposed_terms: { scope: "Repair" }, created_by_user_id: user.userId, created_at: new Date("2026-01-01") }]));
    await expect(h.service.get(user, "booking-1")).resolves.toMatchObject({ openModification: { id: "mod-1", proposedBy: "customer", proposedTerms: { scope: "Repair" } } });
  });

  it.each([
    ["the proposer", "customer-1", "confirmed"],
    ["a closed booking", "vendor-owner", "closed"],
  ])("rejects a modification decision by %s", async (_label, proposer, bookingState) => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(result([{ booking_id: "booking-1", state: "proposed", customer_user_id: user.userId, vendor_id: "vendor-1", booking_state: bookingState, created_by_user_id: proposer }]))
      .mockResolvedValueOnce(result());
    await expect(h.service.decideModification(user, "mod-1", { accept: true })).rejects.toBeInstanceOf(ConflictException);
    expect(h.clientQuery).toHaveBeenCalledTimes(2);
    expect(h.record).not.toHaveBeenCalled();
  });

  it("lets the other party decline an open proposal without changing terms", async () => {
    const h = harness();
    h.clientQuery.mockResolvedValueOnce(result([{ booking_id: "booking-1", state: "proposed", customer_user_id: user.userId, vendor_id: "vendor-1", booking_state: "confirmed", created_by_user_id: "vendor-owner" }]))
      .mockResolvedValueOnce(result())
      .mockResolvedValueOnce(result())
      .mockResolvedValueOnce(result());
    await expect(h.service.decideModification(user, "mod-1", { accept: false })).resolves.toEqual({ id: "mod-1", state: "declined" });
    expect(h.clientQuery.mock.calls[2][0]).toContain("UPDATE booking_modifications");
    expect(h.clientQuery.mock.calls[2][1]).toEqual(["mod-1", "declined", user.userId]);
    expect(h.clientQuery.mock.calls.some(([sql]) => sql.includes("UPDATE bookings SET requested_terms"))).toBe(false);
    expect(h.record).toHaveBeenCalled();
  });
});
