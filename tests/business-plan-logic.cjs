// Run: node tests/business-plan-logic.cjs
const assert = require("node:assert/strict");
const BP = require("../review/business-plan-638bdc6acda4/plan-logic.js");
const BPC = require("../review/business-plan-638bdc6acda4/plan-content.js");

let tests = 0;
function test(name, fn) {
  fn();
  tests++;
  console.log("PASS " + name);
}

// Sam Carter, the made-up loan officer in the sample Brooks reviewed.
const SAM = {
  units2026: 48,
  volume2026: "16.8 million",
  fLeads: 240,
  fFunded: 48,
  incomeGoal: "200,000",
  avgLoan: "$350,000",
  bps: 100,
  honest_v2v: 25,
  honest_events: 0.5,
  commit_v2v: 50,
  commit_f2f: 5,
  commit_bb: 2,
  commit_social: 3,
  commit_events: 1
};
const WEEK6 = { v2v: 46, f2f: 5, bb: 1, social: 3, events: 1, leads: 5, pulls: 3, funded: 1 };

test("money reads the ways a loan officer types a number", () => {
  assert.equal(BP.money("350,000"), 350000);
  assert.equal(BP.money("$350k"), 350000);
  assert.equal(BP.money("16.8 million"), 16800000);
  assert.equal(BP.money("16.8m"), 16800000);
  assert.equal(BP.money(200000), 200000);
  assert.equal(BP.money("lots"), 0);
  assert.equal(BP.money(""), 0);
});

test("plan math matches the sample Brooks reviewed", () => {
  const p = BP.buildPlan(SAM);
  assert.equal(p.perLoan, 3500);
  assert.equal(p.loans, 58);
  assert.equal(p.volume, 20300000);
  assert.equal(p.income26, 168000);
  assert.equal(p.growthPct, 19);
  assert.equal(p.growthLabel, "Realistic");
  assert.deepEqual(
    p.rows.map((r) => [r.week, r.day, r.month, r.year]),
    [
      [50, 10, 208, 2500],
      [5, 1, 21, 250],
      [2, 1, 8, 100],
      [3, 1, 13, 150],
      [1, 1, 4, 50]
    ]
  );
});

test("25-5-1 turns 58 loans into weekly and daily numbers", () => {
  const p = BP.buildPlan(SAM);
  assert.equal(p.callsYear, 1450);
  assert.equal(p.leadsYear, 290);
  assert.equal(p.callsWeek, 29);
  assert.equal(p.callsDay, 6);
  assert.equal(p.leadsWeek, 6);
  assert.equal(p.perWeek, 1.2);
  assert.equal(p.v2vGap, 21);
});

test("own funnel is used when given and skipped when blank or impossible", () => {
  const own = BP.buildPlan(SAM).own;
  assert.equal(own.ratePct, 20);
  assert.equal(own.leadsNeeded, 290);
  assert.equal(own.betterLoans, 65);
  assert.equal(own.extraLoans, 7);
  assert.equal(own.extraIncome, 24500);
  assert.equal(BP.buildPlan({ ...SAM, fLeads: "", fFunded: "" }).own, null);
  assert.equal(BP.buildPlan({ ...SAM, fLeads: 10, fFunded: 48 }).own, null);
});

test("growth label follows 20% realistic, 50% stretch", () => {
  const at = (goal) => BP.buildPlan({ ...SAM, incomeGoal: goal }).growthLabel;
  assert.equal(at(168000), "At or below 2026");
  assert.equal(at(201600), "Realistic"); // exactly 20%
  assert.equal(at(210000), "A stretch"); // 25%
  assert.equal(at(252000), "A stretch"); // exactly 50%
  assert.equal(at(260000), "Past a stretch");
});

test("blank answers give zeros, never NaN", () => {
  const p = BP.buildPlan({});
  assert.equal(p.loans, 0);
  assert.equal(p.callsWeek, 0);
  assert.equal(p.growthPct, null);
  assert.equal(p.own, null);
  assert.ok(Object.values(p).every((v) => typeof v !== "number" || Number.isFinite(v)));
});

test("pace status: 90% on pace, 70% drifting, below that off pace", () => {
  assert.equal(BP.status(27, 30), "On pace");
  assert.equal(BP.status(5, 6), "Drifting");
  assert.equal(BP.status(21, 30), "Drifting");
  assert.equal(BP.status(8, 12), "Off pace");
  assert.equal(BP.status(3, 0), "");
});

test("made-up earlier weeks reproduce the sample history", () => {
  const h = BP.demoHistory(BP.buildPlan(SAM));
  const col = (k) => h.map((w) => w[k]);
  assert.deepEqual(col("v2v"), [44, 40, 46, 42, 53]);
  assert.deepEqual(col("f2f"), [5, 4, 5, 4, 4]);
  assert.deepEqual(col("bb"), [1, 2, 1, 1, 2]);
  assert.deepEqual(col("social"), [3, 2, 3, 3, 3]);
  assert.deepEqual(col("events"), [1, 0, 1, 1, 1]);
  assert.deepEqual(col("leads"), [5, 4, 6, 5, 6]);
  assert.deepEqual(col("pulls"), [2, 3, 2, 2, 4]);
  assert.deepEqual(col("funded"), [1, 1, 1, 1, 1]);
});

