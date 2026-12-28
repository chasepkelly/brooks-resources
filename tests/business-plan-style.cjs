// Run: node tests/business-plan-style.cjs
const assert = require("node:assert/strict");
const BP = require("../review/business-plan-638bdc6acda4/plan-logic.js");
const BPS = require("../review/business-plan-638bdc6acda4/plan-style.js");
const BPSC = require("../review/business-plan-638bdc6acda4/plan-style-content.js");

let tests = 0;
function test(name, fn) {
  fn();
  tests++;
  console.log("PASS " + name);
}

const KEYS = ["D", "C", "S", "T"];
const BAD = /NaN|Infinity|undefined|\[object|null/;
const DASH = /[\u2013\u2014]/;

function strings(x, out = []) {
  if (typeof x === "string") out.push(x);
  else if (Array.isArray(x)) x.forEach((y) => strings(y, out));
  else if (x && typeof x === "object") Object.keys(x).forEach((k) => strings(x[k], out));
  return out;
}
function words(s) {
  return s.trim().split(/\s+/).length;
}
// 20 answers built from a per question map, default C
function ans(fill, over) {
  const a = new Array(20).fill(fill);
  Object.keys(over || {}).forEach((i) => (a[i] = over[i]));
  return a;
}
// Fill every question except the four "talk" ones (4 to 7) from counts, then set the talk four.
function mk(talk, rest) {
  const a = new Array(20).fill(null);
  talk.split("").forEach((k, i) => (a[4 + i] = k));
  const pool = [];
  KEYS.forEach((k) => { for (let i = 0; i < (rest[k] || 0); i++) pool.push(k); });
  for (let i = 0; i < 20; i++) if (a[i] === null) a[i] = pool.shift();
  return a;
}
const read = (a) => BPS.read(a);

// Sam Carter fixture with 20 quiz answers. Counts: C 9, D 8, T 2, S 1. Primary C, secondary D.
// Follow up leans Detail (T, T, C). Pressure leans Driver (D, D, D). Talk and week are ties. Prospecting and coaching are Connector.
const SAM_STYLE = "CDCC CDCD TTC DDD SCD CCD".replace(/ /g, "").split("");
const SAM = {
  name: "Sam Carter", source: "realtors", tenure: "full",
  units2026: "48", volume2026: "16.8 million",
  fLeads: "240", fApps: "120", fPre: "84", fFunded: "48",
  honest_v2v: "25", honest_f2f: "2", honest_bb: "1",
  whyShort: "I prospected only when the pipeline was empty.",
  incomeGoal: "200,000", avgLoan: "350,000", bps: "100",
  commit_v2v: "50", commit_f2f: "5", commit_bb: "2", commit_social: "3", commit_events: "1",
  trigger: "After my Monday huddle, I make my first 10 calls",
  style: SAM_STYLE, blockers: ["empty", "files"]
};
const run = (a) => BPS.insights(a, BP.buildPlan(a));
const keys = (items) => items.map((x) => x.k);
const with_ = (over) => Object.assign({}, SAM, over);

// ---------- the quiz ----------
test("20 questions, four answers each, each answer carries its own style and the four styles are distinct", () => {
  assert.equal(BPS.QUESTIONS.length, 20);
  BPS.QUESTIONS.forEach((q) => {
    assert.equal(q.answers.length, 4);
    assert.deepEqual(q.answers.map((x) => x.s).sort(), ["C", "D", "S", "T"], q.stem);
    q.answers.forEach((x) => assert.ok(typeof x.t === "string" && x.t.length > 0));
  });
});

test("each style is first exactly 5 times and sits in every position 5 times", () => {
  const first = { D: 0, C: 0, S: 0, T: 0 };
  BPS.QUESTIONS.forEach((q) => first[q.answers[0].s]++);
  assert.deepEqual(first, { D: 5, C: 5, S: 5, T: 5 });
  for (let pos = 0; pos < 4; pos++) {
    const at = { D: 0, C: 0, S: 0, T: 0 };
    BPS.QUESTIONS.forEach((q) => at[q.answers[pos].s]++);
    assert.deepEqual(at, { D: 5, C: 5, S: 5, T: 5 });
  }
});

test("six areas with at least three questions each, and every question is tagged with one", () => {
  assert.equal(BPS.AREAS.length, 6);
  const count = {};
  BPS.QUESTIONS.forEach((q) => (count[q.area] = (count[q.area] || 0) + 1));
  BPS.AREAS.forEach((ar) => assert.ok(count[ar.id] >= 3, ar.id));
  assert.equal(Object.keys(count).length, 6);
  assert.equal(Object.values(count).reduce((t, x) => t + x, 0), 20);
  BPS.QUESTIONS.forEach((q, i) => assert.equal(q.i, i));
});

test("length limits: stems at most 14 words, options at most 12", () => {
  BPS.QUESTIONS.forEach((q) => {
    assert.ok(words(q.stem) <= 14, q.stem);
    q.answers.forEach((x) => assert.ok(words(x.t) <= 12, x.t));
  });
});

test("no duplicate option text and no duplicate stems", () => {
  const opts = BPS.QUESTIONS.flatMap((q) => q.answers.map((x) => x.t.toLowerCase()));
  assert.equal(new Set(opts).size, opts.length);
  const stems = BPS.QUESTIONS.map((q) => q.stem.toLowerCase());
  assert.equal(new Set(stems).size, stems.length);
});

test("the under pressure and miss questions are kept, and each has all four answers", () => {
  assert.equal(BPS.QUESTIONS.filter((q) => q.feeds === "pressure").length, 1);
  assert.equal(BPS.QUESTIONS.filter((q) => q.feeds === "miss").length, 1);
  const p = BPS.QUESTIONS.find((q) => q.feeds === "pressure"), m = BPS.QUESTIONS.find((q) => q.feeds === "miss");
  assert.equal(p.area, "pressure");
  assert.equal(m.area, "pressure");
  KEYS.forEach((k) => {
    const pa = ans("C", { [p.i]: k, [m.i]: k });
    const r = read(pa);
    assert.ok(r.pressure.startsWith("When the pressure is on, you said: \u201CI "), k);
    assert.ok(r.pressure.includes(".\u201D "), k);
    assert.ok(!/said you /.test(r.pressure + r.missed), "no broken first person grammar");
    assert.ok(r.pressure.includes(BPSC.STYLES[k].pressure), k);
    assert.ok(r.missed.startsWith("When you miss your numbers for a week, you said: \u201CI ") && r.missed.endsWith(".\u201D"), k);
  });
  assert.equal(read([]).pressure, "");
  assert.equal(read([]).missed, "");
});

test("content is complete for all four styles, all 12 pairs and the flat read", () => {
  KEYS.forEach((k) => {
    const S = BPS.STYLES[k];
    assert.equal(S.great.length, 3);
    assert.equal(S.trips.length, 3);
    ["open", "ask", "follow"].forEach((f) => assert.ok(S.sell[f].length > 10));
    ["line", "thin", "move", "stick", "pressure"].forEach((f) => assert.ok(S[f].length > 10, k + f));
    ["praise", "push", "check"].forEach((f) => assert.ok(S.manager[f].length > 10));
    KEYS.forEach((k2) => {
      if (k2 !== k) {
        const line = BPS.PAIRS[k + k2];
        assert.ok(line && line.length > 20, k + k2);
        assert.equal(line.split(/[.!?]\s/).length, 1, "one sentence: " + k + k2);
      }
    });
  });
  assert.equal(Object.keys(BPS.PAIRS).length, 12);
  assert.ok(BPS.FLAT.question.endsWith("?"));
  assert.equal(BPS.INSIGHTS_NOTE, "This is a read from your own answers, to think with. It is not a test of ability.");
});

test("original wording: the word DISC and its look-alikes never appear, and there are no em-dashes or en-dashes", () => {
  const all = strings(BPSC).concat(strings(BPS.QUESTIONS));
  assert.ok(all.length > 200);
  all.forEach((s) => {
    assert.ok(!/disc/i.test(s), s);
    assert.ok(!DASH.test(s), s);
    assert.ok(!BAD.test(s.replace(/\bnull\b/g, "")), s);
  });
});

// ---------- scoring ----------
test("none: nothing answered", () => {
  [[], null, undefined, new Array(20).fill(""), new Array(20).fill("X"), new Array(20).fill(null)].forEach((x) => {
    const r = read(x);
    assert.equal(r.kind, "none");
    assert.equal(r.total, 0);
    assert.equal(r.primary, null);
    assert.equal(r.secondary, null);
    assert.deepEqual(r.leans, []);
    assert.deepEqual(r.pct, { D: 0, C: 0, S: 0, T: 0 });
    assert.equal(r.manager, null);
    assert.equal(r.head.title, "No quiz answers yet.");
  });
});

test("one: a clear lead names a primary, and a second style when it has any answers", () => {
  const r = read(mk("DDDD", { D: 8, C: 4, S: 2, T: 2 })); // D 12, C 4: lead of 8
  assert.equal(r.kind, "one");
  assert.equal(r.primary, "D");
  assert.equal(r.secondary, "C");
  assert.equal(r.counts.D, 12);
  assert.equal(r.pct.D, 60);
  assert.equal(r.total, 20);
  assert.equal(r.head.title, "Driver first, Connector second.");
  assert.equal(r.pair, BPS.PAIRS.DC);
  const solo = read(ans("S")); // 20 of one style, nothing else
  assert.equal(solo.kind, "one");
  assert.equal(solo.secondary, null);
  assert.equal(solo.pair, "");
});

test("blend boundary: top two within 2 is a blend, 3 apart is not", () => {
  // S 8, C 6, D 3, T 3: spread 5, top two 2 apart
  const blend = read(mk("SSCC", { S: 6, C: 4, D: 3, T: 3 }));
  assert.equal(blend.kind, "blend");
  assert.equal(blend.primary, "S");
  assert.equal(blend.secondary, "C");
  assert.equal(blend.head.title, "A mix of Steady and Connector.");
  // S 9, C 6, D 3, T 2: top two 3 apart
  const one = read(mk("SSCC", { S: 7, C: 4, D: 3, T: 2 }));
  assert.equal(one.counts.S - one.counts.C, 3);
  assert.equal(one.kind, "one");
});

test("flat boundary: all four within 2 is flat with no invented style, 3 apart is not", () => {
  const flat = read(ans("D", { 0: "C", 1: "C", 2: "C", 3: "C", 4: "C", 5: "S", 6: "S", 7: "S", 8: "S", 9: "S", 10: "T", 11: "T", 12: "T", 13: "T", 14: "T", 15: "T" })); // D 4, C 5, S 5, T 6
  assert.equal(Math.max(...Object.values(flat.counts)) - Math.min(...Object.values(flat.counts)), 2);
  assert.equal(flat.kind, "flat");
  assert.equal(flat.primary, null);
  assert.equal(flat.secondary, null);
  assert.equal(flat.head.title, "No strong lean.");
  assert.deepEqual(flat.leans, []);
  assert.equal(flat.pair, "");
  assert.equal(flat.flat.question, BPS.FLAT.question);
  assert.ok(flat.manager.praise.length > 5);
  const perfect = read(ans("D", { 0: "C", 1: "C", 2: "C", 3: "C", 4: "C", 5: "S", 6: "S", 7: "S", 8: "S", 9: "S", 10: "T", 11: "T", 12: "T", 13: "T", 14: "T", 15: "D" })); // 6 5 5 4
  assert.equal(perfect.kind, "flat");
  const notFlat = read(ans("D", { 0: "C", 1: "C", 2: "C", 3: "C", 4: "C", 5: "S", 6: "S", 7: "S", 8: "S", 9: "T", 10: "T", 11: "T", 12: "D" })); // D 9, C 5, S 4, T 3: spread 6
  assert.notEqual(notFlat.kind, "flat");
  const three = read(ans("D", { 0: "T", 1: "T", 2: "T", 3: "T", 4: "T", 5: "T" })); // D 14, T 6
  assert.notEqual(three.kind, "flat");
  const edge = read(mk("DDDD", { D: 1, C: 5, S: 5, T: 5 })); // D 5, C 5, S 5, T 5
  assert.equal(edge.kind, "flat");
  const spread3 = read(ans("S", { 0: "C", 1: "C", 2: "C", 3: "C", 4: "C", 5: "D", 6: "D", 7: "D", 8: "D", 9: "D", 10: "D", 11: "T", 12: "T", 13: "T", 14: "T", 15: "T", 16: "T", 17: "T" })); // S 2, C 5, D 6, T 7
  assert.equal(spread3.counts.T - spread3.counts.S, 5);
  assert.notEqual(spread3.kind, "flat");
});

test("flat is judged on what was answered, so a short quiz with one answer is flat", () => {
  const r = read(["D"]);
  assert.equal(r.total, 1);
  assert.equal(r.kind, "flat");
  assert.equal(r.primary, null);
});

test("tie-breaks: more answers in the conversation area wins, then the order Driver, Connector, Steady, Detail", () => {
  // D 8 and C 8: the talk area decides
  assert.equal(read(mk("CCCC", { D: 8, C: 4, S: 2, T: 2 })).primary, "C");
  assert.equal(read(mk("DDDD", { D: 4, C: 8, S: 2, T: 2 })).primary, "D");
  assert.equal(read(mk("DDCC", { D: 6, C: 6, S: 2, T: 2 })).primary, "D"); // talk tied too: fixed order
  assert.equal(read(mk("SSCC", { S: 6, C: 6, D: 2, T: 2 })).primary, "C"); // talk tied: C before S
  assert.equal(read(mk("TTSS", { S: 6, T: 6, D: 2, C: 2 })).primary, "S");
  const a = mk("CCCC", { D: 8, C: 4, S: 2, T: 2 });
  assert.deepEqual(read(a), read(a.slice())); // deterministic
});

test("percentages come from the answered count and invalid answers are ignored", () => {
  const r = read(["D", "D", "C", "x", "", null, 7, "S", "T", "T"]);
  assert.equal(r.total, 6);
  assert.deepEqual(r.counts, { D: 2, C: 1, S: 1, T: 2 });
  assert.equal(r.pct.D, 33);
  assert.equal(r.pct.C, 17);
  assert.equal(r.basis, "Based on 6 quick answers. It describes habits, not who you are.");
});

// ---------- per area leans ----------
const AREA = (id) => BPS.QUESTIONS.filter((q) => q.area === id).map((q) => q.i);
function withArea(id, base, picks) {
  const a = ans(base);
  AREA(id).forEach((i, j) => (a[i] = picks[j]));
  return a;
}

test("area lean: 2 of 3 on another style is reported, in plain words", () => {
  const a = withArea("follow", "C", ["T", "T", "C"]);
  const lean = read(a).leans.find((l) => l.area === "follow");
  assert.ok(lean);
  assert.equal(lean.style, "T");
  assert.equal(lean.count, 2);
  assert.equal(lean.of, 3);
  assert.equal(lean.text, "Overall you lean Connector, but when it comes to follow up you lean Detail.");
});

test("area lean boundaries: needs 3 answered, a single top style, at least 2 answers, and a style other than the primary", () => {
  const six = (picks, base = "C") => withArea("follow", base, picks);
  assert.equal(read(six(["T", "T", "T"])).leans.length, 1); // 3 of 3
  assert.equal(read(six(["T", "T", ""])).leans.length, 0); // only 2 answered in the area
  assert.equal(read(six(["T", "S", "D"])).leans.length, 0); // 3 answered but no style has 2
  assert.equal(read(six(["C", "C", "T"])).leans.length, 0); // top style is the primary
  assert.equal(read(six(["T", "T", "T"], "C")).leans[0].count, 3);
  // a 4 question area split 2 and 2 has no single top style
  const talk = withArea("talk", "C", ["T", "T", "D", "D"]);
  assert.equal(read(talk).leans.filter((l) => l.area === "talk").length, 0);
  const talk3 = withArea("talk", "C", ["T", "T", "D", "C"]);
  assert.equal(read(talk3).leans.filter((l) => l.area === "talk").length, 1);
  // 3 answered of 4 is enough
  const talk3a = withArea("talk", "C", ["T", "T", "D", ""]);
  assert.equal(read(talk3a).leans.filter((l) => l.area === "talk").length, 1);
  assert.equal(read(withArea("talk", "C", ["T", "T", "", ""])).leans.filter((l) => l.area === "talk").length, 0);
});

test("area leans stay silent when the overall read is flat or empty", () => {
  assert.deepEqual(read([]).leans, []);
  const flat = ans("D", { 0: "C", 1: "C", 2: "C", 3: "C", 4: "C", 5: "S", 6: "S", 7: "S", 8: "S", 9: "S", 10: "T", 11: "T", 12: "T", 13: "T", 14: "T", 15: "T" });
  assert.deepEqual(read(flat).leans, []);
});

test("Sam fixture reads Connector with Driver second, and leans Detail on follow up and Driver under pressure", () => {
  const r = read(SAM_STYLE);
  assert.equal(r.kind, "blend");
  assert.equal(r.primary, "C");
  assert.equal(r.secondary, "D");
  assert.deepEqual(r.counts, { D: 8, C: 9, S: 1, T: 2 });
  assert.deepEqual(r.leans.map((l) => l.area + ":" + l.style), ["follow:T", "pressure:D"]);
});

// ---------- what my answers say together ----------
test("Sam fixture gives at least 3 items, at most 5, each with a key, title and text", () => {
  const items = run(SAM);
  assert.ok(items.length >= 3 && items.length <= 5, String(items.length));
  assert.deepEqual(keys(items), ["gap", "funnel", "blocker", "stretch", "words"]);
  items.forEach((x) => {
    assert.ok(x.k && x.title && x.text);
    assert.ok((x.text.match(/\?/g) || []).length <= 1, "at most one question: " + x.k);
  });
  assert.ok(items[0].text.startsWith("In 2026 you made about 25 great calls a week. You just committed to 50. That is twice as many."));
});

test("rule a, say and do gap: fires at 1.5 times, silent below, wording by ratio, team counted", () => {
  const g = (honest, commit, team) => run(with_({ honest_v2v: honest, commit_v2v: commit, teamCalls: team })).find((x) => x.k === "gap");
  assert.equal(g("20", "29"), undefined);
  assert.ok(g("20", "30"));
  assert.ok(g("20", "30").text.includes("one and a half times as many"));
  assert.ok(g("10", "25").text.includes("two and a half times as many"));
  assert.ok(g("10", "30").text.includes("three times as many"));
  assert.ok(g("20", "40").text.includes("twice as many"));
  assert.equal(g("0", "50"), undefined);
  assert.equal(g("", "50"), undefined);
  assert.equal(g("25", ""), undefined);
  assert.equal(g("25", "25"), undefined);
  const team = g("20", "20", "10");
  assert.ok(team.text.includes("committed to 30, counting your team's calls"));
  assert.ok(team.text.includes("one and a half times as many"));
  assert.ok(g("1", "5").text.includes("about 1 great call a week"));
  // under 5 a week the "times as many" sentence is left out, from 5 it stays
  assert.ok(!/times as many|twice/.test(g("4", "20").text) && g("4", "20").text.includes("You just committed to 20."));
  assert.ok(!/times as many|twice/.test(g("4.9", "20").text));
  assert.ok(g("5", "20").text.includes("four times as many"));
  // fractional inputs: the word follows the rounded number, a number that rounds to 0 is silent
  assert.ok(g("1.04", "5").text.includes("about 1 great call a week"), g("1.04", "5").text);
  assert.ok(!/1 great calls/.test(g("1.04", "5").text));
  assert.ok(g("1.5", "5").text.includes("about 1.5 great calls a week"));
  assert.equal(g("0.04", "5"), undefined);
  assert.equal(g("0.049", "50"), undefined);
  assert.ok(g("0.05", "50").text.includes("about 0.1 great calls a week") && !/times as many/.test(g("0.05", "50").text));
});

test("rule a ends with a line for the primary style, or a plain line when there is no lean", () => {
  const stickFor = (k) => run(with_({ style: ans(k) })).find((x) => x.k === "gap").text;
  KEYS.forEach((k) => assert.ok(stickFor(k).endsWith(BPS.STYLES[k].stick), k));
  const flat = run(with_({ style: [] })).find((x) => x.k === "gap").text;
  assert.ok(flat.endsWith(BPSC.STICK_ANY));
});

test("rule b, funnel: names the biggest drop by the person's own numbers", () => {
  const f = (o) => run(with_(Object.assign({ fLeads: "100", fApps: "", fPre: "", fFunded: "" }, o))).find((x) => x.k === "funnel");
  const lead = f({ fApps: "30", fPre: "25", fFunded: "20" });
  assert.ok(lead.text.startsWith("By your own numbers, most of your leads never became an application."));
  assert.ok(lead.text.includes("Some of these numbers may be guesses, so treat this as a place to look, not a fact. What happens between a lead and an application that you would change?"));
  assert.ok(!/points at/.test(lead.text));
  assert.ok(f({ fApps: "90", fPre: "30", fFunded: "28" }).text.endsWith("What happens between an application and a pre-approval that you would change?"));
  assert.ok(f({ fApps: "90", fPre: "80", fFunded: "20" }).text.endsWith("What happens between a pre-approval and a closing that you would change?"));
  assert.ok(f({ fPre: "30" }).text.endsWith("What happens between a lead and a pre-approval that you would change?"));
  // the "most" cut off is pinned at 60%: 55% and 59% are about half, 60% is most
  assert.ok(f({ fApps: "45" }).text.includes("about half of your leads"));
  assert.ok(f({ fApps: "41" }).text.includes("about half of your leads"));
  assert.ok(f({ fApps: "40" }).text.includes("most of your leads"));
  assert.ok(f({ fApps: "50" }).text.includes("about half of your leads"));
  assert.ok(f({ fApps: "56" }).text.includes("about 4 in 10 of your leads"));
  assert.ok(f({ fApps: "55", fPre: "50", fFunded: "40" }).text.includes("about half of your leads never became an application"));
  assert.ok(f({ fApps: "70" }).text.includes("about 3 in 10 of your leads never became an application"));
  assert.equal(f({ fApps: "71" }), undefined); // 29% is not a pattern
  assert.ok(f({ fApps: "90", fPre: "80", fFunded: "20" }).text.includes("most of your pre-approvals never became a funded loan"));
  assert.ok(f({ fApps: "90", fPre: "30", fFunded: "28" }).text.includes("of your applications never became a pre-approval"));
  assert.ok(f({ fPre: "30" }).text.includes("never became a pre-approval")); // a blank stage is skipped
  assert.ok(f({ fFunded: "10" }).text.includes("never became a funded loan"));
});

test("rule b is silent without leads, with a stage bigger than the one before, or with one stage only", () => {
  const f = (o) => run(with_(Object.assign({ fLeads: "100", fApps: "", fPre: "", fFunded: "" }, o))).find((x) => x.k === "funnel");
  assert.equal(f({ fLeads: "0", fApps: "0" }), undefined);
  assert.equal(f({ fLeads: "", fApps: "20" }), undefined);
  assert.equal(f({ fApps: "120" }), undefined);
  assert.equal(f({ fApps: "30", fPre: "40" }), undefined);
  assert.equal(f({ fApps: "30", fPre: "20", fFunded: "21" }), undefined);
  assert.equal(f({}), undefined);
  assert.equal(f({ fApps: "abc" }), undefined);
  assert.ok(f({ fApps: "100", fPre: "100", fFunded: "40" })); // equal stages are allowed, the drop is at the end
});

test("rule c, activity mix: fires when business comes from people but in person time is 1 a week or less", () => {
  const c = (o) => run(with_(o)).find((x) => x.k === "mix");
  const none = c({ commit_f2f: "0", commit_bb: "0" });
  assert.ok(none.text.includes("most of your loans come from realtors"));
  assert.ok(none.text.includes("0 Face to Face and 0 Break Breads a week"));
  assert.ok(c({ commit_f2f: "1", commit_bb: "0" }).text.includes("1 Face to Face and 0 Break Breads"));
  assert.ok(c({ commit_f2f: "0", commit_bb: "1" }).text.includes("0 Face to Face and 1 Break Bread a week"));
  assert.equal(c({ commit_f2f: "1", commit_bb: "1" }), undefined);
  assert.equal(c({ commit_f2f: "2", commit_bb: "0" }), undefined);
  assert.ok(c({ source: "builders", commit_f2f: "0", commit_bb: "0" }).text.includes("builders"));
  assert.ok(c({ source: "partners", commit_f2f: "0", commit_bb: "0" }).text.includes("partners"));
  assert.equal(c({ source: "past", commit_f2f: "0", commit_bb: "0" }), undefined);
  assert.equal(c({ source: "online", commit_f2f: "0", commit_bb: "0" }), undefined);
  assert.equal(c({ source: "", commit_f2f: "0", commit_bb: "0" }), undefined);
  assert.equal(c({ commit_f2f: "", commit_bb: "" }), undefined); // never answered
});

test("rule d, blocker and style: fires for a recognizable pair, at most two, silent otherwise", () => {
  const d = (style, blockers) => run(with_({ style: ans(style), blockers })).find((x) => x.k === "blocker");
  const one = d("D", ["files"]);
  assert.ok(one.text.startsWith("You said \u201Cgetting pulled into files and fire drills\u201D gets in your way. Drivers are quick"));
  assert.ok(one.text.endsWith("What could you hand off so the call block stays whole?"));
  assert.ok(d("T", ["nolist"]).text.includes("rough list of ten names"));
  assert.ok(d("S", ["nobody"]).text.includes("standing weekly time"));
  assert.equal(d("D", ["bother"]), undefined); // not a pattern
  assert.equal(d("D", ["worn"]), undefined);
  assert.equal(d("C", ["worn", "words"]), undefined);
  assert.equal(d("D", []), undefined);
  assert.equal(d("D", undefined), undefined);
  assert.equal(d("D", ["nope", "constructor", "__proto__"]), undefined);
  const two = d("C", ["empty", "files", "inbox"]); // three match, two shown
  assert.equal((two.text.match(/gets in your way/g) || []).length, 2);
  assert.ok(!two.text.includes("email and texts"));
  assert.equal((two.text.match(/\?/g) || []).length, 1);
  assert.equal(run(with_({ style: [], blockers: ["files"] })).find((x) => x.k === "blocker"), undefined); // no lean, no pattern
});

test("rule e, stretch check: 20 realistic, 21 to 50 a stretch, over 50 a big stretch, none at or below 2026", () => {
  // 2026 volume 10 million at 100 bps is 100,000 of income
  const e = (goal) => run(with_({ volume2026: "10 million", units2026: "30", incomeGoal: goal, avgLoan: "300,000" })).find((x) => x.k === "stretch");
  assert.equal(e("100,000"), undefined);
  assert.equal(e("90,000"), undefined);
  assert.ok(e("120,000").text.includes("about 20% above 2026. That is a realistic step."));
  assert.ok(e("121,000").text.includes("about 21% above 2026. That is a stretch."));
  assert.ok(e("150,000").text.includes("about 50% above 2026. That is a stretch."));
  const big = e("151,000").text;
  assert.ok(big.includes("about 51% above 2026. That is a big stretch."));
  assert.ok(big.endsWith("for you to believe it?"));
  assert.ok(!e("150,000").text.includes("?"));
  assert.ok(e("150,000").text.includes("It takes 50 funded loans this year, which is 1 closing a week, and about"));
  assert.ok(/short of that/.test(run(with_({ volume2026: "10 million", incomeGoal: "300,000", avgLoan: "300,000", commit_v2v: "10", honest_v2v: "" })).find((x) => x.k === "stretch").text));
  assert.equal(run(with_({ tenure: "new", volume2026: "", units2026: "", incomeGoal: "150,000" })).find((x) => x.k === "stretch"), undefined);
  assert.equal(run(with_({ incomeGoal: "" })).find((x) => x.k === "stretch"), undefined);
});

test("rule f, their own words: quotes what they wrote next to the plan, never reads the text", () => {
  const f = (o) => run(with_(o)).find((x) => x.k === "words");
  const base = f({});
  assert.ok(base.text.startsWith("What held you back, in your words: \u201CI prospected only when the pipeline was empty.\u201D"));
  assert.ok(base.text.includes("\u201CAfter my Monday huddle, I make my first 10 calls\u201D and 50 great calls a week."));
  assert.ok(base.text.endsWith("?"));
  assert.equal((base.text.match(/\?/g) || []).length, 1);
  // the same words give the same item whatever they say
  assert.ok(f({ whyShort: "The weather" }).text.includes("\u201CThe weather\u201D"));
  assert.ok(f({ whyShort: "", differently: "Call every day." }).text.startsWith("What you said you would do differently: \u201CCall every day.\u201D"));
  assert.equal(f({ whyShort: "", differently: "" }), undefined);
  assert.equal(f({ whyShort: "   ", differently: undefined }), undefined);
  assert.ok(f({ trigger: "", commit_v2v: "10" }).text.includes("and") === false);
  assert.ok(f({ trigger: "", commit_v2v: "10" }).text.includes("10 great calls a week"));
  assert.equal(f({ trigger: "", commit_v2v: "", teamCalls: "" }), undefined);
  assert.ok(f({ trigger: "After lunch", commit_v2v: "" }).text.includes("\u201CAfter lunch\u201D"));
  const long = f({ whyShort: "word ".repeat(100) });
  assert.ok(long.text.length < 500);
  assert.ok(long.text.includes("...\u201D"));
  assert.ok(f({ whyShort: "line one\n\nline   two" }).text.includes("\u201Cline one line two\u201D"));
});

test("when more than 5 rules fire the stretch check goes first, then the mix", () => {
  const six = run(with_({ commit_f2f: "0", commit_bb: "0" }));
  assert.deepEqual(keys(six), ["gap", "funnel", "mix", "blocker", "words"]);
  assert.ok(six.length <= 5);
});

test("missing or zero data gives no items and no NaN, Infinity or undefined", () => {
  const empties = [undefined, null, {}, { style: [] }, { tenure: "new" }, { incomeGoal: "0", avgLoan: "0", bps: "0" }];
  empties.forEach((a) => {
    assert.deepEqual(BPS.insights(a, undefined), []);
    assert.deepEqual(BPS.insights(a, null), []);
    assert.deepEqual(BPS.insights(a, BP.buildPlan(a)), []);
  });
  // junk in every field
  const junk = {};
  Object.keys(SAM).forEach((k) => (junk[k] = "abc"));
  junk.style = ["x"]; junk.blockers = "files";
  const zero = {};
  Object.keys(SAM).forEach((k) => (zero[k] = "0"));
  zero.style = SAM_STYLE; zero.blockers = ["empty"]; zero.source = "realtors";
  [junk, zero, with_({ fLeads: "0", honest_v2v: "0", commit_v2v: "0", incomeGoal: "0" }), with_({ tenure: "new" })].forEach((a) => {
    const items = BPS.insights(a, BP.buildPlan(a));
    strings(items).concat(BPS.lines(a, BP.buildPlan(a))).forEach((s) => {
      assert.ok(!BAD.test(s), s);
      assert.ok(!DASH.test(s), s);
    });
  });
  assert.deepEqual(keys(BPS.insights(junk, BP.buildPlan(junk))), ["words"]); // free text is quoted back as typed, numbers that are not numbers are ignored
});

test("a new loan officer (no look back answers) still gets a quiet, correct list", () => {
  const a = with_({ tenure: "new", honest_v2v: "", fLeads: "", fApps: "", fPre: "", fFunded: "", whyShort: "", differently: "", units2026: "", volume2026: "", commit_f2f: "5", commit_bb: "2" });
  assert.deepEqual(keys(run(a)), ["blocker"]);
});

test("a new loan officer's leftover 2026 answers never show up in the read", () => {
  const a = with_({ tenure: "new" }); // Sam's honest week, funnel and words are still in the object
  assert.deepEqual(keys(run(a)), ["blocker"]);
  assert.deepEqual(keys(BPS.insights(a, { isNew: true, callsWeek: 20, loans: 50, perWeek: 1, growthPct: 30, v2vGap: 0 })), ["blocker", "stretch"]);
  assert.deepEqual(keys(BPS.insights(with_({ tenure: "full" }), { isNew: true })), ["blocker"]);
});

test("insights never mutate the answers or the plan", () => {
  const a = with_({});
  const copy = JSON.stringify(a);
  const plan = BP.buildPlan(a), planCopy = JSON.stringify(plan);
  BPS.insights(a, plan);
  BPS.lines(a, plan);
  assert.equal(JSON.stringify(a), copy);
  assert.equal(JSON.stringify(plan), planCopy);
});

test("copy fixes: Connector fire drill answer, Detail lender answer, Steady bullet do not assume realtors", () => {
  assert.ok(BPS.QUESTIONS[15].answers.some((x) => x.s === "C" && x.t === "get the people involved on the phone and sort it out"));
  assert.ok(BPS.QUESTIONS[6].answers.some((x) => x.s === "T" && x.t === "ask what matters most to them, then show how I compare"));
  assert.equal(BPS.STYLES.S.great[2], "Partners and clients trust you to do what you said.");
  assert.ok(!/realtor/i.test(JSON.stringify([BPSC.QUESTIONS, BPSC.STYLES, BPSC.PAIRS, BPSC.FLAT, BPSC.STICK_ANY])), "style wording does not assume realtors");
  KEYS.forEach((k) => assert.ok(!/said you /.test(read(ans(k)).pressure)));
});

test("insights fed the REAL buildPlan output for the example loan officer (BPC.SAM), not a hand built plan", () => {
  const BPC = require("../review/business-plan-638bdc6acda4/plan-content.js");
  const plan = BP.buildPlan(BPC.SAM);
  ["callsWeek", "loans", "perWeek", "growthPct", "v2vGap"].forEach((f) => assert.equal(typeof plan[f], "number", f + " is a field of the real plan"));
  assert.equal(BPC.SAM.style.length, 20);
  const items = BPS.insights(BPC.SAM, plan);
  assert.ok(items.length >= 3 && items.length <= 5);
  const stretch = items.find((x) => x.k === "stretch");
  assert.equal(stretch.text, "Your income goal is about " + plan.growthPct + "% above 2026. That is a realistic step. It takes " + plan.loans + " funded loans this year, which is " +
    plan.perWeek + " closings a week, and about " + plan.callsWeek + " great calls a week.");
  assert.ok(stretch.text.includes("which is 1.2 closings a week"), stretch.text);
  assert.equal(BPS.read(BPC.SAM.style).kind, "blend");
  strings(items).forEach((x) => assert.ok(!BAD.test(x) && !DASH.test(x), x));
  // a plan with a short week reads as short, from the real field
  const short = with_({ commit_v2v: "10", honest_v2v: "", volume2026: "10 million", incomeGoal: "300,000", avgLoan: "300,000" });
  assert.ok(BPS.insights(short, BP.buildPlan(short)).find((x) => x.k === "stretch").text.includes("short of that"));
  assert.equal(BPS.insights(BPC.SAM, undefined).find((x) => x.k === "stretch"), undefined, "no plan, no plan numbers");
});

test("a saved state from the 12 question quiz is cleared, a current one is kept and tidied", () => {
  const old12 = "CDCCCCDSDCDT".split("");
  assert.deepEqual(BPS.cleanStyle(old12, undefined), []);
  assert.deepEqual(BPS.cleanStyle(old12, 1), []);
  assert.deepEqual(BPS.cleanStyle(SAM_STYLE, 2), SAM_STYLE);
  assert.deepEqual(BPS.cleanStyle(SAM_STYLE, 3), []);
  assert.deepEqual(BPS.cleanStyle("not a list", 2), []);
  assert.deepEqual(BPS.cleanStyle(["C", "x", null, "D"], 2).slice(0, 4), ["C", "", "", "D"]);
  assert.equal(BPS.cleanStyle(["C"], 2).length, 20);
  assert.equal(BPS.VERSION, 2);
});

// ---------- the screen markup ----------
const BPSV = require("../review/business-plan-638bdc6acda4/plan-style-view.js");
test("quiz markup: 20 fieldsets under 6 area headings in stored order, a live count, answers checked", () => {
  const html = BPSV.quizHtml(["C", "D"]);
  assert.equal((html.match(/<fieldset class="q"/g) || []).length, 20);
  assert.equal((html.match(/<h2 class="area">/g) || []).length, 6);
  assert.equal((html.match(/type="radio"/g) || []).length, 80);
  assert.ok(html.includes(">2 of 20 answered<"));
  assert.equal((html.match(/ checked>/g) || []).length, 2);
  assert.ok(html.indexOf("How I prospect") < html.indexOf("How I like to be coached and recognized"));
  assert.ok(html.indexOf('id="sq0"') < html.indexOf('id="sq19"'));
  assert.ok(!/id="q\d/.test(html), "no question id can clash with a step address like #q5");
  assert.deepEqual(BPSV.left(["C", "D"]).slice(0, 3), [2, 3, 4]);
  assert.equal(BPSV.countText(SAM_STYLE), "20 of 20 answered");
  assert.equal(BPSV.countText([]), "0 of 20 answered");
});

test("personality markup: order of the blocks, and every piece of the visitor's own words is escaped", () => {
  const evil = '<img src=x onerror=alert(1)> "quoted" & more';
  const a = with_({ whyShort: evil, trigger: "<b>x</b>" });
  const html = BPSV.personHtml(a, BP.buildPlan(a));
  assert.ok(!/<img|<b>x/.test(html), "no element from the visitor's text");
  assert.ok(html.includes("What held you back, in your words: \u201C&lt;img src=x onerror=alert(1)&gt; &quot;quoted&quot; &amp; more\u201D"), "shown as text, escaped");
  assert.ok(html.includes("&lt;b&gt;x&lt;/b&gt;"), "the trigger sentence is escaped too");
  const order = ["A mix of Connector and Driver.", "Based on 20 quick answers", "Connector</span>", "The Driver side gives your warmth a point", "What you are great at", "What trips you up", "In a conversation", "How you open", "How you ask for the business", "How you follow up", "When your pipeline gets thin",
    "One move for this week", "Where you lean a different way", "Under pressure and when you miss", "What your answers say together", "This is a read from your own answers", "How to work with Sam", "How to praise", "How to push", "What to check each week"];
  let at = -1;
  order.forEach((t) => { const k = html.indexOf(t); assert.ok(k > at, "order: " + t); at = k; });
  assert.ok(html.includes("8 of 20 (40%)") && html.includes("9 of 20 (45%)"), "numbers are written next to each bar");
  assert.ok(html.includes("Your manager and Brooks see this same note.</p>") && !/development only/.test(html));
  assert.ok(!BAD.test(html.replace(/onerror/g, "")));
  const flat = BPSV.personHtml(with_({ style: ans("D", { 0: "C", 1: "C", 2: "C", 3: "C", 4: "C", 5: "S", 6: "S", 7: "S", 8: "S", 9: "S", 10: "T", 11: "T", 12: "T", 13: "T", 14: "T", 15: "T" }) }), BP.buildPlan(SAM));
  assert.ok(flat.includes("No strong lean.") && flat.includes("A question to think about:") && !flat.includes("What you are great at") && flat.includes("How to work with Sam"));
  const none = BPSV.personHtml(with_({ style: [] }), BP.buildPlan(SAM));
  assert.ok(none.includes("No quiz answers yet.") && !none.includes("How to work with"));
  assert.equal(BPSV.personHtml(undefined, undefined).includes("No quiz answers yet."), true);
});

// ---------- plain text copy ----------
test("lines: every section of the read for the plain text copy, ending with the note", () => {
  const out = BPS.lines(SAM, BP.buildPlan(SAM));
  const text = out.join("\n");
  ["HOW YOU SELL", "A mix of Connector and Driver.", "What you are great at:", "What trips you up:", "In a conversation:", "How you open: ", "How you ask for the business: ", "How you follow up: ", "When your pipeline gets thin: ", "One move for this week:",
    "Under pressure and when you miss:\nWhen the pressure is on, you said: \u201CI move fast and want answers now.\u201D", "When you miss your numbers for a week, you said: \u201CI push harder the next week.\u201D",
    "Overall you lean Connector, but when it comes to follow up you lean Detail.", "WHAT YOUR ANSWERS SAY TOGETHER", "HOW TO WORK WITH SAM\nYour manager and Brooks see this same note.\nPraise:", "Push:", "Check each week:"].forEach((t) => assert.ok(text.includes(t), t));
  assert.equal(out.filter((l) => l === BPS.INSIGHTS_NOTE).length, 1);
  assert.ok(out.indexOf(BPS.INSIGHTS_NOTE) < out.indexOf("HOW TO WORK WITH SAM"));
  assert.ok(BPS.lines(with_({ style: [] }), BP.buildPlan(SAM)).join("\n").includes("No quiz answers yet."));
  assert.ok(!BPS.lines(with_({ style: [] }), BP.buildPlan(SAM)).some((l) => l.startsWith("HOW TO WORK WITH")));
  const flat = BPS.lines(with_({ style: ans("D", { 0: "C", 1: "C", 2: "C", 3: "C", 4: "C", 5: "S", 6: "S", 7: "S", 8: "S", 9: "S", 10: "T", 11: "T", 12: "T", 13: "T", 14: "T", 15: "T" }) }), BP.buildPlan(SAM)).join("\n");
  assert.ok(flat.includes("No strong lean.") && flat.includes(BPS.FLAT.question) && !flat.includes("What you are great at"));
  assert.ok(flat.includes("Ask how they like to be recognized."));
});

test("every style, every pair and every read prints with no dash, NaN or undefined", () => {
  KEYS.forEach((k) => KEYS.forEach((k2) => {
    const a = with_({ style: mk(k + k + k + k, { [k]: 6, [k2]: k === k2 ? 0 : 6, C: 2, S: 2 }).map((x) => x) });
    BPS.lines(a, BP.buildPlan(a)).forEach((s) => {
      assert.ok(!BAD.test(s) && !DASH.test(s), s);
    });
  }));
});

console.log(tests + " tests passed");
