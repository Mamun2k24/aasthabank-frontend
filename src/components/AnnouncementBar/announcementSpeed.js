export const ANNOUNCEMENT_SPEED_MIN = 20;
export const ANNOUNCEMENT_SPEED_MAX = 100;
export const ANNOUNCEMENT_SPEED_DEFAULT = 48;
export const ANNOUNCEMENT_SPEED_PRESETS = [
  { label: "Slow", value: 25 },
  { label: "Normal", value: 48 },
  { label: "Fast", value: 80 },
];

export function normalizeAnnouncementSpeed(value) {
  return Number.isInteger(value) && value >= ANNOUNCEMENT_SPEED_MIN && value <= ANNOUNCEMENT_SPEED_MAX
    ? value
    : ANNOUNCEMENT_SPEED_DEFAULT;
}

// One loop travels the measured width of an identical group of messages.
export function announcementDuration(distance, speed) {
  return Math.max(0, distance) / normalizeAnnouncementSpeed(speed);
}