test("week 6 scorecard matches the sample grid", () => {
  const plan = BP.buildPlan(SAM);
  const sc = BP.buildScorecard(plan, WEEK6, BP.demoHistory(plan));
  const row = (k) => sc.rows.find((r) => r.key === k);
  assert.equal(sc.weekNum, 6);
  assert.deepEqual(
    [row("v2v").week, row("v2v").month, row("v2v").monthTarget, row("v2v").ytd, row("v2v").ytdTarget, row("v2v").status],
    [46, 99, 100, 271, 300, "On pace"]
  );
  assert.deepEqual([row("f2f").ytd, row("f2f").status], [27, "On pace"]);
  assert.deepEqual([row("bb").month, row("bb").ytd, row("bb").ytdTarget, row("bb").status], [3, 8, 12, "Off pace"]);
  assert.deepEqual([row("social").ytd, row("social").status], [17, "On pace"]);
  assert.deepEqual([row("events").ytd, row("events").status], [5, "Drifting"]);
  assert.deepEqual([row("leads").ytd, row("leads").ytdTarget, row("leads").status], [31, 36, "Drifting"]);
  assert.deepEqual(sc.pulls, { week: 3, month: 7, ytd: 16 });
  assert.deepEqual(sc.funded, { week: 1, month: 2, ytd: 6, pace: 7, status: "Drifting" });
  assert.equal(sc.hits, 3);
  assert.equal(sc.hitsOf, 6);
  assert.equal(sc.watch.key, "bb");
  assert.deepEqual(sc.check, { calls: 271, expectedLeads: 54, leads: 31 });
});

test("first week scorecard has no history", () => {
  const plan = BP.buildPlan(SAM);
  const sc = BP.buildScorecard(plan, WEEK6, []);
  assert.equal(sc.weekNum, 1);
  assert.equal(sc.rows[0].month, 46);
  assert.equal(sc.rows[0].ytdTarget, 50);
  assert.equal(sc.funded.status, "On pace");
});

test("convert better shows the real rate and never passes 100%", () => {
  const own = BP.buildPlan(SAM).own;
  assert.equal(own.betterPct, 22.5); // 20% x 1.125, not a rounded 23
  assert.equal(own.betterLoans, 65); // 22.5% of 290 leads is 65.25
  const perfect = BP.buildPlan({ ...SAM, fLeads: 48, fFunded: 48 }).own;
  assert.equal(perfect.betterPct, 100);
  assert.equal(perfect.extraLoans, 0); // nothing left to gain, so the page hides the line
});

test("funded loans are judged against the whole-loan pace the scorecard shows", () => {
  const plan = BP.buildPlan(SAM); // 58 loans a year
  const week3 = BP.buildScorecard(plan, { funded: 1 }, [{ funded: 1 }, { funded: 1 }]);
  assert.deepEqual([week3.funded.ytd, week3.funded.pace, week3.funded.status], [3, 3, "On pace"]);
  const behind = BP.buildScorecard(plan, { funded: 0 }, [{ funded: 1 }, { funded: 1 }]);
  assert.deepEqual([behind.funded.ytd, behind.funded.pace, behind.funded.status], [2, 3, "Off pace"]);
  const noGoal = BP.buildScorecard(BP.buildPlan({}), { funded: 1 }, []);
  assert.deepEqual([noGoal.funded.pace, noGoal.funded.status], [0, ""]);
});

test("made-up earlier weeks still fund loans for a small goal", () => {
  const small = BP.buildPlan({ ...SAM, incomeGoal: "70,000" }); // 20 loans a year
  assert.equal(small.loans, 20);
  const funded = BP.demoHistory(small).map((w) => w.funded);
  assert.deepEqual(funded, [0, 0, 1, 0, 1]); // 2 in five weeks, which is the pace for 20 a year
  const sc = BP.buildScorecard(small, { funded: 0 }, BP.demoHistory(small));
  assert.deepEqual([sc.funded.ytd, sc.funded.pace, sc.funded.status], [2, 2, "On pace"]);
});

// ---------- launch version: one lead target, team calls, new loan officers, call blocks ----------
const OWN = { incomeGoal: 185500, avgLoan: 350000, bps: 100, fLeads: 600, fFunded: 54 };
const NO_FUNNEL = { ...SAM, fLeads: "", fFunded: "" };

test("one lead target: the person's own rate when they have one", () => {
  const p = BP.buildPlan(OWN);
  assert.equal(p.loans, 53);
  assert.equal(p.own.leadsNeeded, 589);
  assert.equal(p.leadsYear, 589);
  assert.equal(p.leadsBasis, "own");
  assert.equal(p.callsYear, 2945);
  assert.equal(p.callsWeek, 59);
  assert.equal(p.leadsWeek, 12);
  assert.equal(p.callsDay, 12);
});

test("one lead target: 25-5-1 when there is no usable funnel, same numbers as before", () => {
  const p = BP.buildPlan(NO_FUNNEL);
  assert.equal(p.leadsBasis, "2551");
  assert.deepEqual([p.leadsYear, p.callsYear, p.callsWeek, p.callsDay, p.leadsWeek], [290, 1450, 29, 6, 6]);
  assert.equal(BP.buildPlan({ ...SAM, fLeads: 10, fFunded: 48 }).leadsBasis, "2551"); // impossible funnel is ignored
});

test("team calls count toward the commitment and the gap", () => {
  assert.equal(BP.buildPlan(SAM).teamCalls, 0);
  const none = BP.buildPlan({ ...SAM, commit_v2v: 20 });
  assert.deepEqual([none.callsCommitted, none.v2vGap], [20, -9]);
  const team = BP.buildPlan({ ...SAM, commit_v2v: 20, teamCalls: "10" });
  assert.deepEqual([team.teamCalls, team.callsCommitted, team.v2vGap], [10, 30, 1]);
  assert.equal(team.rows[0].week, 20); // the team's calls do not change the person's own row
});

test("a new loan officer has no 2026 numbers and no own rate", () => {
  const p = BP.buildPlan({ ...SAM, tenure: "new" });
  assert.equal(p.isNew, true);
  assert.deepEqual([p.units26, p.vol26, p.income26, p.growthPct, p.own, p.growthLabel], [0, 0, 0, null, null, ""]);
  assert.equal(p.leadsBasis, "2551");
  assert.equal(p.loans, 58);
  assert.equal(BP.buildPlan(SAM).isNew, false);
  assert.equal(BP.buildPlan({ ...SAM, tenure: "full" }).units26, 48);
});

