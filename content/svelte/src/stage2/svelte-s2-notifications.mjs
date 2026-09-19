import { readFileSync } from 'node:fs';
// A host page for the title checks: it sets a title, can report it, and can remove the panel (the repo file is untouched).
const HOST = `<script>
  import NoticePanel from './src/NoticePanel.svelte';
  let { initial = [] } = $props();
  let shown = $state(true);
  document.title = 'Team inbox';
  const report = () => console.log(document.title);
<\/script>
<button aria-label="Report" onclick={report}>Report</button>
<button aria-label="Hide" onclick={() => (shown = false)}>Hide</button>
{#if shown}<NoticePanel {initial} />{/if}`;
// The panel with a log line inside the effect and inside the function it returns, to count how often each runs.
const PANEL = readFileSync(new URL('../../repos/svelte-s2-notifications/files/src/NoticePanel.svelte', import.meta.url), 'utf8');
const COUNTED = PANEL.replace('document.title = `Inbox (${notices.length})`;', 'document.title = `Inbox (${notices.length})`;\n    console.log(`set ${notices.length}`);').replace('document.title = previous;', 'document.title = previous;\n      console.log("restore");');
const TWO = [{ id: 1, title: 'Review request', kind: 'task', read: false }, { id: 2, title: 'New reply', kind: 'message', read: false }];

