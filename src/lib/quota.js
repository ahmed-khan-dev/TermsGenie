import { normalizePlan } from "@/lib/entitlements";

const PLAN_LIMITS = {
  free: { lifetime: 1, monthly: null },
  starter: { lifetime: null, monthly: 10 },
  pro: { lifetime: null, monthly: null },
};

export function getPlanLimits(plan) {
  return PLAN_LIMITS[normalizePlan(plan)] || PLAN_LIMITS.free;
}

export function getCurrentMonthRange() {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

  return {
    startIso: start.toISOString(),
    endIso: end.toISOString(),
  };
}

export function getRemainingGenerations(plan, usageCount) {
  const limits = getPlanLimits(plan);

  if (limits.lifetime === null && limits.monthly === null) {
    return null;
  }

  const allowed = limits.monthly ?? limits.lifetime;
  return Math.max(allowed - usageCount, 0);
}

export function getQuotaMessage(plan) {
  const normalizedPlan = normalizePlan(plan);

  if (normalizedPlan === "free") {
    return "Upgrade to Starter for more policies";
  }

  if (normalizedPlan === "starter") {
    return "Starter includes 10 policy generations per month. Upgrade to Pro for unlimited generations.";
  }

  return "Your plan includes policy generation access.";
}