test("first 90 days are 13 weeks of the commitments", () => {
  const f = BP.buildPlan({ ...SAM, teamCalls: 5 }).first90;
  assert.equal(f.weeks, 13);
  assert.equal(f.calls, 715); // (50 + 5) x 13
  assert.equal(f.leads, 143); // 715 calls at 5 per lead
  assert.deepEqual(f.rows.map((r) => [r.key, r.week]), [["v2v", 650], ["f2f", 65], ["bb", 26], ["social", 39], ["events", 13]]);
  assert.equal(BP.buildPlan({}).first90.calls, 0);
});

// One row per weekday. A row: { day, on, start, end, theme, other }.
const row = (day, over) => ({ day, on: true, start: "10:00", end: "12:00", theme: "A Realtors", other: "", ...over });
const WEEK = ["mo", "tu", "we", "th", "fr"].map((d) => row(d));
const emptyWeek = () => WEEK.map((r) => ({ ...r, theme: "" }));

test("a call block reads as one line per day on a 12 hour clock", () => {
  assert.equal(BP.blockText(row("mo")), "Monday: 10:00 AM to 12:00 PM. A Realtors");
  assert.equal(BP.blockText(row("tu", { start: "08:30", end: "10:30", theme: "B Realtors" })), "Tuesday: 8:30 to 10:30 AM. B Realtors");
  assert.equal(BP.blockText(row("we", { start: "13:00", end: "15:15", theme: "Past clients" })), "Wednesday: 1:00 to 3:15 PM. Past clients");
  assert.equal(BP.blockText(row("th", { start: "00:30", end: "12:00", theme: "other", other: "Night owls." })), "Thursday: 12:30 AM to 12:00 PM. Night owls");
  assert.equal(BP.blockText(row("fr", { on: false })), ""); // a day that is off says nothing
  assert.equal(BP.blockText(row("fr", { end: "10:00" })), ""); // end must be after start
  assert.equal(BP.blockText(row("fr", { theme: "" })), "");
  assert.equal(BP.blockText(row("fr", { theme: "other", other: " " })), "");
  assert.equal(BP.blockText(row("fr", { start: "" })), "");
});

test("blocksText lists the days that are on and complete, in week order", () => {
  assert.equal(BP.blocksText(WEEK).length, 5);
  const some = WEEK.map((r) => (r.day === "tu" ? { ...r, on: false } : r.day === "we" ? { ...r, theme: "" } : r));
  assert.deepEqual(BP.blocksText(some), ["Monday: 10:00 AM to 12:00 PM. A Realtors", "Thursday: 10:00 AM to 12:00 PM. A Realtors", "Friday: 10:00 AM to 12:00 PM. A Realtors"]);
  assert.deepEqual(BP.blocksText(undefined), []); // junk becomes five default rows with no theme, so nothing is complete
});

test("normBlocks always gives five rows, Monday to Friday, on by default at 10:00 to 12:00", () => {
  const d = BP.normBlocks(undefined);
  assert.deepEqual(d.map((r) => r.day), ["mo", "tu", "we", "th", "fr"]);
  d.forEach((r) => assert.deepEqual([r.on, r.start, r.end, r.theme, r.other], [true, "10:00", "12:00", "", ""]));
  [null, "x", 7, {}, [], [null, 5, "x"]].forEach((junk) => assert.equal(BP.normBlocks(junk).length, 5));
  assert.deepEqual(BP.normBlocks(BP.normBlocks(WEEK)), WEEK); // idempotent
  assert.equal(BP.normBlocks(WEEK.map((r) => ({ ...r, start: "" })))[0].start, ""); // a time the person cleared is not silently refilled
  assert.equal(BP.normBlocks([{ day: "sa", start: "08:00" }]).length, 5); // not a weekday: dropped
});

test("old saved blocks (two objects with days, start, end, who) convert to the five rows", () => {
  const old = [
    { days: ["tu", "th"], start: "08:30", end: "10:30", who: "realtors" },
    { days: ["we"], start: "08:30", end: "10:00", who: "past clients" }
  ];
  const w = BP.normBlocks(old);
  assert.deepEqual(w.map((r) => r.day), ["mo", "tu", "we", "th", "fr"]);
  assert.deepEqual(w[1], { day: "tu", on: true, start: "08:30", end: "10:30", theme: "other", other: "realtors" });
  assert.deepEqual(w[3], { day: "th", on: true, start: "08:30", end: "10:30", theme: "other", other: "realtors" });
  assert.deepEqual(w[2], { day: "we", on: true, start: "08:30", end: "10:00", theme: "other", other: "past clients" });
  [w[0], w[4]].forEach((r) => assert.deepEqual([r.on, r.start, r.end, r.theme, r.other], [true, "10:00", "12:00", "", ""])); // days no block covered
  // anything that cannot be mapped is dropped
  const odd = BP.normBlocks([
    { days: ["sa", "xx", 5, null, "mo"], start: "25:00", end: "nope", who: "  " },
    { days: "tu", start: "08:00", end: "09:00", who: "x" },
    { days: ["mo"], start: "08:00", end: "09:00", who: "second block loses to the first" },
    null, 7, "junk"
  ]);
  assert.deepEqual(odd.map((r) => r.day), ["mo", "tu", "we", "th", "fr"]);
  assert.deepEqual([odd[0].start, odd[0].end, odd[0].theme, odd[0].other], ["10:00", "12:00", "", ""]); // bad times fall back, blank who is no theme
  assert.deepEqual([odd[1].theme, odd[1].start], ["", "10:00"]); // a days value that is not a list is dropped
  assert.equal(BP.normBlocks([{ days: ["fr"], start: "10:00", end: "09:00", who: "r" }])[4].end, "12:00"); // an end before the start is not carried over
  assert.equal(BP.normBlocks([row("mo"), { days: ["mo"], start: "07:00", end: "08:00", who: "z" }])[0].start, "10:00"); // an old block never overwrites a day already in the new shape
  assert.equal(BP.blocksText(old).length, 3); // Tue, Wed, Thu are complete; Monday and Friday have no theme yet
});

