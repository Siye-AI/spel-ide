// Alla städer: mått, platsnamn, var lådor och västar ligger, ljus och kameraåkningar i menyn.
// x = öster, z = söder, måtten är i meter. En stad laddas åt gången; valet kommer från ?city= eller senaste valet.
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const DAY = { sun: [0.6, 0.56, 0.57], light: 0xffe2b8, power: 3.6, hemi: [0xdbe3ea, 0xb5a892, 2.1], fog: 0xcbd7e0, sky: {} };

export const SITES = {
  stockholm: {
    name: 'Gamla stan', label: 'Stockholm', sights: 'Gamla stan, the Royal Palace', line: 'Hold Stockholm’s old town against wave after wave.', other: 'The alleys',
    bounds: { x0: -104, x1: 110, z0: -165, z1: 156 }, water: true, mood: DAY,
    // Stadsholmen är högst vid Stortorget och sluttar ner mot vattnet.
    height: (x, z) => 6 * (1 - smooth(26, 80, Math.abs(x))) * smooth(-150, -100, z) * (1 - smooth(84, 147, z)),
    places: [
      ['Stortorget', -24, 24, -18, 20], ['Mårten Trotzigs gränd', -56, -40, 84, 86], ['Storkyrkobrinken', -56, -30, -68, -40], ['Trångsund', -38, 24, -46, -40],
      ['Slottsbacken', -56, 84, -98, -66], ['Köpmangatan', 24, 56, -6, 0], ['Tyska kyrkan', 0, 56, 50, 88], ['Järntorget', -24, 38, 108, 136],
      ['Västerlånggatan', -61, -56, -150, 147], ['Österlånggatan', 56, 62, -66, 147], ['Prästgatan', -40, -36, -46, 136], ['Svartmangatan', -2, 2, 20, 108],
      ['Skeppsbron', 84, 110, -165, 156], ['Munkbron', -104, -84, -165, 156], ['Slottskajen', -84, 84, -165, -150], ['Slussen', -84, 84, 147, 156],
    ],
    crates: [[-12, -15], [14, 3], [0, 121], [-58.5, 20], [-95, -20], [97, -10], [97, 85], [20, -75], [4, 58], [-58, -100], [59, 72]],
    vests: [[14, 12], [-30, -43], [0, 126], [-58.5, -30], [-95, 60], [97, 40], [30, -90], [40, 85], [59, -20]],
    spawn: [14.5, 16.8, 0.86, 0.04],
    shots: [
      [[16, 8.6, 17, 52, 6], [8, 9.4, 15, 40, 8]], [[-58.5, 3.6, 46, 0, 5], [-58.5, 4.4, 26, 0, 7]],
      [[102, 3, 70, 18, 5], [99, 6, 44, 10, 4]], [[70, 52, 150, 26, -16], [34, 60, 138, 12, -18]],
    ],
  },
  paris: {
    name: 'Paris', sights: 'Eiffel Tower, Arc de Triomphe, Notre-Dame', line: 'Hold the city of light against wave after wave.', other: 'Rue de Grenelle',
    bounds: { x0: -110, x1: 110, z0: -125, z1: 118 }, water: true,
    mood: { ...DAY, sun: [0.55, 0.5, 0.62], light: 0xffe4c2, sky: { zenith: [92, 138, 190], cloud: 0.8 } },
    places: [['Eiffel Tower', -42, 42, -104, -26], ['Champ de Mars', -49, 49, -125, 0], ['Place de l’Étoile', -49, 49, 0, 50], ['Avenue Kléber', -16, 16, 50, 88], ['Notre-Dame', 49, 110, 4, 90], ['Quai de Seine', -110, 110, 88, 118]],
    crates: [[-8, -32], [22, -106], [-24, 14], [24, 46], [56, 78], [98, 40], [-76.5, -20], [-60, 100], [40, 103], [-76.5, 66], [76.5, -62]],
    vests: [[10, -36], [-24, -100], [20, 10], [-26, 45], [84, 80], [0, 104], [-76.5, -85], [76.5, -30], [-95, 100]],
    spawn: [8, 12, 0.12, 0.2],
    shots: [[[26, 2, 2, 22, 22], [10, 3, 8, 10, 20]], [[-6, 2.2, 84, -6, 9], [-3, 3, 66, -2, 13]], [[28, 2.4, 112, -38, 12], [46, 4, 110, -22, 14]], [[96, 70, 120, 34, -16], [60, 82, 130, 20, -17]]],
  },
  rome: {
    name: 'Rome', sights: 'Colosseum, Forum, Pantheon', line: 'Hold the eternal city against wave after wave.', other: 'Via dei Fori',
    bounds: { x0: -112, x1: 112, z0: -112, z1: 112 },
    mood: { ...DAY, sun: [0.5, 0.52, 0.6], light: 0xffdba6, power: 3.8, hemi: [0xdfe4ea, 0xc0a583, 2.1], fog: 0xdcd9cf, sky: { zenith: [76, 134, 196], horizon: [232, 226, 212], cloud: 0.45 } },
    places: [['Colosseum', -94, -2, -80, -4], ['Arch of Constantine', -66, -30, -4, 20], ['Roman Forum', -106, 2, 20, 72], ['Pantheon', 42, 108, -112, -48], ['Piazza della Rotonda', 42, 108, -48, -2]],
    crates: [[-48, -42], [-65, 14], [-30, 46], [-84, 40], [56, -14], [98, -40], [74, 47], [5, 76], [-68, 92], [5, -74], [-104, -70]],
    vests: [[-40, -46], [-36, 12], [-60, 56], [90, -14], [50, -44], [40, 50], [5, 20], [-100, 72], [100, 80]],
    spawn: [2.5, -2, 0.95, 0.13],
    shots: [[[8, 2.2, 8, 50, 10], [2, 3, 4, 42, 12]], [[-44, 2, -33, 20, 10], [-54, 3, -37, -10, 9]], [[60, 2.2, -10, -28, 12], [70, 3, -18, -10, 14]], [[40, 60, 50, 46, -20], [10, 66, 66, 28, -22]]],
  },
  london: {
    name: 'London', sights: 'Big Ben, Westminster, St Paul’s', line: 'Hold Westminster against wave after wave.', other: 'Whitehall',
    bounds: { x0: -112, x1: 108, z0: -112, z1: 112 }, water: true,
    mood: { ...DAY, sun: [-0.52, 0.5, 0.5], light: 0xffead0, power: 3.1, hemi: [0xdde3e8, 0xa9a59c, 2.4], fog: 0xc9d1d6, sky: { zenith: [112, 142, 172], horizon: [214, 220, 224], cloud: 1.5 } },
    places: [['Parliament Square', 0, 60, -42, 18], ['Westminster Abbey', -6, 46, 18, 84], ['Palace of Westminster', 46, 94, -40, 112], ['Trafalgar Square', -78, 0, -44, 18], ['St Paul’s', -74, -14, -112, -44], ['Westminster Bridge', 50, 108, -60, -40], ['Victoria Embankment', 94, 108, -112, 112]],
    crates: [[20, -30], [44, 8], [-30, 6], [-58, -34], [52, 60], [101, -20], [101, 70], [-8, -90], [-43, 52], [-77, 40], [52, -84]],
    vests: [[30, 6], [-62, 4], [52, 24], [101, 30], [101, -80], [-24, -50], [-78, -66], [-8, 60], [-42, 90]],
    spawn: [24, 4, -0.95, 0.2],
    shots: [[[30, 2.4, -2, -62, 18], [38, 3, -6, -66, 22]], [[-60, 2.2, 10, -42, 14], [-50, 3, 6, -30, 18]], [[105, 3, 36, -35, 14], [105.5, 5, 12, 30, 14]], [[104, 62, 120, 42, -14], [70, 70, 130, 26, -16]]],
  },
  newyork: {
    name: 'New York', sights: 'Times Square, Empire State Building, Statue of Liberty', line: 'Hold Manhattan against wave after wave.', other: 'Midtown',
    bounds: { x0: -112, x1: 112, z0: -116, z1: 112 }, water: true,
    mood: { ...DAY, sun: [0.42, 0.68, 0.6], light: 0xfff0d6, power: 3.7, hemi: [0xdce6f0, 0xaaa69e, 2.5], sky: { zenith: [62, 118, 190], cloud: 0.6 } },
    places: [['Times Square', -27, 11, -70, 62], ['5th Avenue', 25, 41, -116, 90], ['8th Avenue', -72, -58, -116, 90], ['Battery Park', -112, 112, 88, 112], ['42nd Street', -112, 112, 12, 24], ['34th Street', -112, 112, -34, -24]],
    crates: [[-10, -6], [4, 18], [-22, -44], [33, -50], [33, 40], [-65, 0], [-40, 100], [40, 98], [77, 18], [-65, -90], [77, -73]],
    vests: [[-22, 8], [-2, -29], [-10, 50], [33, 0], [-65, 63], [0, 103], [80, 100], [60, -29], [-90, 18]],
    spawn: [-12, 20, 0, 0.14],
    shots: [[[-16, 2.4, 27, -8, 14], [-15, 3.4, 8, 4, 18]], [[33, 2.2, -2, 0, 22], [33, 4, -20, -8, 26]], [[-60, 3, 100, 190, 5], [-40, 5, 104, 176, 5]], [[130, 90, 190, 36, -10], [60, 100, 200, 18, -11]]],
  },
  tokyo: {
    name: 'Tokyo', sights: 'Shibuya crossing, Tokyo Tower, Sensō-ji', line: 'Hold the neon streets against wave after wave.', other: 'Shibuya',
    bounds: { x0: -108, x1: 108, z0: -108, z1: 108 },
    mood: { sun: [-0.72, 0.34, 0.5], light: 0xffb884, power: 3.3, hemi: [0xc9c4dc, 0x9a8a92, 2.3], fog: 0xd8b9b4, sky: { zenith: [74, 84, 146], horizon: [246, 190, 158], glow: [255, 190, 120], cloud: 0.9, cloudTint: [255, 206, 190] } },
    places: [['Shibuya Crossing', -18, 18, -18, 18], ['Sensō-ji', 36, 108, -108, -16], ['Tokyo Tower', -108, -14, -108, -44], ['Dōgenzaka', -108, -18, -18, 18], ['Center Gai', -108, -16, 18, 108]],
    crates: [[-14.5, 3], [14, -14], [60, -40], [98, -90], [-36, -60], [-95, -95], [45, 45], [75, 75], [-45, 45], [-75, 84], [0, 80]],
    vests: [[14.5, 3], [-14, -14], [50, -66], [-62, -76], [75, 45], [-75, 36], [0, -80], [80, 0], [-80, 0]],
    spawn: [9, 15, 0.5, 0.12],
    shots: [[[12, 2.4, 16, 40, 14], [4, 4, 12, 58, 12]], [[60, 2.2, -30, 0, 8], [58, 3.6, -46, -14, 10]], [[-30, 2.4, -50, 48, 24], [-36, 4, -54, 44, 28]], [[70, 64, 90, 44, -14], [40, 70, 100, 30, -15]]],
  },
};
const read = () => { try { return localStorage.getItem('gamlastan.city'); } catch { return null; } };
const wanted = [new URLSearchParams(location.search).get('city'), read()].find((c) => Object.hasOwn(SITES, c ?? ''));
export const ID = wanted ?? 'stockholm', SITE = SITES[ID];
export const BOUNDS = SITE.bounds, WATER = SITE.water ? -1.6 : -0.3;
export const heightAt = SITE.height ?? (() => 0);
export const placeAt = (x, z) => SITE.places.find(([, a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)?.[0] ?? SITE.other;
export function chooseCity(id) {
  try { localStorage.setItem('gamlastan.city', id); } catch { /* valet följer ändå med i adressen */ }
  const u = new URL(location.href); u.searchParams.set('city', id); location.href = u.href;
}
