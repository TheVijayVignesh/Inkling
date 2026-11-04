import { freeText, q } from '../stagelib.mjs';

const HEAD = 'WeatherCity LisbonOsloNairobi°C°F';
const LIMIT = 'Outlook unavailable: Too many requests (limit 5)';
const FIXED = `${HEAD}Lisbon now22°CPartly cloudy, 64% humidityWarmNext 3 daysMon: 24°C / 16°CTue: 21°C / 15°CWed: 19°C / 13°C`;
const city = (name) => ({ select: 'select', value: name });
const F = { click: '[role=group] button:nth-child(2)' };

export default {
  id: 'react-s2-weather',
  stage: 2,
  sizeTier: 'file',
  mount: { entry: 'src/main.jsx', text: `${HEAD}Lisbon now22°CPartly cloudy, 64% humidityWarm${LIMIT}` },
  briefing: {
    about:
      'A weather page. A select picks one of three cities and two buttons switch the unit between Celsius and Fahrenheit. Under them are two panels: the current conditions of the chosen city and a three-day outlook. Both load from a fake weather API that answers after 15 milliseconds. The API refuses outlook requests once a session has made more than five, as a real free plan would.',
    files: [
      { path: 'src/main.jsx', role: 'Mounts the app in StrictMode.' },
      { path: 'src/App.jsx', role: 'Holds the chosen city and unit, and renders the controls and both panels.' },
      { path: 'src/CurrentWeather.jsx', role: 'The current-conditions panel with its loading and error states.' },
      { path: 'src/Outlook.jsx', role: 'The outlook panel: the days, or why there are none.' },
      { path: 'src/hooks.js', role: 'useCurrent and useOutlook: each starts a request in an effect.' },
      { path: 'src/weatherApi.js', role: 'The fake API: data per city, a delay and the request limit.' },
      { path: 'src/units.js', role: 'Temperature conversion, formatting and the comfort word.' },
    ],
    lessons: ['react-effects', 'react-effect-cleanup', 'react-effect-deps', 'react-fetching', 'react-custom-hooks', 'react-state-snapshot'],
    lookFor: [
      'For each hook, list what its effect depends on and what in the component could make that value different from one render to the next.',
      'Follow one response back to the screen: what `useOutlook` stores, which renders follow, and whether the effect runs again.',
      'What the `ignore` flag and the returned cleanup function are for.',
      'Read the API file for what each call can reject with, and where each panel shows that failure.',
    ],
  },
  questions: [
    q('q1', 'mcq', ['react-props', 'react-events', 'react-conditional'],
      'Lisbon is selected and the learner presses the Fahrenheit button. What does the current-weather panel show for the temperature and the comfort word?',
      'src/CurrentWeather.jsx', 2, { correct: 3 },
      {
        checks: [{ entry: 'src/main.jsx', actions: [F], text: `${HEAD}Lisbon now72°FPartly cloudy, 64% humidityWarm${LIMIT}` }],
      },
      { choices: ['22°F and Warm', '72°F and Hot', '72°F and Mild', '72°F and Warm'] }),
    q('q2', 'short_answer', ['react-state-snapshot', 'react-props', 'react-fetching'],
      'The learner presses Fahrenheit and then picks Oslo in the city select. What temperature does the current-weather panel show once it has loaded? Give it as shown, with the degree sign and the unit.',
      'src/units.js', 3, { accept: ['39°F', '39'], match: 'text' },
      { checks: [{ entry: 'src/main.jsx', actions: [F, city('Oslo')], text: `${HEAD}Oslo now39°FRain, 88% humidityCold${LIMIT}` }] }),
    q('q3', 'click_line', ['react-effect-deps', 'react-effects', 'react-fetching'],
      'On load, the panel with the next three days ends on an error about too many requests, although the page needed only one request for it. Click the line in that panel\'s component that gives its effect a new dependency on every render.',
      'src/hooks.js', 4, { file: 'src/Outlook.jsx', range: [6, 6] },
      {
        fix: { file: 'src/Outlook.jsx', line: 6, text: '  const options = useMemo(() => ({ days }), [days]);' },
        check: { entry: 'src/main.jsx', actions: [], text: FIXED },
      }),
    q('q4', 'click_function', ['react-props', 'react-conditional', 'react-components'],
      'For Nairobi the panel reads 25°C and the word Warm. Click the function that turns a temperature into that word.',
      'src/CurrentWeather.jsx', 2, { file: 'src/units.js', name: 'comfortLabel' },
      {
        mutation: { file: 'src/units.js', line: 15, text: "  if (celsius < 20) return 'Warm';" },
        check: { entry: 'src/main.jsx', actions: [city('Nairobi')], text: `${HEAD}Nairobi now25°CSunny, 41% humidityWarm${LIMIT}` },
      }),
    freeText('q5', 'explain-file', ['react-effect-deps', 'react-effects', 'react-custom-hooks'],
      'Explain what the outlook panel does from the moment it mounts to the moment it settles. Cover what the effect in useOutlook depends on, what Outlook passes in, what each response causes and why the panel ends on an error while the current-weather panel does not.',
      'src/Outlook.jsx', 5,
      [
        { id: 'deps', point: 'States that the effect in useOutlook depends on city and options, so it runs again whenever either has a new identity.', weight: 2 },
        { id: 'newobj', point: 'Explains that Outlook builds a fresh options object in its body on every render, so options differs on each render even though days is the same.', weight: 3 },
        { id: 'loop', point: 'Explains the cycle: a response sets a new array, which renders the component, which creates a new options object, which runs the effect and sends another request.', weight: 3 },
        { id: 'end', point: 'Explains that the cycle stops only when the API rejects after its limit and the error text is set, since setting the same text again causes no render.', weight: 2 },
        { id: 'contrast', point: 'Explains that useCurrent depends on city alone, a string with a stable value, so its panel loads once; and mentions a fix such as memoising or hoisting the options.', weight: 1 },
      ],
      {
        deps: 'src/hooks.js:47 — the dependency array is [city, options].',
        newobj: 'src/Outlook.jsx:6 — const options = { days }; creates a new object on every render.',
        loop: 'src/hooks.js:34-38 and 47 — setDays(result) renders, the new options re-runs the effect; src/Outlook.jsx:6-7.',
        end: 'src/weatherApi.js:55-60 — requests past the limit reject; src/hooks.js:40-42 — setError with the same string does not render again.',
        contrast: 'src/hooks.js:20 — useCurrent lists [city] only; fix: useMemo(() => ({ days }), [days]) in src/Outlook.jsx:6.',
      }),
  ],
};
