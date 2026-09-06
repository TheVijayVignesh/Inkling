const fence = (s) => `\`\`\`js\n${s}\n\`\`\``;
const d = (s, output) => ({ driver:s, output });
export default {
  id:'js-s2-ingest', stage:2, sizeTier:'file',
  briefing: {
    "about": "A parser for a log of service rows. Each line is a compact row such as `A12|ok|4`: a zone letter, a numeric id, a status (`ok`, `hold` or `skip`) and a number of units, joined by pipes. A regular expression, `rowPattern`, says what a valid row looks like, and `parseRow` turns a match into an object with numbers for the id and units, or `null` when the line does not match. The rest of the file works on those objects or on the raw text: it parses a whole batch, keeps the accepted rows, totals units per zone into a sorted report, lists the lines that did not parse, and counts rows by status.",
    "files": [
      {
        "path": "src/index.js",
        "role": "The row pattern, the parser, and every helper that filters, totals, counts or reports rows."
      }
    ],
    "lessons": [
      "js-regex",
      "js-arrays",
      "js-collections",
      "js-strings",
      "js-destructuring"
    ],
    "lookFor": [
      "Read `rowPattern` piece by piece first: its anchors, capture groups and allowed statuses decide what every other helper sees.",
      "The pattern is tested in more than one place. Compare what each place does to the text before testing it.",
      "Captured groups are always strings. Note where they become numbers and where they stay text.",
      "A `Map` keeps keys in the order they were first set. Use that order when you read a total or a count."
    ]
  }, questions:[
    {key:'q1',type:'predict_output',concepts:['js-regex','js-arrays'],file:'src/index.js',prompt:'Parse the valid rows, exclude held and malformed rows from the accepted totals, and print both outputs. What appears?\n\n'+fence(`import { parseBatch, report, rowIds } from './src/index.js';\nconst text='A12|ok|4\\nA13|hold|8\\nB3|ok|2'; const rows=parseBatch(text);\nconsole.log(report(text).map(([zone,n])=>zone+':'+n).join('|')); console.log(rowIds(rows).join(','));`),answerKey:null,hints:['The regular expression has four capture groups; malformed lines become null before aggregation.'],difficulty:2,verify:{output:'A:4|B:2\nA12,A13,B3'}},
    {key:'q2',type:'short_answer',concepts:['js-regex'],file:'src/index.js',prompt:'What single value does `parseRow("a12|ok|4")` return?',answerKey:{accept:['null'],match:'exact'},hints:[],difficulty:2,verify:{checks:[d(`import { parseRow } from './src/index.js'; console.log(parseRow('a12|ok|4'));`,'null')]}},
    {key:'q3',type:'multi_select',concepts:['js-regex','js-arrays'],file:'src/index.js',prompt:'For `A12|ok|4`, `B3|hold|8`, and `bad`, which statements are true? Select all that apply.',choices:['The parsed id and units are numbers.','The report includes units from held rows.','The malformed line appears in rejectedLines.','The status set from parsed rows includes skip.'],answerKey:{correct:[0,2]},hints:['Trace null filtering separately from status filtering.'],difficulty:3,verify:{checks:[d(`import { parseBatch, report, rejectedLines, statuses } from './src/index.js';\nconst t='A12|ok|4\\nB3|hold|8\\nbad'; const rows=parseBatch(t); console.log(typeof rows[0].id, typeof rows[0].units); console.log(report(t).map(x=>x[1]).join(',')); console.log(rejectedLines(t).join(',')); console.log([...statuses(rows)].join(','));`,'number number\n4\nbad\nok,hold')]}},
    {key:'q4',type:'click_line',concepts:['js-regex'],file:'src/index.js',prompt:'A vendor adds whitespace around each row, but valid rows with surrounding whitespace start appearing in the malformed-row report. While reviewing index.js, click the line with the inconsistent match.',answerKey:{file:'src/index.js',range:[33,33]},hints:['Compare the value passed to the expression in this path with the parser path.'],difficulty:4,verify:{fix:{line:33,text:'  return text.split(/\\r?\\n/).filter((line) => line.trim() && !rowPattern.test(line.trim()));'},check:{driver:`import { rejectedLines } from './src/index.js'; console.log(rejectedLines('  A12|ok|4  \\nbroken').join(','));`,output:'broken'}}},
    {key:'q5',type:'short_answer',concepts:['js-arrays'],file:'src/index.js',prompt:'Given these three rows: `A12|ok|4`, `A13|hold|8`, `B3|ok|2`, what entries does `countByStatus(rowsForZone(rows, "A"))` contain? Write status=count pairs in insertion order, separated by a comma and space.',answerKey:{accept:['ok=1, hold=1'],match:'exact'},hints:[],difficulty:5,verify:{checks:[d(`import { parseBatch, rowsForZone, countByStatus } from './src/index.js'; const rows=parseBatch('A12|ok|4\\nA13|hold|8\\nB3|ok|2'); console.log([...countByStatus(rowsForZone(rows,'A'))].map(([k,v])=>k+'='+v).join(', '));`,'ok=1, hold=1')]}},
  ]
};