test("theme choices follow the source", () => {
  const S = BPC.SOURCES;
  assert.deepEqual(BP.themeChoices(S.realtors), ["A Realtors", "B Realtors", "New Realtors", "Past clients", "New leads", "Follow-ups"]);
  assert.equal(BP.themeChoices(S.builders)[0], "A Builders");
  assert.equal(BP.themeChoices(S.partners)[2], "New Partners");
  assert.deepEqual(BP.themeChoices(S.past), ["Past clients", "New leads", "People I know", "Follow-ups"]);
  assert.deepEqual(BP.themeChoices(S.online), ["New leads", "Old leads", "Follow-ups", "Past clients"]);
  assert.ok(BP.themeChoices(undefined).length > 0);
  BPC.SOURCE_KEYS.forEach((k) => assert.equal(new Set(BP.themeChoices(S[k])).size, BP.themeChoices(S[k]).length, "no repeats for " + k));
});

test("blockProblems names the day and skips days that are off", () => {
  const ch = BP.themeChoices(BPC.SOURCES.realtors);
  assert.deepEqual(BP.blockProblems(WEEK, ch), []);
  const p = BP.blockProblems(emptyWeek(), ch);
  assert.deepEqual(p.map((x) => x.label + ": " + x.why), ["Monday: pick a theme", "Tuesday: pick a theme", "Wednesday: pick a theme", "Thursday: pick a theme", "Friday: pick a theme"]);
  assert.deepEqual([p[1].i, p[1].field], [1, "theme"]);
  // a day that is off needs nothing, even with no times and no theme
  const off = emptyWeek().map((r) => (r.day === "tu" ? { ...r, on: false, start: "", end: "", theme: "" } : { ...r, theme: "Follow-ups" }));
  assert.deepEqual(BP.blockProblems(off, ch), []);
  // at least one day on
  assert.deepEqual(BP.blockProblems(WEEK.map((r) => ({ ...r, on: false })), ch).map((x) => x.label + ": " + x.why), ["Call blocks: turn on at least one day"]);
  // times
  const bad = (day, over) => BP.blockProblems(WEEK.map((r) => (r.day === day ? { ...r, ...over } : r)), ch);
  assert.deepEqual(bad("mo", { start: "" }).map((x) => [x.label, x.why, x.field]), [["Monday", "set a start time and an end time", "start"]]);
  assert.deepEqual(bad("we", { end: "" }).map((x) => [x.label, x.field]), [["Wednesday", "end"]]);
  assert.deepEqual(bad("th", { start: "12:00", end: "12:00" }).map((x) => x.why), ["the end time must come after the start time"]);
  // Something else needs words
  assert.deepEqual(bad("fr", { theme: "other", other: "x" }).map((x) => x.label + ": " + x.why), ["Friday: write who or what these calls are for"]);
  assert.deepEqual(bad("fr", { theme: "other", other: "Open house follow-up" }), []);
  // a theme left over from another source counts as not picked
  assert.equal(BP.blockProblems(WEEK, BP.themeChoices(BPC.SOURCES.builders)).length, 5);
  // an old browser's blocks go through the same door
  assert.ok(BP.blockProblems([{ days: ["mo"], start: "08:00", end: "09:00", who: "realtors" }], ch).length > 0);
});

test("blocksIcs writes one weekly repeating event per day that is on", () => {
  const some = WEEK.map((r) => (r.day === "tu" ? { ...r, on: false } : r.day === "fr" ? { ...r, theme: "other", other: "Open house follow-up" } : r));
  const ics = BP.blocksIcs(some, "2027-01-04");
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "every line ends with CRLF");
  assert.equal(ics.split("BEGIN:VEVENT").length - 1, 4);
  assert.ok(ics.includes("PRODID:"));
  assert.ok(ics.includes("DTSTART:20270104T100000\r\n")); // Monday
  assert.ok(ics.includes("DTEND:20270104T120000\r\n"));
  assert.ok(ics.includes("RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20271231T235959\r\n"));
  assert.ok(ics.includes("DTSTART:20270106T100000\r\n")); // Wednesday
  assert.ok(ics.includes("RRULE:FREQ=WEEKLY;BYDAY=FR;UNTIL=20271231T235959\r\n"));
  assert.ok(!ics.includes("BYDAY=TU"), "a day that is off has no event");
  assert.ok(ics.includes("SUMMARY:Call block: A Realtors\r\n"));
  assert.ok(ics.includes("SUMMARY:Call block: Open house follow-up\r\n"));
  assert.ok(!/DTSTART[^\r]*Z/.test(ics), "floating local time, no time zone");
  assert.equal(new Set(ics.match(/UID:[^\r]+/g)).size, 4);
  assert.equal(ics.match(/DTSTAMP:\d{8}T\d{6}Z/g).length, 4);
  assert.equal(BP.blocksIcs(emptyWeek()).split("BEGIN:VEVENT").length - 1, 0); // no theme, no event
});

test("blocksIcs starts each day on the first such weekday on or after the start date", () => {
  assert.ok(BP.blocksIcs([row("tu")]).includes("DTSTART:20270105T100000")); // default start is 2027-01-04, a Monday
  assert.ok(BP.blocksIcs([row("mo")], "2027-01-04").includes("DTSTART:20270104T100000")); // same day counts
  assert.ok(BP.blocksIcs([row("mo")], "2027-01-05").includes("DTSTART:20270111T100000"));
  assert.ok(BP.blocksIcs([row("tu")], "2027-01-08").includes("DTSTART:20270112T100000")); // Tuesday after a Friday start
  assert.ok(BP.blocksIcs([row("fr")], "2027-01-08").includes("DTSTART:20270108T100000"));
  assert.ok(BP.blocksIcs(BPC.SAM.blocks).includes("BYDAY=TH;"));
  assert.equal(BP.blocksIcs([]).split("BEGIN:VEVENT").length - 1, 0);
});

