const equipmentAliases: Record<string, string> = {
  bar: 'barbell',
  barbell: 'barbell',
  bench: 'bench',
  bodyweight: 'bodyweight',
  cable: 'cable',
  cardio: 'cardio_machine',
  dumbbell: 'dumbbell',
  elliptical: 'cardio_machine',
  machine: 'machine',
  plate: 'plates',
  plates: 'plates',
  'pull-up bar': 'pull_up_bar',
  'pull up bar': 'pull_up_bar',
  'resistance band': 'resistance_band',
  resistanceband: 'resistance_band',
  treadmill: 'cardio_machine',
};

export function normalizeEquipment(value: string) {
  const normalized = value.trim().toLowerCase().replace(/[_-]+/g, ' ');
  return equipmentAliases[normalized] ?? normalized.replace(/\s+/g, '_');
}

export function equipmentMatches(available: readonly string[], required: readonly string[]) {
  const normalizedAvailable = new Set(available.map(normalizeEquipment));
  return required.every((item) => normalizedAvailable.has(normalizeEquipment(item)));
}

export function anyEquipmentMatches(available: readonly string[], options: readonly string[]) {
  const normalizedAvailable = new Set(available.map(normalizeEquipment));
  return options.some((item) => normalizedAvailable.has(normalizeEquipment(item)));
}
