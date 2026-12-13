// Gamla stan i Stockholm. Kvarteren ligger i city.js och de kända byggnaderna i landmarks.js.
import { City } from '../city.js';
import * as L from '../landmarks.js';

export default {
  flag: ['#0b5c9e', '#f5c518', 'cross'],
  async build(B, signs, { step, flag }) {
    const city = new City(B, signs); city.build();
    await step('Raising the church towers …');
    L.borshuset(B); L.brunnen(B); L.storkyrkan(B); L.slottet(B); L.tyskaKyrkan(B); L.skyline(B, city);
    flag(13.5, 29, -101, 5, 12); flag(84.5, 0, -90, 3.4, 10); flag(96, 0, 140); flag(115.2, 1, -44, 1.8, 4); flag(115.2, 1, 63, 1.8, 4);
    return { geometry: city.groundGeometry, surface: 'cobble' };
  },
};