test("blocksIcs escapes commas, semicolons, backslashes and newlines in the summary", () => {
  const ics = BP.blocksIcs([row("mo", { theme: "other", other: "Smith, Jones; a\\b\nnext" })]);
  assert.ok(ics.includes("SUMMARY:Call block: Smith\\, Jones\\; a\\\\b\\nnext\r\n"));
  assert.ok(!/SUMMARY:[^\r]*\n[^\r]/.test(ics));
  const long = BP.blocksIcs([row("mo", { theme: "other", other: "x".repeat(200) })]);
  assert.ok(long.split("\r\n").every((l) => l.length <= 75), "long lines are folded");
});

test("the Sam Carter example is complete and matches the launch questions", () => {
  const S = BPC.SAM;
  assert.equal(BPC.SOURCES[S.source].ab, true);
  assert.equal(S.tenure, "full");
  assert.ok(!("names" in S), "the first 10 names question is gone");
  assert.ok(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.workEmail));
  assert.equal(S.blocks.length, 5);
  assert.equal(BP.blocksText(S.blocks).length, 5);
  assert.deepEqual(BP.blockProblems(S.blocks, BP.themeChoices(BPC.SOURCES[S.source])), []);
  assert.ok(S.trigger && S.bfix_empty && S.bfix_files);
  assert.ok(!("email" in S), "the email question is gone");
  assert.ok(!("addRealtors" in S) && !("callBlocks" in S));
  assert.equal(BP.buildPlan(S).loans, 58);
  assert.equal(BP.buildPlan(S).v2vGap, 21);
  BPC.BLOCKERS.forEach((b) => assert.ok(b.fix.length > 0));
  const everyText = JSON.stringify(BPC);
  assert.ok(!/[\u2013\u2014]/.test(everyText), "no em or en dash");
  Object.values(BPC.SOURCES).forEach((src) => assert.ok(src.partners && src.leads && src.choice && src.who && !("names" in src)));
  const nonRealtor = JSON.stringify([BPC.BLOCKERS]);
  assert.ok(!/realtor/i.test(nonRealtor), "blocker wording does not assume realtors");
});

// ---------- correction round ----------
test("calls per week round up, never down", () => {
  const p = BP.buildPlan({ ...SAM, fLeads: 241, fFunded: 48 }); // 20% rate, 58 loans -> 292 leads -> 1460 calls -> 29.2 a week
  assert.equal(p.callsYear / BP.WEEKS, 29.2);
  assert.equal(p.callsWeek, 30);
  assert.equal(BP.buildPlan({ ...SAM, incomeGoal: 206500, fLeads: "", fFunded: "" }).callsWeek, 30); // 59 loans -> 29.5 a week
});

test("the default start date is Monday 2027-01-04", () => {
  assert.equal(new Date(Date.UTC(2027, 0, 4)).getUTCDay(), 1);
  assert.ok(BP.blocksIcs([row("mo")]).includes("DTSTART:20270104T100000"));
});

test("a long calendar line folds with a leading space and unfolds back to the original", () => {
  const who = "Dana Whitfield, Marcus Lee and Priya Raman from the north side builders ".repeat(5).trim();
  const ics = BP.blocksIcs([row("tu", { theme: "other", other: who })]);
  const lines = ics.split("\r\n");
  const at = lines.findIndex((l) => l.startsWith("SUMMARY:"));
  assert.ok(lines[at + 1].startsWith(" "), "the continuation starts with one space");
  assert.ok(!lines[at + 1].startsWith("  "), "and only one");
  const unfolded = ics.replace(/\r\n /g, "");
  assert.ok(unfolded.includes("SUMMARY:Call block: " + who.replace(/,/g, "\\,") + "\r\n"), "unfolding gives back the whole line");
});

test("a line is folded at 75 UTF-8 bytes, never inside an accented letter or an emoji", () => {
  const who = "\u00E9".repeat(90) + "\u{1F600}".repeat(30) + "caf\u00E9";
  const ics = BP.blocksIcs([row("tu", { theme: "other", other: who })]);
  const lines = ics.split("\r\n");
  lines.forEach((l) => {
    assert.ok(Buffer.byteLength(l, "utf8") <= 75, "line is " + Buffer.byteLength(l, "utf8") + " bytes");
    assert.equal(Buffer.from(l, "utf8").toString("utf8"), l, "no broken character");
  });
  assert.ok(lines.some((l) => l.startsWith(" ")));
  assert.ok(ics.replace(/\r\n /g, "").includes("SUMMARY:Call block: " + who + "\r\n"));
});

test("blockValid wants a day that is on, with sane times and a theme", () => {
  assert.equal(BP.blockValid(row("mo")), true);
  assert.equal(BP.blockValid(row("mo", { on: false })), false);
  assert.equal(BP.blockValid(row("mo", { theme: "" })), false);
  assert.equal(BP.blockValid(row("mo", { start: "9:00" })), false);
  assert.equal(BP.blockValid(null), false);
});

// ---------- look back page: every number accepts 0, and guesses never break the math ----------
function sane(x, path) {
  if (typeof x === "number") assert.ok(Number.isFinite(x) && x >= 0, path + " is " + x);
  else if (Array.isArray(x)) x.forEach((v, i) => sane(v, path + "[" + i + "]"));
  else if (x && typeof x === "object") Object.keys(x).forEach((k) => (k === "v2vGap" ? assert.ok(Number.isFinite(x[k]), path + ".v2vGap") : sane(x[k], path + "." + k))); // v2vGap is a signed gap: short is negative
}

