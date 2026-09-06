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
      "js-arrays"
    ],
    "lookFor": [
      "Each session keeps its state in a closure. Work out which variables each method can see and which callers only see through the methods.",
      "`this` is set by how a function is called, not where it was written. Check every call, including ones that store a method in a variable first.",
      "Note which methods hand out the real data and which hand out copies.",
      "Follow `open` closely to see when the registry creates a session and when it reuses one."
    ]
  }, questions: [
    { key:'q1', type:'predict_output', concepts:['js-closures','js-this'], file:'src/index.js', prompt:'Track two touches, advance the clock, and inspect both the summary and latest event. What is printed?\n\n'+fence(`import { createSession, summarize, latestEvent } from './src/index.js';\nlet t=10; const s=createSession('u7',()=>t); const receiver=s.touch(); t=14; receiver.touch('sync');\nconsole.log(summarize(s)); console.log(latestEvent(s).at); console.log(receiver===s);`), answerKey:null, hints:['Track the event created by each method call and the clock value at that point.'], difficulty:2, verify:{ output:'u7:open:2\n14\ntrue' } },
    { key:'q2', type:'short_answer', concepts:['js-closures','js-this'], file:'src/index.js', prompt:'Start with a fresh active session from `createSession("a")`. Save its `touch` method, call the saved function with label `x`, then print `String(returnValue)` and `s.status().eventCount`. What two values appear?', answerKey:{ accept:['undefined 1'], match:'exact' }, hints:[], difficulty:2, verify:{ checks:[d(`import { createSession } from './src/index.js';\nconst s=createSession('a'); const touch=s.touch; const result=touch('x'); console.log(String(result), s.status().eventCount);`,'undefined 1')] } },
    { key:'q3', type:'multi_select', concepts:['js-closures'], file:'src/index.js', prompt:'Which registry outcomes follow from the implementation? Select all that apply.', choices:['Opening the same id twice returns the same session object.','Closing all sessions removes their keys from the registry.','activeUsers returns a new array of open user IDs.','A closed session can record another touch.'], answerKey:{ correct:[0,2] }, hints:['Separate the registry’s captured Map from each session’s private active flag.'], difficulty:3, verify:{ checks:[d(`import { makeRegistry } from './src/index.js';\nconst r=makeRegistry(); const a=r.open('x'), b=r.open('x'), c=r.open('y'); c.close(); const active1=r.activeUsers(), active2=r.activeUsers(); console.log(a===b, r.closeAll(), r.count(), active1.join(','), active1!==active2, a.touch('late'));`,'true 2 2 x true false')] } },
    { key:'q4', type:'click_function', concepts:['js-this'], file:'src/index.js', prompt:'A telemetry hook records the event, but its caller cannot chain the returned session because a saved method was invoked without its object. While reviewing index.js, locate the wrapper causing the detached call.', answerKey:{ file:'src/index.js', name:'touchDetached' }, hints:['Follow the function value after it is assigned to a local binding.'], difficulty:4, verify:{ fix:{ line:57, text:'  return session.touch("detached");' }, check:{ driver:`import { createSession, touchDetached } from './src/index.js';\nconst s=createSession('a'); console.log(Boolean(touchDetached(s)), s.status().eventCount);`, output:'true 1' } } },
    { key:'q5', type:'free_text', concepts:['js-closures'], file:'src/index.js', prompt:'Explain how the registry avoids duplicate sessions and how a session retains and exposes its history. Include what closing changes.', task:'explain-file', rubric:[{id:'registry',point:'Explains the Map keeps one session per user id and open reuses the stored instance.',weight:2},{id:'state',point:'Identifies active, lastSeen, and events as state captured by the session methods.',weight:3},{id:'touch',point:'Explains touch updates lastSeen and appends an event only while active.',weight:2},{id:'close',point:'Explains close marks inactive and appends a closed event without deleting the registry entry.',weight:2}], hints:[], difficulty:5, verify:{ evidence:{ registry:'src/index.js:31-35 — open checks and reuses Map entries.', state:'src/index.js:3-5 — the session factory creates captured state.', touch:'src/index.js:8-13 — touch guards state and records timestamped events.', close:'src/index.js:14-18, 39-42 — close changes session state; closeAll retains entries.' } } },
  ]
};
