export const WORKOUT_GUIDE_ATTRIBUTION = {
  name: 'Workout Guide',
  creator: 'Bryl Lim',
  creatorUrl: 'https://bryllim.com',
  assetLicense: 'CC BY-SA 4.0',
  assetLicenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  source: 'https://bryllim.github.io/workout-guide/',
  packageVersion: '1.0.0',
} as const;

export function getAttributionText() {
  return `Exercise illustrations by ${WORKOUT_GUIDE_ATTRIBUTION.creator} via ${WORKOUT_GUIDE_ATTRIBUTION.name}, licensed ${WORKOUT_GUIDE_ATTRIBUTION.assetLicense}.`;
}
