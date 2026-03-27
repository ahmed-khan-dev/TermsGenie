export const ANON_GENERATION_KEY = 'anonGenerationUsed';
export const GENERATED_POLICY_KEY = 'generatedPolicy';
export const CURRENT_POLICY_ID_KEY = 'currentPolicyId';
export const PENDING_POLICY_KEY = 'pendingPolicy';
export const PENDING_POLICY_COOKIE = 'pendingPolicy';

export function readGeneratedPolicy() {
  if (typeof window === 'undefined') {
    return null;
  }

  const raw = window.localStorage.getItem(GENERATED_POLICY_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && typeof parsed.policy === 'string') {
      return parsed;
    }
  } catch {
    return {
      policy: raw,
      generatedAt: null,
      userId: 'guest',
      productName: window.localStorage.getItem('productName') || '',
      policyType: window.localStorage.getItem('policyType') || '',
      inputData: null,
      pendingSave: false,
    };
  }

  return null;
}

export function writeGeneratedPolicy(payload) {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(GENERATED_POLICY_KEY, JSON.stringify(payload));
  window.localStorage.setItem('productName', payload.productName || '');
  window.localStorage.setItem('policyType', payload.policyType || '');
}

export function clearGeneratedPolicy() {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.removeItem(GENERATED_POLICY_KEY);
  window.localStorage.removeItem('productName');
  window.localStorage.removeItem('policyType');
  window.localStorage.removeItem(CURRENT_POLICY_ID_KEY);
}

export function setPendingPolicyFlag(value) {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return;
  }

  if (value) {
    window.localStorage.setItem(PENDING_POLICY_KEY, 'true');
    document.cookie = `${PENDING_POLICY_COOKIE}=true; path=/; max-age=600; samesite=lax`;
    return;
  }

  window.localStorage.removeItem(PENDING_POLICY_KEY);
  document.cookie = `${PENDING_POLICY_COOKIE}=; path=/; max-age=0; samesite=lax`;
}

export function hasPendingPolicy() {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.localStorage.getItem(PENDING_POLICY_KEY) === 'true';
}
