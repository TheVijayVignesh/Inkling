const fence = (s) => `\`\`\`js\n${s}\n\`\`\``;
const d = (s, output) => ({ driver: s, output });
export default {
  id: 'js-s2-sessions', stage: 2, sizeTier: 'file',
  briefing: {
    "about": "Session tracking for an audit trail. `createSession` builds one session object for a user. Its state (whether it is active, when it was last seen, and a list of events) lives in local variables that only the session's methods can reach. `touch` records a visit and returns `this`, `close` marks the session closed and records that too, `status` reports the current state, and `history` hands out the events. A clock function, passed in, supplies the times. `makeRegistry` keeps sessions in a `Map` by user id and can list active users or close them all. The helpers at the bottom call these methods in different ways.",
    "files": [
      {
        "path": "src/index.js",
        "role": "The session factory, the registry, and helpers that call session methods."
      }
    ],
    "lessons": [
      "js-closures",
      "js-this",
      "js-collections",
      "js-functions",
      "js-values-copy",
      "js-arrays",
      "js-destructuring",
      "js-scope",
      "js-modules"
    ],
    "lookFor": [
      "List the variables declared in `createSession` and which methods can read or write each one. Then list what `status` and `history` hand back to the caller.",
      "For each helper at the bottom of the file, find how it calls a session method: what, if anything, stands before the dot when the method runs.",
      "Read `open`, `activeUsers` and `closeAll` in `makeRegistry`. For each, say what it does to the `sessions` Map and what is left in it afterwards.",
      "`[...sessions.values()]` spreads a Map's values into an array, and `.at(-1)` is the last item of an array. Find where each is used and what it is given."
    ]
  }, questions: [
    { key:'q1', type:'predict_output', concepts:['js-closures','js-this'], file:'src/index.js', prompt:'Track two touches, advance the clock, and inspect both the summary and latest event. What is printed?\n\n'+fence(`import { createSession, summarize, latestEvent } from './src/index.js';\nlet t=10; const s=createSession('u7',()=>t); const receiver=s.touch(); t=14; receiver.touch('sync');\nconsole.log(summarize(s)); console.log(latestEvent(s).at); console.log(receiver===s);`), answerKey:null, hints:['Track the event created by each method call and the clock value at that point.'], difficulty:2, verify:{ output:'u7:open:2\n14\ntrue' } },
    { key:'q2', type:'short_answer', concepts:['js-closures','js-this'], file:'src/index.js', prompt:'These files are ES modules, so their code runs in strict mode. Start with a fresh active session from `createSession("a")`. Save its `touch` method in a variable, call the saved function with label `x`, then print `String(returnValue)` and `s.status().eventCount`. What two values appear? Write them separated by one space.', answerKey:{ accept:['undefined 1'], match:'exact' }, hints:[], difficulty:2, verify:{ checks:[d(`import { createSession } from './src/index.js';\nconst s=createSession('a'); const touch=s.touch; const result=touch('x'); console.log(String(result), s.status().eventCount);`,'undefined 1')] } },
    { key:'q3', type:'multi_select', concepts:['js-closures'], file:'src/index.js', prompt:'Which registry outcomes follow from the implementation? Select all that apply.', choices:['Opening the same id twice returns the same session object.','Closing all sessions removes their keys from the registry.','activeUsers returns a new array of open user IDs.','A closed session can record another touch.'], answerKey:{ correct:[0,2] }, hints:['Separate the registry’s captured Map from each session’s private active flag.'], difficulty:3, verify:{ checks:[d(`import { makeRegistry } from './src/index.js';\nconst r=makeRegistry(); const a=r.open('x'), b=r.open('x'), c=r.open('y'); c.close(); const active1=r.activeUsers(), active2=r.activeUsers(); console.log(a===b, r.closeAll(), r.count(), active1.join(','), active1!==active2, a.touch('late'));`,'true 2 2 x true false')] } },
    { key:'q4', type:'click_function', concepts:['js-this'], file:'src/index.js', prompt:'A telemetry hook records the event, but its caller cannot chain the returned session. While reviewing index.js, locate the wrapper that causes it.', answerKey:{ file:'src/index.js', name:'touchDetached' }, hints:['Follow the function value after it is assigned to a local binding.'], difficulty:3, verify:{ fix:{ line:57, text:'  return session.touch("detached");' }, check:{ driver:`import { createSession, touchDetached } from './src/index.js';\nconst s=createSession('a'); console.log(Boolean(touchDetached(s)), s.status().eventCount);`, output:'true 1' } } },
    { key:'q5', type:'free_text', concepts:['js-closures'], file:'src/index.js', prompt:'Explain how the registry avoids duplicate sessions and how a session keeps its history and hands it out. Include what closing changes.', task:'explain-file', rubric:[{id:'registry',point:'Explains the Map keeps one session per user id and open reuses the stored instance.',weight:2},{id:'state',point:'Identifies the session history (the events list, with active and lastSeen) as local variables captured by the session methods, so only those methods can reach it.',weight:2},{id:'copies',point:'Explains history returns copies of the events (map plus spread), so callers cannot change the log.',weight:2},{id:'touch',point:'Explains touch updates lastSeen and appends an event only while active.',weight:2},{id:'close',point:'Explains close marks inactive and appends a closed event without deleting the registry entry.',weight:2}], hints:[], difficulty:5, verify:{ evidence:{ registry:'src/index.js:31-35 — open checks and reuses Map entries.', state:'src/index.js:3-5 — the session factory creates captured state.', touch:'src/index.js:8-13 — touch guards state and records timestamped events.', close:'src/index.js:14-18, 39-42 — close changes session state; closeAll retains entries.',copies:'src/index.js:22-24 — history maps each event to a spread copy.' } } },
  ]
};
