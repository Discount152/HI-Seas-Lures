// Filter preset management (localStorage-based)

export type FilterPreset = {
  id: string;
  name: string;
  filters: Record<string, string | number | boolean>;
};

const PRESETS_KEY = "bo_filter_presets";

export function saveFilterPreset(preset: FilterPreset): void {
  try {
    const existing = loadFilterPresets();
    const updated = existing.filter((p) => p.id !== preset.id);
    updated.push(preset);
    localStorage.setItem(PRESETS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}

export function loadFilterPresets(): FilterPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as FilterPreset[];
  } catch {
    return [];
  }
}

export function deleteFilterPreset(id: string): void {
  try {
    const existing = loadFilterPresets();
    const updated = existing.filter((p) => p.id !== id);
    localStorage.setItem(PRESETS_KEY, JSON.stringify(updated));
  } catch {
    // ignore storage errors
  }
}
