// Ten-minute holds on the homes of the demo tower. They live in memory on purpose:
// they are short, contain no personal data, and a restart simply frees every home.
const { randomUUID } = require('node:crypto');

const FLOORS = 41;
const FIRST_HOME_FLOOR = 4; // floors 1 to 3 are the podium
const HOLD_MS = 10 * 60 * 1000;
const MAX_HOLDS_PER_VISITOR = 2;

const holds = new Map(); // floor -> { token, visitor, until, timer }

const createFloors = ({ onChange = () => {}, holdMs = HOLD_MS } = {}) => {
  const free = (floor) => {
    const hold = holds.get(floor);
    if (!hold) return;
    clearTimeout(hold.timer);
    holds.delete(floor);
    onChange({ floor, until: null });
  };

  return {
    snapshot: () => ({
      floors: FLOORS,
      firstHomeFloor: FIRST_HOME_FLOOR,
      holds: [...holds].map(([floor, { until }]) => ({ floor, until }))
    }),
    hold(floor, visitor) {
      if (!Number.isInteger(floor) || floor < FIRST_HOME_FLOOR || floor > FLOORS) return { status: 400, message: 'Choose a floor from 4 to 41' };
      if (holds.has(floor)) return { status: 409, message: 'Someone else is holding this floor' };
      if ([...holds.values()].filter((h) => h.visitor === visitor).length >= MAX_HOLDS_PER_VISITOR) {
        return { status: 429, message: `You can hold ${MAX_HOLDS_PER_VISITOR} floors at a time` };
      }
      const until = Date.now() + holdMs;
      const token = randomUUID();
      const timer = setTimeout(() => free(floor), holdMs);
      timer.unref();
      holds.set(floor, { token, visitor, until, timer });
      onChange({ floor, until });
      return { status: 201, floor, until, token };
    },
    release(floor, token) {
      const hold = holds.get(floor);
      if (!hold) return { status: 404, message: 'This floor is not on hold' };
      if (hold.token !== token) return { status: 403, message: 'Only the person who held this floor can release it' };
      free(floor);
      return { status: 200, floor };
    },
    clear: () => { for (const floor of [...holds.keys()]) free(floor); }
  };
};

module.exports = { createFloors };