test("zeros in the look back answers give a sane plan that falls back to 25-5-1", () => {
  const zeros = { ...SAM, units2026: "0", volume2026: "0", units2025: "0", volume2025: "0", fLeads: "0", fApps: "0", fPre: "0", fFunded: "0", pastClients: "0", hours: "0", aRealtors: "0", bRealtors: "0" };
  const p = BP.buildPlan(zeros);
  sane(p, "plan");
  assert.equal(p.leadsBasis, "2551");
  assert.equal(p.own, null);
  assert.equal(p.growthPct, null); // no 2026 income to grow from
  assert.equal(p.loans, 58); // the goal alone sets the loans
  assert.deepEqual([p.callsWeek, p.leadsWeek], [29, 6]);
  const honestZero = BP.buildPlan({ ...SAM, honest_v2v: "0", honest_f2f: "0", honest_bb: "0", honest_social: "0", honest_events: "0" });
  sane(honestZero, "plan");
  // a typed 0 for funded loans is the person's own answer: it is not replaced by the 2026 units
  assert.equal(BP.buildPlan({ ...SAM, fLeads: "240", fFunded: "0" }).leadsBasis, "2551");
  // a blank funded box still falls back to the 2026 units
  assert.equal(BP.buildPlan({ ...SAM, fLeads: "240", fFunded: "" }).own.ratePct, 20);
  // zero leads with funded loans typed is not a rate
  assert.equal(BP.buildPlan({ ...SAM, fLeads: "0", fFunded: "12" }).leadsBasis, "2551");
  // a new loan officer with every number zero
  sane(BP.buildPlan({ ...zeros, tenure: "new" }), "plan");
});

test("a later funnel stage larger than an earlier one never gives NaN, Infinity or a negative", () => {
  const cases = [
    { fLeads: "100", fApps: "300", fPre: "50", fFunded: "40" }, // applications above leads
    { fLeads: "100", fApps: "50", fPre: "80", fFunded: "40" }, // pre-approvals above applications
    { fLeads: "100", fApps: "50", fPre: "30", fFunded: "60" }, // funded above pre-approvals
    { fLeads: "10", fApps: "5", fPre: "4", fFunded: "48" }, // funded above leads
    { fLeads: "1", fApps: "1", fPre: "1", fFunded: "1" }, // a one in one funnel is a 100% rate
    { fLeads: "100000", fApps: "9", fPre: "9", fFunded: "1" }, // a tiny rate
    { fLeads: "-5", fApps: "-1", fPre: "-1", fFunded: "-1" }
  ];
  cases.forEach((c, i) => {
    const p = BP.buildPlan({ ...SAM, ...c });
    sane(p, "case " + i);
    sane(BP.buildScorecard(p, WEEK6, BP.demoHistory(p)), "scorecard " + i);
    assert.ok(p.leadsBasis === "own" || p.leadsBasis === "2551");
  });
  assert.equal(BP.buildPlan({ ...SAM, ...cases[3] }).leadsBasis, "2551"); // funded above leads cannot give a rate
  assert.equal(BP.buildPlan({ ...SAM, ...cases[6] }).leadsBasis, "2551");
  assert.equal(BP.buildPlan({ ...SAM, ...cases[4] }).own.betterLoans, BP.buildPlan({ ...SAM, ...cases[4] }).loans); // 100% cannot get better
});

test("the scorecard counts weeks in a row on pace for great calls", () => {
  const plan = BP.buildPlan(SAM); // 50 great calls a week, 45 is 90%
  const sc = BP.buildScorecard(plan, WEEK6, BP.demoHistory(plan)); // weeks 1 to 6: 44, 40, 46, 42, 53, 46
  assert.equal(sc.streak, 2);
  assert.equal(BP.buildScorecard(plan, { v2v: 50 }, []).streak, 1);
  assert.equal(BP.buildScorecard(plan, { v2v: 10 }, []).streak, 0);
  assert.equal(BP.buildScorecard(BP.buildPlan({}), { v2v: 10 }, []).streak, 0); // no commitment, no streak
  assert.equal(BP.buildScorecard(plan, { v2v: 50 }, [{ v2v: 50 }, { v2v: 50 }, { v2v: 20 }, { v2v: 50 }]).streak, 2);
});


// ---------- review round 3: typed answers, saved answers, calendar, plan text ----------
const BPK = require("../review/business-plan-638bdc6acda4/plan-look.js");
const fld = (k, type, o) => ({ k, type, req: true, ...(o || {}) });
const prob = (f, v, a) => BP.fieldProblem(f, v, a || {});

test("P4: required text needs two letters, not three", () => {
  assert.equal(prob(fld("managerName", "text"), "Al"), "");
  assert.equal(prob(fld("answer", "area"), "No"), "");
  assert.equal(prob(fld("managerName", "text"), "A"), "write a few words");
  assert.equal(prob(fld("name", "text"), " J "), "write a few words");
});

test("P6: the income goal tops out at 10,000,000 and commission runs 1 to 500 bps", () => {
  const goal = fld("incomeGoal", "money");
  assert.equal(prob(goal, "10,000,000"), "");
  assert.match(prob(goal, "10,000,001"), /more than the \$10,000,000/);
  assert.equal(prob(fld("bps", "num"), "1"), "");
  assert.equal(prob(fld("bps", "num"), "500"), "");
  assert.match(prob(fld("bps", "num"), "0"), /use bps/);
  assert.match(prob(fld("bps", "num"), "501"), /use bps, from 1 to 500/);
});

test("P6: a number field refuses text such as 100abc", () => {
  const n = fld("pastClients", "num");
  ["100abc", "abc", "5 6", "1.2.3", "12e", "$5"].forEach((v) => assert.match(prob(n, v), /type a number/, v));
  ["0", "14", "2.5", "1,000"].forEach((v) => assert.equal(prob(n, v), "", v));
  assert.equal(prob(n, "-1"), "cannot be negative");
  assert.match(prob(fld("avgLoan", "money"), "100abc"), /type a number/);
});

test("P6: a small own rate keeps one decimal in every place it is printed", () => {
  const rate = (leads, funded) => BP.buildPlan({ ...SAM, fLeads: leads, fFunded: funded }).own.ratePct;
  assert.equal(rate("200", "1"), 0.5);
  assert.equal(rate("250", "1"), 0.4);
  assert.equal(rate("100000", "1"), 0.1); // never shows as 0%
  assert.equal(rate("100", "1"), 1);
  assert.equal(rate("240", "48"), 20);
  assert.equal(rate("1000", "15"), 2); // 1.5% rounds as before above 1%
});