const q = (key, type, concepts, prompt, file, difficulty, answerKey, verify, extra = {}) => ({ key, type, concepts, prompt, file, difficulty, answerKey, hints: [], verify, ...extra });
export default { id: 'svelte-s2-notifications', stage: 2, sizeTier: 'file',
  briefing: {
    "about": "A notification panel for a workspace. The parent passes in a list of notices (each with an id, title, kind and read flag) and an `ondismiss` callback. The component copies the notices into its own state. Two controls, a kind filter and an Unread only checkbox, are bound to state and decide which notices are visible. The count in the heading, the list with its Mark read and Dismiss buttons, and the empty message all come from that state. Mark read and Dismiss each change the notice state; Dismiss also tells the parent. An effect keeps the page title in step with the number of notices.",
    "files": [
      {
        "path": "src/NoticePanel.svelte",
        "role": "The whole panel: props, notice state, filters, derived list and count, markup and styles."
      }
    ],
    "lessons": [
      "svelte-props",
      "svelte-state",
      "svelte-state-proxies",
      "svelte-derived",
      "svelte-derived-by",
      "svelte-bindings",
      "svelte-events",
      "svelte-control",
      "svelte-attributes",
      "svelte-effects",
      "svelte-effect-phases"
    ],
    "lookFor": [
      "Pick a sample inbox with one read and one unread notice. Work out by hand every number and word the screen will show, then compare each with the name of the value it comes from.",
      "`markRead` and `dismiss` both change `notices`. For each one, say what happens to the array and what changes on screen.",
      "`visible` is a `$derived.by` over `notices`, `filter` and `unreadOnly`. For each setting of the two controls, write down which notices remain.",
      "The list and the empty message sit in one `{#if}` block. For each control setting, decide which branch shows.",
      "Below `markRead` the script starts an effect. Find what it writes outside the component, which state it reads, and when the function it returns runs."
    ]
  }, questions: [
 q('q1','mcq',['svelte-props','svelte-derived'],'The parent supplies two unread notices: one task and one message. With both supplied notices unread and the controls left at their defaults, what unread count appears?','src/NoticePanel.svelte',2,{correct:0},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Review request',kind:'task',read:false},{id:2,title:'New reply',kind:'message',read:false}]},texts:['Notifications (2 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read DismissNew replyUnread Mark read Dismiss']} ]},{choices:["2 unread","0 unread","1 unread","No count is shown"]}),
 q('q2','short_answer',['svelte-state'],'After marking the only unread notice as read with Unread only turned off, what status is shown next to its title?','src/NoticePanel.svelte',3,{accept:['Read'],'match':'text'},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Review request',kind:'task',read:false}]},actions:[{click:'[aria-label="Mark Review request read"]'}],texts:['Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read Dismiss','Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestRead Dismiss']}]}),
 q('q3','multi_select',['svelte-state','svelte-events','svelte-control','svelte-bindings'],'A user turns on Unread only, marks the notice read, then turns Unread only off. Which statements match the visible list and local notice state?','src/NoticePanel.svelte',3,{correct:[1,3]},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Review request',kind:'task',read:false},{id:2,title:'New reply',kind:'message',read:true}]},actions:[{check:'[aria-label="Unread only"]',checked:true},{click:'[aria-label="Mark Review request read"]'},{check:'[aria-label="Unread only"]',checked:false}],texts:['Notifications (2 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read DismissNew replyRead Dismiss','Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read Dismiss','Notifications (0 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only No notifications match.','Notifications (2 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestRead DismissNew replyRead Dismiss']}],reasoning:'The unread-only predicate is part of the derived visible list. Marking the only unread row read removes it from that list, while the notices array still contains the row and its read flag is true.'},{choices:["A notice that was already read becomes unread.","The marked row disappears while Unread only is checked.","The row is removed from the notices array.","After Unread only is unchecked, the retained row is listed again."]}),
 q('q4','click_line',['svelte-state','svelte-derived'],'In NoticePanel.svelte, an inbox with one read and one unread notice shows two unread in the heading count. Click the line that computes that count.','src/NoticePanel.svelte',4,{file:'src/NoticePanel.svelte',range:[9,9]},{fix:{line:9,text:'  let unreadCount = $derived(notices.filter((notice) => !notice.read).length);'},check:{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Reviewed',kind:'task',read:true},{id:2,title:'New reply',kind:'message',read:false}]},texts:['Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only ReviewedRead DismissNew replyUnread Mark read Dismiss']}}),
 q('q5','short_answer',['svelte-state','svelte-events'],'After dismissing the only visible notice, what message replaces the list?','src/NoticePanel.svelte',5,{accept:['No notifications match.'],'match':'text'},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:7,title:'Old reminder',kind:'task',read:false}]},actions:[{click:'[aria-label="Dismiss Old reminder"]'}],texts:['Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Old reminderUnread Mark read Dismiss','Notifications (0 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only No notifications match.']}]} ),
 q('q6','mcq',['svelte-effects','svelte-state'],'The page title is "Team inbox" before the panel is on the page. The panel mounts with two notices, the user dismisses one, and then the parent takes the panel off the page. Which option gives the page title after each of those three moments?','src/NoticePanel.svelte',3,{correct:2},{checks:[{entry:'App.svelte',files:{'App.svelte':HOST},props:{initial:TWO},actions:[{click:'[aria-label="Report"]'},{click:'[aria-label="Dismiss Review request"]'},{click:'[aria-label="Report"]'},{click:'[aria-label="Hide"]'},{click:'[aria-label="Report"]'}],logs:'Inbox (2)\nInbox (1)\nTeam inbox'}]},{choices:["Inbox (2), then Inbox (1), then Inbox (1)","Inbox (2), then Inbox (1), then Inbox (2)","Inbox (2), then Inbox (1), then Team inbox","Inbox (2), then Inbox (2), then Team inbox"]}),
 q('q7','click_line',['svelte-effects'],'In NoticePanel.svelte, once the panel is taken off the page, the page title is the one it had before the panel appeared. Click the line that brings that earlier title back.','src/NoticePanel.svelte',3,{file:'src/NoticePanel.svelte',range:[24,24]},{mutation:{line:24,text:'      document.title = "Inbox";'},check:{entry:'App.svelte',files:{'App.svelte':HOST},props:{initial:TWO},actions:[{click:'[aria-label="Hide"]'},{click:'[aria-label="Report"]'}],logs:'Team inbox'}}),
 q('q8','multi_select',['svelte-effects','svelte-events'],'A user marks one notice read and dismisses another. The parent then takes the panel off the page. Which statements describe what the effect and the function it returns do?','src/NoticePanel.svelte',4,{correct:[0,3]},{checks:[{entry:'App.svelte',files:{'App.svelte':HOST,'src/NoticePanel.svelte':COUNTED},props:{initial:TWO},actions:[{click:'[aria-label="Mark Review request read"]'},{click:'[aria-label="Dismiss New reply"]'},{click:'[aria-label="Hide"]'}],logs:'set 2\nrestore\nset 1\nrestore'}],reasoning:'The effect reads notices.length, so it runs again after a dismiss and not after Mark read (which only sets a notice field). Svelte runs the returned function before each re-run and when the component is destroyed.'},{choices:["Removing the panel runs the returned function once more.","Marking a notice read runs the effect again.","The returned function runs only when the panel is removed.","Dismissing a notice runs the returned function before the effect runs again."]})
]};
