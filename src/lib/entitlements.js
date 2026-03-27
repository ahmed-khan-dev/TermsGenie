const PLAN_ORDER = {
  free: 0,
  starter: 1,
  pro: 2,
};

export function normalizePlan(plan) {
  return PLAN_ORDER[plan] !== undefined ? plan : "free";
}

export function canSavePolicies(plan) {
  return PLAN_ORDER[normalizePlan(plan)] >= PLAN_ORDER.free;
}

export function canExportPdf(plan) {
  return PLAN_ORDER[normalizePlan(plan)] >= PLAN_ORDER.starter;
}

export function hasPaidPlan(plan) {
  return PLAN_ORDER[normalizePlan(plan)] >= PLAN_ORDER.starter;
}