test("P5: funded typed as 0 gets its own sentence; all zero or missing keeps the old one", () => {
  const note = (o) => BP.noRateNote({ ...SAM, ...o }, BP.buildPlan({ ...SAM, ...o }));
  assert.equal(note({ fLeads: "240", fFunded: "0" }), "Your 2026 funded number is 0, so this plan runs on 25-5-1.");
  assert.equal(note({ fLeads: "0", fFunded: "0" }), "No 2026 leads and funded numbers to work from, so this plan runs on 25-5-1.");
  assert.match(note({ fLeads: "", fFunded: "" , units2026: ""}), /^No 2026 leads and funded numbers/);
  assert.equal(note({ fLeads: "240", fFunded: "48" }), ""); // own rate is used, nothing to say
  assert.equal(BP.noRateNote({ tenure: "new" }, BP.buildPlan({ tenure: "new" })), "");
});

test("P7: saved answers are cleaned on load", () => {
  const opts = { sources: BPC.SOURCE_KEYS, blockers: BPC.BLOCKERS.map((b) => b.k) };
  const c = BP.cleanAnswers({ tenure: "maybe", source: "aliens", blockers: ["empty", "nope", "empty", 7, "files"], name: "Kay" }, opts);
  assert.equal(c.plain, true);
  assert.equal("tenure" in c.a, false);
  assert.equal("source" in c.a, false);
  assert.deepEqual(c.a.blockers, ["empty", "files"]);
  assert.equal(c.a.name, "Kay");
  const ok = BP.cleanAnswers({ tenure: "new", source: "past" }, opts).a;
  assert.deepEqual([ok.tenure, ok.source, ok.blockers], ["new", "past", []]);
  [null, "text", 5, [1, 2], undefined].forEach((bad) => {
    const r = BP.cleanAnswers(bad, opts);
    assert.equal(r.plain, false);
    assert.deepEqual(r.a, { blockers: [] });
  });
  assert.equal(BP.isPlain({}), true);
  assert.equal(BP.isPlain([]), false);
  assert.equal(BP.isPlain(null), false);
});

test("P8: the calendar event id depends on the weekday only", () => {
  const rows = (start) => BPC.SAM.blocks.map((b) => ({ ...b, start }));
  const uids = (start) => BP.blocksIcs(rows(start), "2027-01-04").match(/UID:[^\r]+/g);
  assert.deepEqual(uids("10:00"), uids("09:30"));
  assert.deepEqual(uids("10:00"), uids("10:00").map((u, i) => "UID:call-block-" + ["mo", "tu", "we", "th", "fr"][i] + "@business-plan-2027"));
  assert.deepEqual(BP.blocksIcs(rows("10:00"), "2027-02-01").match(/UID:[^\r]+/g), uids("10:00")); // a later start date keeps the ids too
});

test("P9: an hour of 24 or more is refused", () => {
  ["24:00", "25:30", "99:00", "24:59"].forEach((t) => {
    const day = { day: "mo", on: true, start: t, end: "23:59", theme: "Past clients", other: "" };
    assert.equal(BP.blockValid(day), false, t + " as a start");
    assert.equal(BP.blockValid({ ...day, start: "10:00", end: t }), false, t + " as an end");
    assert.deepEqual(BP.blockProblems([day], ["Past clients"]).filter((x) => x.label === "Monday").map((x) => x.field), ["start"], t + " is named");
    assert.equal(BP.blocksText([day]).length, 0);
    assert.equal(BP.blocksIcs([day]).includes("BEGIN:VEVENT"), false);
  });
  assert.equal(BP.blockValid({ day: "mo", on: true, start: "00:00", end: "23:59", theme: "Past clients", other: "" }), true);
});

test("P3: the plan and its text copy hold the look back answers", () => {
  const h = { esc: (x) => String(x).replace(/</g, "&lt;"), fmt: (n) => String(n), vol: (n) => "$" + n, filled: (v) => String(v == null ? "" : v).trim() !== "", one: (t) => String(t), funnel: () => "240 leads." };
  const a = { ...BPC.SAM, likedMost: "Helping <b>buyers</b>" };
  const plan = BP.buildPlan(a), src = BPC.SOURCES.realtors;
  const html = BPK.lookHtml(a, plan, h);
  ["Looking back at 2026", "<td>41</td><td>48</td>", "<dt>Past clients who came back or referred someone</dt><dd>14</dd>", "<dt>Hours a week on revenue generating activity</dt><dd>12</dd>",
    "<dt>Liked least</dt>", "<dt>What held me back in 2026</dt>", "<dt>What I will do differently</dt>"].forEach((x) => assert.ok(html.includes(x), x));
  assert.ok(html.includes("Helping &lt;b>buyers"), "typed words are escaped");
  assert.equal(BPK.answers([["Empty", ""], ["Blank", null]], h.esc), "", "no answers, no empty list");
  const wk = BP.blocksTable([{ day: "mo", on: true, start: "13:00", end: "15:00", theme: "Past clients", other: "" }, { day: "tu", on: false, start: "10:00", end: "12:00", theme: "Past clients", other: "" }]);
  assert.deepEqual(wk.slice(0, 2), [{ day: "Monday", time: "1:00 to 3:00 PM", theme: "Past clients" }, { day: "Tuesday", time: "", theme: "" }], "a day that is off stays in the week with no time");
  const text = BPK.lookText(a, plan, src, h).join("\n");
  ["Units funded: 2025 41, 2026 48", "Past clients who came back or referred someone: 14", "Hours a week on revenue generating activity: 12", "Liked most: Helping <b>buyers</b>", "Liked least:", "2026 funnel: 240 leads.", "Realtors: 4 A and 9 B today."]
    .forEach((x) => assert.ok(text.includes(x), x));
  assert.equal(BPK.lookHtml({ tenure: "new" }, BP.buildPlan({ tenure: "new" }), h), "");
  assert.deepEqual(BPK.lookText({ tenure: "new" }, BP.buildPlan({ tenure: "new" }), src, h), []);
  assert.equal(BPK.partnerLine({ aRealtors: "", bRealtors: "" }, src, plan), "");
  assert.equal(BPK.partnerLine({ aRealtors: "0" }, src, plan), "Realtors: 0 A and 0 B today.");
  const notes = BPK.notesText(a, h).join("\n");
  ["Perfect work week:", "Biggest opportunity:", "I will stop:"].forEach((x) => assert.ok(notes.includes(x), x));
  assert.deepEqual(BPK.notesText({}, h), []);
});

