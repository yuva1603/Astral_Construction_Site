export const FLOORS = 41;
export const FIRST_HOME_FLOOR = 4;
export const FLOOR_HEIGHT = 3.3; // metres
export const floorBase = (floor) => (floor - 1) * FLOOR_HEIGHT;
// Distance to the sea horizon for eyes 1.6 m above the floor
export const horizonKm = (floor) => 3.57 * Math.sqrt(floorBase(floor) + 1.6);
