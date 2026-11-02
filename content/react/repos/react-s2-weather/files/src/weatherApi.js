// A stand-in for a weather service: the same shape as a real one, with a short delay.
export const CITIES = ['Lisbon', 'Oslo', 'Nairobi'];

const LATENCY_MS = 15;
const OUTLOOK_LIMIT = 5; // the free plan allows five outlook requests per session

const CURRENT = {
  Lisbon: { tempC: 22, condition: 'Partly cloudy', humidity: 64 },
  Oslo: { tempC: 4, condition: 'Rain', humidity: 88 },
  Nairobi: { tempC: 25, condition: 'Sunny', humidity: 41 },
};

const OUTLOOK = {
  Lisbon: [
    { day: 'Mon', highC: 24, lowC: 16 },
    { day: 'Tue', highC: 21, lowC: 15 },
    { day: 'Wed', highC: 19, lowC: 13 },
    { day: 'Thu', highC: 23, lowC: 14 },
  ],
  Oslo: [
    { day: 'Mon', highC: 6, lowC: 1 },
    { day: 'Tue', highC: 3, lowC: -2 },
    { day: 'Wed', highC: 5, lowC: 0 },
    { day: 'Thu', highC: 8, lowC: 2 },
  ],
  Nairobi: [
    { day: 'Mon', highC: 26, lowC: 14 },
    { day: 'Tue', highC: 27, lowC: 15 },
    { day: 'Wed', highC: 24, lowC: 14 },
    { day: 'Thu', highC: 25, lowC: 13 },
  ],
};

let outlookRequests = 0;

function later(produce) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        resolve(produce());
      } catch (error) {
        reject(error);
      }
    }, LATENCY_MS);
  });
}

export function getCurrent(city) {
  return later(() => {
    if (!CURRENT[city]) throw new Error(`No weather for ${city}`);
    return { city, ...CURRENT[city] };
  });
}

export function getOutlook(city, { days }) {
  outlookRequests += 1;
  return later(() => {
    if (outlookRequests > OUTLOOK_LIMIT) throw new Error(`Too many requests (limit ${OUTLOOK_LIMIT})`);
    if (!OUTLOOK[city]) throw new Error(`No outlook for ${city}`);
    return OUTLOOK[city].slice(0, days).map((entry) => ({ ...entry }));
  });
}
