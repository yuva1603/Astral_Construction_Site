import { Vector3 } from 'three';

export const CHENNAI = { lat: 12.86, lon: 80.25 };
const RAD = Math.PI / 180;

// Low-precision solar position (about 0.01 degree). In the scene +x is east and +z is south.
export const sunPosition = (date, { lat, lon } = CHENNAI) => {
  const d = date.getTime() / 86400000 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * d) * RAD;
  const L = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
  const tilt = 23.439 * RAD;
  const ra = Math.atan2(Math.cos(tilt) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(tilt) * Math.sin(L));
  const hour = ((18.697374558 + 24.06570982441908 * d) * 15 + lon) * RAD - ra;
  const phi = lat * RAD;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(hour));
  const az = Math.atan2(-Math.sin(hour), Math.tan(dec) * Math.cos(phi) - Math.sin(phi) * Math.cos(hour));
  return {
    altitude: alt / RAD,
    direction: new Vector3(Math.sin(az) * Math.cos(alt), Math.sin(alt), -Math.cos(az) * Math.cos(alt))
  };
};

// Chennai has no daylight saving, so its clock is always UTC+5:30.
const OFFSET = 330;
export const chennaiMinutes = (date = new Date()) => (date.getUTCHours() * 60 + date.getUTCMinutes() + OFFSET) % 1440;
export const dateAtChennaiMinutes = (minutes, today = new Date()) => {
  const local = new Date(today.getTime() + OFFSET * 60000);
  local.setUTCHours(0, minutes, 0, 0);
  return new Date(local.getTime() - OFFSET * 60000);
};
export const formatMinutes = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
