
const q = (key, type, concepts, prompt, file, difficulty, answerKey, verify, extra = {}) => ({ key, type, concepts, prompt, file, difficulty, answerKey, hints: [], verify, ...extra });
export default { id: 'svelte-s2-notifications', stage: 2, sizeTier: 'file',
  briefing: {
    "about": "A notification panel for a workspace. The parent passes in a list of notices (each with an id, title, kind and read flag) and an `ondismiss` callback. The component copies the notices into its own state. Two controls, a kind filter and an Unread only checkbox, are bound to state and decide which notices are visible. The count in the heading, the list with its Mark read and Dismiss buttons, and the empty message all come from that state. Mark read and Dismiss each change the notice state; Dismiss also tells the parent.",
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
      "svelte-attributes"
    ],
    "lookFor": [
      "Pick a sample inbox with one read and one unread notice. Work out by hand every number and word the screen will show, then compare each with the name of the value it comes from.",
      "`markRead` and `dismiss` both change `notices`. For each one, say what happens to the array and what changes on screen.",
      "`visible` is a `$derived.by` over `notices`, `filter` and `unreadOnly`. For each setting of the two controls, write down which notices remain.",
      "The list and the empty message sit in one `{#if}` block. For each control setting, decide which branch shows."
    ]
  }, questions: [
 q('q1','mcq',['svelte-props','svelte-derived'],'The parent supplies two unread notices: one task and one message. With both supplied notices unread and the controls left at their defaults, what unread count appears?','src/NoticePanel.svelte',2,{correct:0},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Review request',kind:'task',read:false},{id:2,title:'New reply',kind:'message',read:false}]},texts:['Notifications (2 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read DismissNew replyUnread Mark read Dismiss']} ]},{choices:["2 unread","0 unread","1 unread","No count is shown"]}),
 q('q2','short_answer',['svelte-state'],'After marking the only unread notice as read with Unread only turned off, what status is shown next to its title?','src/NoticePanel.svelte',3,{accept:['Read'],'match':'text'},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Review request',kind:'task',read:false}]},actions:[{click:'[aria-label="Mark Review request read"]'}],texts:['Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read Dismiss','Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestRead Dismiss']}]}),
 q('q3','multi_select',['svelte-state','svelte-events','svelte-control','svelte-bindings'],'A user turns on Unread only, marks the notice read, then turns Unread only off. Which statements match the visible list and local notice state?','src/NoticePanel.svelte',3,{correct:[1,3]},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Review request',kind:'task',read:false},{id:2,title:'New reply',kind:'message',read:true}]},actions:[{check:'[aria-label="Unread only"]',checked:true},{click:'[aria-label="Mark Review request read"]'},{check:'[aria-label="Unread only"]',checked:false}],texts:['Notifications (2 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read DismissNew replyRead Dismiss','Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestUnread Mark read Dismiss','Notifications (0 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only No notifications match.','Notifications (2 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Review requestRead DismissNew replyRead Dismiss']}],reasoning:'The unread-only predicate is part of the derived visible list. Marking the only unread row read removes it from that list, while the notices array still contains the row and its read flag is true.'},{choices:["A notice that was already read becomes unread.","The marked row disappears while Unread only is checked.","The row is removed from the notices array.","After Unread only is unchecked, the retained row is listed again."]}),
 q('q4','click_line',['svelte-state','svelte-derived'],'In NoticePanel.svelte, an inbox with one read and one unread notice shows two unread in the heading count. Click the line that computes that count.','src/NoticePanel.svelte',4,{file:'src/NoticePanel.svelte',range:[9,9]},{fix:{line:9,text:'  let unreadCount = $derived(notices.filter((notice) => !notice.read).length);'},check:{entry:'src/NoticePanel.svelte',props:{initial:[{id:1,title:'Reviewed',kind:'task',read:true},{id:2,title:'New reply',kind:'message',read:false}]},texts:['Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only ReviewedRead DismissNew replyUnread Mark read Dismiss']}}),
 q('q5','short_answer',['svelte-state','svelte-events'],'After dismissing the only visible notice, what message replaces the list?','src/NoticePanel.svelte',5,{accept:['No notifications match.'],'match':'text'},{checks:[{entry:'src/NoticePanel.svelte',props:{initial:[{id:7,title:'Old reminder',kind:'task',read:false}]},actions:[{click:'[aria-label="Dismiss Old reminder"]'}],texts:['Notifications (1 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only Old reminderUnread Mark read Dismiss','Notifications (0 unread) Recent activity for the current workspace. Kind AllTaskMessage Unread only No notifications match.']}]} )
]};