test("the table shows what the committed calls should bring, not what the goal needs", () => {
  const base = { tenure: "new", avgLoan: "250000", bps: "100", commit_v2v: "8" };
  const low = BP.buildPlan({ ...base, incomeGoal: "60000" }), high = BP.buildPlan({ ...base, incomeGoal: "75000" });
  assert.equal(low.loans, 24);
  assert.deepEqual(low.produces, { leadsWeek: 1.6, leadsMonth: 7, leadsYear: 80, loansWeek: 0.3, loansMonth: 1.3, loansYear: 16 });
  assert.deepEqual(high.produces, low.produces, "a bigger goal with the same calls brings the same loans");
  assert.equal(BP.buildPlan({ ...base, incomeGoal: "60000", teamCalls: "4" }).produces.loansYear, 24, "team calls count");
  // own rate: it reaches the goal exactly when the calls cover it
  [["200", "40"], ["217", "31"], ["90", "89"], ["", ""]].forEach(([fLeads, fFunded]) => {
    for (let c = 0; c <= 120; c++) {
      const p = BP.buildPlan({ tenure: "full", incomeGoal: "150000", avgLoan: "350000", bps: "100", units2026: "30", volume2026: "9000000", fLeads, fFunded, commit_v2v: String(c) });
      assert.equal(p.produces.loansYear >= p.loans, p.v2vGap >= 0, fLeads + "/" + fFunded + " at " + c + " calls");
    }
  });
});

test("the funnel note names impossible steps and stays quiet otherwise", () => {
  assert.match(BP.funnelNote({ fLeads: "40", fApps: "50", fPre: "30", fFunded: "10" }), /Applications \(50\) are higher than leads \(40\)/);
  assert.match(BP.funnelNote({ fLeads: "40", fApps: "20", fPre: "30", fFunded: "25" }), /Pre-approvals \(30\).*Funded loans \(25\)/);
  assert.equal(BP.funnelNote({ fLeads: "40", fApps: "20", fPre: "10", fFunded: "12" }), "", "a refinance may skip the pre-approval");
  assert.equal(BP.funnelNote({ fApps: "50" }), "");
  assert.equal(BP.funnelNote({ fLeads: "0", fApps: "0", fPre: "0", fFunded: "0" }), "");
});

test("non negotiables stop at three lines", () => {
  const f = { k: "dailyNN", type: "area", req: true, max: 3 };
  assert.equal(BP.fieldProblem(f, "one\ntwo\n\n  \nthree\n"), "", "blank lines do not count");
  assert.equal(BP.fieldProblem(f, "one\ntwo\nthree\nfour"), "keep it to 3, one per line");
});

test("a weekly calls number is shown per day", () => {
  assert.equal(BP.perDayNote({ commit_v2v: "10" }), "10 Voice to Voice a week is 2 a day.");
  assert.equal(BP.perDayNote({ commit_v2v: "3" }), "3 Voice to Voice a week is less than 1 a day.");
  assert.equal(BP.perDayNote({}), "");
});

test("calls a day that do not fit the weekly number get a note", () => {
  const n = (dailyNN, commit_v2v, blocks) => BP.dailyNote({ dailyNN, commit_v2v, blocks });
  assert.match(n("10 voice to voice calls", "10"), /10 calls a day.*50 a week.*is 10\./);
  assert.match(n("Plan\nMake 10 calls", "20", [{ day: "mo", on: false }, { day: "tu", on: false }]), /3 call days that is 30 a week/);
  ["Call every lead back in 1 hour", "60 minutes of calls", "50 dials, then calls", "Start at 10 am calls", ""].forEach((t) => assert.equal(n(t, "10"), "", t));
  assert.equal(n("10 Voice to Voice calls before I open email.", "50"), "");
  assert.equal(n("10 calls", ""), "", "nothing to compare yet");
});

test("the weekly tracker is a sound one page form with the person's own goals", () => {
  const BPP = require("../review/business-plan-638bdc6acda4/plan-paper.js");
  const plan = BP.buildPlan({ incomeGoal: "200000", avgLoan: "350000", bps: "100", commit_v2v: "50", commit_f2f: "5", teamCalls: "10" });
  const pdf = BPP.trackerPdf({ name: "Jos\u00e9 (Joe) O\u2019Neil \ud83d\ude00", plan, leadsLabel: "referred leads" });
  assert.deepEqual(BPP.trackerRows(plan, "referred leads").map((r) => r.goal), [50, 10, 5, 0, 0, 0, 6, "", "58 / year"]);
  assert.ok(pdf.includes("(Jos\u00e9 \\(Joe\\) O'Neil ??)"), "the name cannot break the file");
  assert.equal((pdf.match(/\/FT\/Tx/g) || []).length, 9 * 7 + 4);
  const at = +/startxref\n(\d+)/.exec(pdf)[1];
  assert.equal(pdf.slice(at, at + 4), "xref");
  pdf.slice(at).match(/\d{10} 00000 n/g).forEach((l, i) => assert.ok(pdf.startsWith(i + 1 + " 0 obj", +l.slice(0, 10)), "object " + (i + 1)));
  assert.equal(BPP.bytes(pdf).length, pdf.length);
});

console.log(tests + " tests passed");
