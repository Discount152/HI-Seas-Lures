const TRUE_VALUES = new Set(["1", "true", "yes", "on"]);

export const SHOW_EMERGENCY_ADMIN: boolean = (() => {
  const raw = (process.env.NEXT_PUBLIC_SHOW_EMERGENCY_ADMIN ?? "false").trim().toLowerCase();
  return TRUE_VALUES.has(raw);
})();
