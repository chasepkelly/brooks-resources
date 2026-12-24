// Run: node tests/business-plan-logic.cjs
const assert = require("node:assert/strict");
const BP = require("../review/business-plan-638bdc6acda4/plan-logic.js");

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

console.log(tests + " tests passed");
