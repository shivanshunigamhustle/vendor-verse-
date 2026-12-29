/** Pincode allowances approved for the current VendorVerse plan tiers. */
const DEFAULT_LIMITS: Record<string, number> = {
  free: 0,
  starter: 1,
  growth: 3,
  pro: 5,
};

export function servicePincodeLimit(
  planName: string | null | undefined,
  entitlements?: Record<string, unknown> | null,
): number {
  const configured = entitlements?.servicePincodeLimit;
  if (typeof configured === "number" && Number.isInteger(configured) && configured >= 0) {
    return configured;
  }
  return DEFAULT_LIMITS[String(planName ?? "free").trim().toLowerCase()] ?? 0;
}

export function subscriptionEnd(start: Date, billingInterval: string): Date {
  const interval = billingInterval.trim().toLowerCase();
  const end = new Date(start);
  const amountMatch = interval.match(/^(\d+)\s*(day|week|month|year)s?$/);
  const amount = amountMatch ? Number(amountMatch[1]) : 1;
  const unit = amountMatch?.[2] ?? ({ daily: "day", weekly: "week", monthly: "month", quarterly: "month", yearly: "year", annual: "year", annually: "year" } as Record<string, string>)[interval];
  if (!unit || !Number.isSafeInteger(amount) || amount < 1) throw new Error("Plan billing interval must define a positive day, week, month or year duration");
  if (unit === "day") end.setDate(end.getDate() + amount);
  else if (unit === "week") end.setDate(end.getDate() + amount * 7);
  else if (unit === "month") {
    const day = end.getDate();
    end.setDate(1);
    end.setMonth(end.getMonth() + (interval === "quarterly" && !amountMatch ? 3 : amount));
    end.setDate(Math.min(day, new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate()));
  } else if (unit === "year") end.setFullYear(end.getFullYear() + amount);
  return end;
}
