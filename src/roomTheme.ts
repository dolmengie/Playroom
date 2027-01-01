export const ROOM_THEMES = ['year-end', 'new-year', 'classic'] as const;
export type RoomTheme = typeof ROOM_THEMES[number];

export function isRoomTheme(value: unknown): value is RoomTheme {
  return ROOM_THEMES.some(theme => theme === value);
}

// Old rooms and clients have no theme field.
export function roomTheme(value: unknown): RoomTheme {
  return isRoomTheme(value) ? value : 'year-end';
}
