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

test("quiz scoring picks first and second style", () => {
  const s = BP.scoreStyle(["C", "D", "C", "C", "C", "C", "D", "S", "D", "C", "D", "T"]);
  assert.equal(s.primary, "C");
  assert.equal(s.secondary, "D");
  assert.deepEqual(s.pct, { D: 33, C: 50, S: 8, T: 8 });
  assert.equal(BP.scoreStyle(["S", "S"]).secondary, null);
  assert.equal(BP.scoreStyle([]).primary, null);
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

test("a mix of two styles is flagged when the top two are within one answer", () => {
  assert.equal(BP.scoreStyle(["C", "C", "C", "D", "D", "D", "S", "S", "T", "T", "T", "T"]).mixed, true); // 4, 3
  assert.equal(BP.scoreStyle(["C", "C", "D", "D", "S", "S", "T", "T", "C", "D", "S", "T"]).mixed, true); // 3, 3
  assert.equal(BP.scoreStyle(["C", "C", "C", "C", "D", "D", "S", "S", "T", "T", "T", "T"]).mixed, true); // 4, 4
  assert.equal(BP.scoreStyle(BPC.SAM.style).mixed, false); // the real sample answers: 6 Connector, 4 Driver, so a clear winner is not a mix
  assert.deepEqual(BP.scoreStyle(BPC.SAM.style).counts, { D: 4, C: 6, S: 1, T: 1 });
  assert.equal(BP.scoreStyle([]).mixed, false);
});

const TUTH = { days: ["tu", "th"], start: "08:30", end: "10:30", who: "realtors" };
const WED = { days: ["we"], start: "08:30", end: "10:00", who: "past clients" };

test("a call block reads as a sentence on a 12 hour clock", () => {
  assert.equal(BP.blockText(TUTH), "Tuesday and Thursday 8:30 to 10:30 AM for realtors");
  assert.equal(BP.blockText(WED), "Wednesday 8:30 to 10:00 AM for past clients");
  assert.equal(BP.blockText({ days: ["fr", "mo", "we"], start: "11:00", end: "13:15", who: "builders" }), "Monday, Wednesday and Friday 11:00 AM to 1:15 PM for builders");
  assert.equal(BP.blockText({ days: ["mo"], start: "13:00", end: "15:00", who: "past clients" }), "Monday 1:00 to 3:00 PM for past clients");
  assert.equal(BP.blockText({ days: ["mo"], start: "00:30", end: "12:00", who: "night owls" }), "Monday 12:30 AM to 12:00 PM for night owls");
  assert.equal(BP.blockText({ ...TUTH, end: "08:30" }), ""); // end must be after start
  assert.equal(BP.blockText({ ...TUTH, who: "r" }), "");
  assert.equal(BP.blockText({ ...TUTH, days: [] }), "");
  assert.equal(BP.blockText({ ...TUTH, start: "" }), "");
});

test("blocksText keeps only complete blocks", () => {
  assert.deepEqual(BP.blocksText([TUTH, { days: [], start: "", end: "", who: "" }]), ["Tuesday and Thursday 8:30 to 10:30 AM for realtors"]);
  assert.deepEqual(BP.blocksText(undefined), []);
});

test("blocksIcs writes one repeating event per complete block", () => {
  const ics = BP.blocksIcs([TUTH, WED, { days: [], start: "", end: "", who: "" }], "2027-01-04");
  assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
  assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
  assert.ok(!/[^\r]\n/.test(ics), "every line ends with CRLF");
  assert.equal(ics.split("BEGIN:VEVENT").length - 1, 2);
  assert.ok(ics.includes("PRODID:"));
  assert.ok(ics.includes("DTSTART:20270105T083000\r\n")); // first Tuesday on or after Monday 2027-01-04
  assert.ok(ics.includes("DTEND:20270105T103000\r\n"));
  assert.ok(ics.includes("RRULE:FREQ=WEEKLY;BYDAY=TU,TH;UNTIL=20271231T235959\r\n"));
  assert.ok(ics.includes("DTSTART:20270106T083000\r\n")); // Wednesday block
  assert.ok(ics.includes("RRULE:FREQ=WEEKLY;BYDAY=WE;UNTIL=20271231T235959\r\n"));
  assert.ok(ics.includes("SUMMARY:Call block: realtors\r\n"));
  assert.ok(!/DTSTART[^\r]*Z/.test(ics), "floating local time, no time zone");
  const uids = ics.match(/UID:[^\r]+/g);
  assert.equal(new Set(uids).size, 2);
  assert.equal(ics.match(/DTSTAMP:\d{8}T\d{6}Z/g).length, 2);
});

test("blocksIcs starts on the first chosen weekday on or after the start date", () => {
  assert.ok(BP.blocksIcs([TUTH]).includes("DTSTART:20270105T083000")); // default start is 2027-01-04
  assert.ok(BP.blocksIcs([{ ...TUTH, days: ["mo"] }], "2027-01-04").includes("DTSTART:20270104T083000")); // same day counts
  assert.ok(BP.blocksIcs([{ ...TUTH, days: ["mo"] }], "2027-01-05").includes("DTSTART:20270111T083000"));
  assert.ok(BP.blocksIcs([{ ...TUTH, days: ["fr", "tu"] }], "2027-01-08").includes("DTSTART:20270108T083000")); // Friday, nearest
  assert.ok(BP.blocksIcs([{ ...TUTH, days: ["mo", "fr"] }], "2027-01-06").includes("BYDAY=MO,FR"));
  assert.equal(BP.blocksIcs([]).split("BEGIN:VEVENT").length - 1, 0);
});

test("blocksIcs escapes commas, semicolons, backslashes and newlines in the summary", () => {
  const ics = BP.blocksIcs([{ ...TUTH, who: "Smith, Jones; a\\b\nnext" }]);
  assert.ok(ics.includes("SUMMARY:Call block: Smith\\, Jones\\; a\\\\b\\nnext\r\n"));
  assert.ok(!/SUMMARY:[^\r]*\n[^\r]/.test(ics));
  const long = BP.blocksIcs([{ ...TUTH, who: "x".repeat(200) }]);
  assert.ok(long.split("\r\n").every((l) => l.length <= 75), "long lines are folded");
});

test("nameList takes the first 10 non-empty lines", () => {
  assert.deepEqual(BP.nameList("  Dana \n\n Marcus\r\nPriya  \n"), ["Dana", "Marcus", "Priya"]);
  assert.equal(BP.nameList(Array.from({ length: 14 }, (_, i) => "n" + i).join("\n")).length, 10);
  assert.deepEqual(BP.nameList(undefined), []);
});

test("the Sam Carter example is complete and matches the launch questions", () => {
  const S = BPC.SAM;
  assert.equal(BPC.SOURCES[S.source].ab, true);
  assert.equal(S.tenure, "full");
  assert.equal(BP.nameList(S.names).length, 10);
  assert.equal(BP.blocksText(S.blocks).length, 2);
  assert.ok(S.trigger && S.bfix_empty && S.bfix_files);
  assert.ok(!("email" in S), "the email question is gone");
  assert.ok(!("addRealtors" in S) && !("callBlocks" in S));
  assert.equal(BP.buildPlan(S).loans, 58);
  assert.equal(BP.buildPlan(S).v2vGap, 21);
  Object.values(BPC.STYLES).forEach((st) => assert.ok(/^[A-Z].*\.$/.test(st.second), "second side is a full sentence"));
  BPC.BLOCKERS.forEach((b) => assert.ok(b.fix.length > 0));
  const everyText = JSON.stringify(BPC);
  assert.ok(!/[\u2013\u2014]/.test(everyText), "no em or en dash");
  Object.values(BPC.SOURCES).forEach((src) => assert.ok(src.partners && src.leads && src.names && src.choice && src.who));
  const nonRealtor = JSON.stringify([BPC.STYLE_Q, BPC.PRESSURE, BPC.MISSED, BPC.STYLES, BPC.BLOCKERS]);
  assert.ok(!/realtor/i.test(nonRealtor), "quiz and style wording does not assume realtors");
});

// ---------- correction round ----------
test("calls per week round up, never down", () => {
  const p = BP.buildPlan({ ...SAM, fLeads: 241, fFunded: 48 }); // 20% rate, 58 loans -> 292 leads -> 1460 calls -> 29.2 a week
  assert.equal(p.callsYear / BP.WEEKS, 29.2);
  assert.equal(p.callsWeek, 30);
  assert.equal(BP.buildPlan({ ...SAM, incomeGoal: 206500, fLeads: "", fFunded: "" }).callsWeek, 30); // 59 loans -> 29.5 a week
});

test("BYDAY is in week order whatever order the days were picked", () => {
  assert.ok(BP.blocksIcs([{ ...TUTH, days: ["fr", "mo"] }]).includes("BYDAY=MO,FR;"));
  assert.ok(BP.blocksIcs([{ ...TUTH, days: ["th", "tu", "we"] }]).includes("BYDAY=TU,WE,TH;"));
});

test("the default start date is Monday 2027-01-04", () => {
  assert.equal(new Date(Date.UTC(2027, 0, 4)).getUTCDay(), 1);
  assert.ok(BP.blocksIcs([{ ...TUTH, days: ["mo"] }]).includes("DTSTART:20270104T083000"));
});

test("a long calendar line folds with a leading space and unfolds back to the original", () => {
  const who = "Dana Whitfield, Marcus Lee and Priya Raman from the north side builders ".repeat(5).trim();
  const ics = BP.blocksIcs([{ ...TUTH, who }]);
  const lines = ics.split("\r\n");
  const at = lines.findIndex((l) => l.startsWith("SUMMARY:"));
  assert.ok(lines[at + 1].startsWith(" "), "the continuation starts with one space");
  assert.ok(!lines[at + 1].startsWith("  "), "and only one");
  const unfolded = ics.replace(/\r\n /g, "");
  assert.ok(unfolded.includes("SUMMARY:Call block: " + who.replace(/,/g, "\\,") + "\r\n"), "unfolding gives back the whole line");
});

test("a line is folded at 75 UTF-8 bytes, never inside an accented letter or an emoji", () => {
  const who = "\u00E9".repeat(90) + "\u{1F600}".repeat(30) + "caf\u00E9";
  const ics = BP.blocksIcs([{ ...TUTH, who }]);
  const lines = ics.split("\r\n");
  lines.forEach((l) => {
    assert.ok(Buffer.byteLength(l, "utf8") <= 75, "line is " + Buffer.byteLength(l, "utf8") + " bytes");
    assert.equal(Buffer.from(l, "utf8").toString("utf8"), l, "no broken character");
  });
  assert.ok(lines.some((l) => l.startsWith(" ")));
  assert.ok(ics.replace(/\r\n /g, "").includes("SUMMARY:Call block: " + who + "\r\n"));
});

test("blockValid rejects a day that is not Monday to Friday", () => {
  assert.equal(BP.blockValid({ ...TUTH, days: ["sa"] }), false);
  assert.equal(BP.blockValid({ ...TUTH, days: ["xx", "yy"] }), false);
  assert.equal(BP.blockValid({ ...TUTH, days: ["xx", "tu"] }), true); // one good day is enough
  assert.equal(BP.blockValid(TUTH), true);
});

test("a tie in the quiz goes to the earlier style: Driver, Connector, Steady, Detail", () => {
  assert.equal(BP.scoreStyle(["T", "S"]).primary, "S");
  assert.equal(BP.scoreStyle(["T", "S"]).secondary, "T");
  assert.equal(BP.scoreStyle(["T", "D"]).primary, "D");
  assert.equal(BP.scoreStyle(["S", "C", "T", "D"]).primary, "D");
  assert.equal(BP.scoreStyle(["S", "C", "T", "D"]).secondary, "C");
});

test("flat style: every count within one answer, and not when one style leads or nothing was answered", () => {
  const flat = BP.scoreStyle(["D", "C", "S", "T", "D", "C", "S", "T", "D", "C", "S", "T"]);
  assert.equal(flat.flat, true);
  assert.equal(flat.mixed, true);
  assert.equal(BP.scoreStyle(["D", "C", "S", "T", "D", "C", "S", "T", "D", "C", "S"]).flat, true); // 3, 3, 3, 2
  assert.equal(BP.scoreStyle(["D", "D", "D", "D", "C", "C", "C", "S", "S", "S", "T", "T"]).flat, false); // 4, 3, 3, 2
  assert.equal(BP.scoreStyle(BPC.SAM.style).flat, false);
  assert.equal(BP.scoreStyle([]).flat, false);
  assert.equal(BP.scoreStyle([]).primary, null);
});

console.log(tests + " tests passed");
