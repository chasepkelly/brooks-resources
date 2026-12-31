/* Business plan test page: the math and the quiz scoring. No screen code, so node can test it.
   ponytail: 50 working weeks, 5 day weeks and 4 week months are fixed numbers here.
   The real tool should use the calendar. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BP = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var WEEKS = 50;
  var DAYS = 5;
  var CALLS_PER_CLOSING = 25; // Brooks's 25-5-1: 25 great calls bring 5 leads, 5 leads bring 1 closing
  var LEADS_PER_CLOSING = 5;
  var CALLS_PER_LEAD = 5;
  var DAY_KEYS = ["mo", "tu", "we", "th", "fr"];
  var DAY_NAMES = { mo: "Monday", tu: "Tuesday", we: "Wednesday", th: "Thursday", fr: "Friday" };
  var BETTER = 1.125; // "convert better" lever: 12.5% better than the loan officer's own rate

  var ACTS = [
    { key: "v2v", label: "Voice to Voice" },
    { key: "f2f", label: "Face to Face" },
    { key: "bb", label: "Break Breads" },
    { key: "social", label: "Social Posts" },
    { key: "events", label: "Events attended" }
  ];

  function num(v) {
    var n = parseFloat(String(v == null ? "" : v).replace(/[$,\s]/g, ""));
    return isFinite(n) && n > 0 ? n : 0;
  }

  // Accepts 350000, "350,000", "$350k", "16.8 million", "16.8m".
  function money(v) {
    var s = String(v == null ? "" : v).toLowerCase().replace(/[$,\s]/g, "");
    var m = s.match(/^(\d*\.?\d+)(k|mm|million|mil|m)?$/);
    if (!m) return 0;
    var n = parseFloat(m[1]);
    if (m[2] === "k") n *= 1e3;
    else if (m[2]) n *= 1e6;
    return isFinite(n) ? n : 0;
  }

  function up(x) {
    return Math.ceil(x - 1e-9) || 0; // "|| 0" turns the -0 that ceil gives for zero into a plain 0
  }

  function growthLabel(pct) {
    if (pct == null) return "";
    if (pct <= 0) return "At or below 2026";
    if (pct <= 20) return "Realistic";
    if (pct <= 50) return "A stretch";
    return "Past a stretch";
  }

  function buildPlan(a) {
    a = a || {};
    var isNew = a.tenure === "new"; // new loan officers skip the 2026 questions, so 2026 numbers are zero
    var goal = money(a.incomeGoal);
    var avgLoan = money(a.avgLoan);
    var bps = num(a.bps);
    var perLoan = (avgLoan * bps) / 10000;
    var loans = perLoan > 0 && goal > 0 ? up(goal / perLoan) : 0;
    var units26 = isNew ? 0 : num(a.units2026);
    var vol26 = isNew ? 0 : money(a.volume2026);
    var income26 = (vol26 * bps) / 10000;
    var growthPct = income26 > 0 && goal > 0 ? Math.round(((goal - income26) / income26) * 100) : null;
    var perWeek = loans / WEEKS;

    var own = null;
    var leads = num(a.fLeads);
    // A funded number that was typed (even 0) is the person's own. Only a blank one falls back to the 2026 units.
    var funded = String(a.fFunded == null ? "" : a.fFunded).trim() === "" ? units26 : num(a.fFunded);
    if (!isNew && leads > 0 && funded > 0 && funded <= leads && loans > 0) {
      var rate = funded / leads;
      var leadsNeeded = up(loans / rate);
      var betterRate = Math.min(1, rate * BETTER); // a conversion rate cannot pass 100%
      var betterLoans = Math.floor(leadsNeeded * betterRate + 1e-9);
      own = {
        leads: leads,
        funded: funded,
        ratePct: rate < 0.01 ? Math.max(0.1, Math.round(rate * 1000) / 10) : Math.round(rate * 100), // a small own rate keeps one decimal, so 0.5% is not shown as 0%
        leadsNeeded: leadsNeeded,
        betterPct: Math.round(betterRate * 1000) / 10, // one decimal, so 22.5% is not shown as 23%
        betterLoans: betterLoans,
        extraLoans: betterLoans - loans,
        extraIncome: (betterLoans - loans) * perLoan
      };
    }

    // One lead target: the person's own rate when they have one, else 5 leads per closing. Calls follow from leads.
    var leadsYear = own ? own.leadsNeeded : loans * LEADS_PER_CLOSING;
    var leadsBasis = own ? "own" : "2551";
    var callsYear = leadsYear * CALLS_PER_LEAD;
    var callsWeek = up(callsYear / WEEKS);
    var leadsWeek = up(leadsYear / WEEKS);

    var rows = ACTS.map(function (act) {
      var week = num(a["commit_" + act.key]);
      return {
        key: act.key,
        label: act.label,
        honest: a["honest_" + act.key] == null ? "" : String(a["honest_" + act.key]),
        week: week,
        day: up(week / DAYS),
        month: Math.round((week * WEEKS) / 12),
        year: week * WEEKS
      };
    });
    var teamCalls = num(a.teamCalls);
    var callsCommitted = rows[0].week + teamCalls;
    // What the committed calls should bring, not what the goal needs. Loans round down, so they reach the goal only when the calls cover it.
    var outLeads = (callsCommitted * WEEKS) / CALLS_PER_LEAD;
    var outLoans = Math.floor(outLeads * (own ? own.funded / own.leads : 1 / LEADS_PER_CLOSING) + 1e-9);

    return {
      isNew: isNew,
      goal: goal,
      avgLoan: avgLoan,
      bps: bps,
      perLoan: perLoan,
      loans: loans,
      volume: loans * avgLoan,
      units26: units26,
      vol26: vol26,
      income26: income26,
      growthPct: growthPct,
      growthLabel: growthLabel(growthPct),
      perWeek: Math.round(perWeek * 10) / 10,
      callsWeek: callsWeek,
      callsDay: up(callsWeek / DAYS),
      leadsWeek: leadsWeek,
      callsYear: callsYear,
      leadsYear: leadsYear,
      leadsBasis: leadsBasis,
      own: own,
      rows: rows,
      teamCalls: teamCalls,
      callsCommitted: callsCommitted,
      v2vGap: callsCommitted - callsWeek,
      produces: {
        leadsWeek: Math.round((outLeads / WEEKS) * 10) / 10,
        leadsMonth: Math.round(outLeads / 12),
        leadsYear: Math.round(outLeads),
        loansWeek: Math.round((outLoans / WEEKS) * 10) / 10,
        loansMonth: Math.round((outLoans / 12) * 10) / 10,
        loansYear: outLoans
      },
      first90: {
        weeks: 13,
        calls: callsCommitted * 13,
        rows: rows.map(function (r) {
          return { key: r.key, label: r.label, week: r.week * 13 };
        }),
        leads: Math.round((callsCommitted * 13) / CALLS_PER_LEAD)
      }
    };
  }

  function status(actual, target) {
    if (!(target > 0)) return "";
    if (actual * 10 >= target * 9) return "On pace";
    if (actual * 10 >= target * 7) return "Drifting";
    return "Off pace";
  }

  // Five made-up earlier weeks, so the test can show a week 6 scorecard.
  function demoHistory(plan) {
    var mult = {
      v2v: [0.88, 0.8, 0.92, 0.84, 1.06],
      f2f: [1, 0.8, 1, 0.8, 0.8],
      bb: [0.5, 1, 0.5, 0.5, 1],
      social: [1, 0.67, 1, 1, 1],
      events: [1, 0, 1, 1, 1]
    };
    var leadMult = [0.83, 0.67, 1, 0.83, 1];
    var pullMult = [0.33, 0.5, 0.33, 0.33, 0.67];
    var weeks = [];
    for (var i = 0; i < 5; i++) {
      var w = {};
      plan.rows.forEach(function (r) {
        w[r.key] = Math.round(r.week * mult[r.key][i]);
      });
      w.leads = Math.round(plan.leadsWeek * leadMult[i]);
      w.pulls = Math.round(plan.leadsWeek * pullMult[i]);
      // whole loans, spread so the running total follows the yearly pace (a small goal still funds some weeks)
      w.funded = Math.floor((plan.loans * (i + 1)) / WEEKS + 1e-9) - Math.floor((plan.loans * i) / WEEKS + 1e-9);
      weeks.push(w);
    }
    return weeks;
  }

  function buildScorecard(plan, entry, history) {
    history = history || [];
    entry = entry || {};
    var weekNum = history.length + 1;
    var monthWeeks = ((weekNum - 1) % 4) + 1;
    var all = history.concat([entry]);

    function sum(key, list) {
      return list.reduce(function (t, w) {
        return t + num(w[key]);
      }, 0);
    }
    function line(key, label, target) {
      var ytd = sum(key, all);
      return {
        key: key,
        label: label,
        target: target,
        week: num(entry[key]),
        month: sum(key, all.slice(-monthWeeks)),
        monthTarget: target * monthWeeks,
        ytd: ytd,
        ytdTarget: target * weekNum,
        status: status(ytd, target * weekNum)
      };
    }

    var rows = plan.rows.map(function (r) {
      return line(r.key, r.label, r.week);
    });
    rows.push(line("leads", "Referred leads", plan.leadsWeek));

    var scored = rows.filter(function (r) {
      return r.target > 0;
    });
    var hits = scored.filter(function (r) {
      return r.week >= r.target;
    }).length;
    var watch = null;
    scored.forEach(function (r) {
      if (!watch || r.ytd * watch.ytdTarget < watch.ytd * r.ytdTarget) watch = r;
    });

    var fundedYtd = sum("funded", all);
    // Loans come in whole numbers, so funded is judged against the same rounded pace the scorecard shows.
    var pace = Math.round((plan.loans * weekNum) / WEEKS);
    var fundedStatus = status(fundedYtd, pace);
    var calls = rows[0].ytd;
    // Weeks in a row, counting back from this one, where great calls were on pace (90% or more of the weekly commitment).
    var streak = 0;
    for (var k = all.length - 1; k >= 0 && status(num(all[k][rows[0].key]), rows[0].target) === "On pace"; k--) streak++;

    return {
      weekNum: weekNum,
      rows: rows,
      hits: hits,
      hitsOf: scored.length,
      streak: streak,
      watch: watch,
      pulls: { week: num(entry.pulls), month: sum("pulls", all.slice(-monthWeeks)), ytd: sum("pulls", all) },
      funded: {
        week: num(entry.funded),
        month: sum("funded", all.slice(-monthWeeks)),
        ytd: fundedYtd,
        pace: pace,
        status: fundedStatus
      },
      check: {
        calls: calls,
        expectedLeads: Math.round((calls * LEADS_PER_CLOSING) / CALLS_PER_CLOSING),
        leads: rows[rows.length - 1].ytd
      }
    };
  }

  // ---------- call blocks: one row per weekday ----------
  // A row is { day: "mo", on: true, start: "10:00", end: "12:00", theme: "A Realtors", other: "" }. Times are 24 hour "HH:MM".
  // theme is one of themeChoices(), or "other" with the words typed in `other`.
  var MAX_GOAL = 1e7, MIN_BPS = 1, MAX_BPS = 500, MIN_TEXT = 2; // limits on typed answers
  var TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
  var DEFAULT_START = "10:00";
  var DEFAULT_END = "12:00";

  function dayRow(day, o) {
    o = o && typeof o === "object" ? o : {};
    var s = function (v, d) {
      return typeof v === "string" ? v : d;
    };
    return { day: day, on: o.on !== false, start: s(o.start, DEFAULT_START), end: s(o.end, DEFAULT_END), theme: s(o.theme, ""), other: s(o.other, "") };
  }

  // Always five rows, Monday to Friday. Accepts the current shape, the old shape (two blocks with a list of days and a
  // "who"), or junk. Old blocks lend their times and their "who" (as a Something else theme) to the days they covered.
  // Days no block covered start on, 10:00 to 12:00, no theme. Anything that cannot be mapped is dropped.
  function normBlocks(raw) {
    var list = (Array.isArray(raw) ? raw : []).filter(function (x) {
      return x && typeof x === "object";
    });
    var byDay = {};
    list.forEach(function (x) {
      if (DAY_KEYS.indexOf(x.day) >= 0 && !byDay[x.day]) byDay[x.day] = dayRow(x.day, x);
    });
    list.forEach(function (x) {
      if (!Array.isArray(x.days)) return;
      var times = TIME.test(x.start) && TIME.test(x.end) && x.end > x.start;
      var who = String(x.who == null ? "" : x.who).trim();
      x.days.forEach(function (d) {
        if (DAY_KEYS.indexOf(d) < 0 || byDay[d]) return;
        byDay[d] = dayRow(d, { start: times ? x.start : undefined, end: times ? x.end : undefined, theme: who ? "other" : "", other: who });
      });
    });
    return DAY_KEYS.map(function (d) {
      return byDay[d] || dayRow(d);
    });
  }

  // The theme choices for a source (an entry of SOURCES). "Something else" is added by the screen as "other".
  function themeChoices(src) {
    var p = (src && src.partners) || "Partners";
    if (src && src.ab) return ["A " + p, "B " + p, "New " + p, "Past clients", "New leads", "Follow-ups"];
    if (src && /lead/i.test(src.who || "")) return ["New leads", "Old leads", "Follow-ups", "Past clients"];
    return ["Past clients", "New leads", "People I know", "Follow-ups"];
  }

  function themeLabel(r) {
    return String((r.theme === "other" ? r.other : r.theme) || "").trim().replace(/[.\s]+$/, "");
  }

  // A day that is on, with times that make sense and a theme.
  function blockValid(r) {
    return !!r && r.on !== false && TIME.test(r.start || "") && TIME.test(r.end || "") && r.end > r.start && themeLabel(r).length >= 2;
  }

  // What is still missing, named by day: [{ label: "Tuesday", why: "pick a theme", i: 1, field: "theme" }].
  // choices is the list from themeChoices, so a theme left over from another source counts as not picked.
  function blockProblems(raw, choices) {
    var rows = normBlocks(raw), out = [];
    if (!rows.some(function (r) { return r.on; })) out.push({ label: "Call blocks", why: "turn on at least one day", i: 0, field: "on" });
    rows.forEach(function (r, i) {
      if (!r.on) return;
      var n = DAY_NAMES[r.day];
      if (!TIME.test(r.start) || !TIME.test(r.end)) out.push({ label: n, why: "set a start time and an end time", i: i, field: TIME.test(r.start) ? "end" : "start" });
      else if (r.end <= r.start) out.push({ label: n, why: "the end time must come after the start time", i: i, field: "end" });
      if (r.theme === "other") {
        if (r.other.trim().length < 2) out.push({ label: n, why: "write who or what these calls are for", i: i, field: "other" });
      } else if (!choices || choices.indexOf(r.theme) < 0) out.push({ label: n, why: "pick a theme", i: i, field: "theme" });
    });
    return out;
  }

  function clock(t) {
    var h = +t.slice(0, 2), m = t.slice(3, 5);
    return { text: ((h + 11) % 12 + 1) + ":" + m, ampm: h < 12 ? "AM" : "PM" };
  }

  function blockSpan(r) {
    var s = clock(r.start), e = clock(r.end);
    return s.ampm === e.ampm ? s.text + " to " + e.text + " " + e.ampm : s.text + " " + s.ampm + " to " + e.text + " " + e.ampm;
  }

  // "Monday: 10:00 AM to 12:00 PM. A Realtors"
  function blockText(r) {
    return blockValid(r) ? DAY_NAMES[r.day] + ": " + blockSpan(r) + ". " + themeLabel(r) : "";
  }

  // The same rows for the plan's table. A day that is switched off stays in the week, with an empty time.
  function blocksTable(blocks) {
    return normBlocks(blocks).filter(function (r) { return !r.on || blockValid(r); }).map(function (r) {
      return { day: DAY_NAMES[r.day], time: r.on ? blockSpan(r) : "", theme: r.on ? themeLabel(r) : "" };
    });
  }

  function blocksText(blocks) {
    return normBlocks(blocks).map(blockText).filter(Boolean);
  }

  function icsEscape(s) {
    return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");
  }

  function utf8Len(ch) {
    var c = ch.codePointAt(0);
    return c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }

  // Lines are at most 75 UTF-8 bytes and are cut between whole characters. A continuation line starts with one space.
  function icsFold(line) {
    var out = [], cur = "", bytes = 0;
    Array.from(line).forEach(function (ch) {
      var n = utf8Len(ch);
      if (bytes + n > 75) {
        out.push(cur);
        cur = " ";
        bytes = 1;
      }
      cur += ch;
      bytes += n;
    });
    out.push(cur);
    return out.join("\r\n");
  }

  // One weekly repeating event per day that is on and complete, in floating local time (no time zone), through the end of 2027.
  function blocksIcs(blocks, startIso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startIso || "") || /^(2027)-(01)-(04)$/.exec("2027-01-04");
    var start = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    var dow = new Date(start).getUTCDay(); // 0 is Sunday
    var now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    var out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Business Plan 2027//Call blocks//EN", "CALSCALE:GREGORIAN"];
    normBlocks(blocks).filter(blockValid).forEach(function (r) {
      var offset = (DAY_KEYS.indexOf(r.day) + 1 - dow + 7) % 7;
      var date = new Date(start + offset * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
      out.push(
        "BEGIN:VEVENT",
        "UID:call-block-" + r.day + "@business-plan-2027", // the weekday only, so importing again after a time change replaces the event
        "DTSTAMP:" + now,
        "DTSTART:" + date + "T" + r.start.replace(":", "") + "00",
        "DTEND:" + date + "T" + r.end.replace(":", "") + "00",
        "RRULE:FREQ=WEEKLY;BYDAY=" + r.day.toUpperCase() + ";UNTIL=20271231T235959",
        "SUMMARY:" + icsEscape("Call block: " + themeLabel(r)),
        "END:VEVENT"
      );
    });
    out.push("END:VCALENDAR");
    return out.map(icsFold).join("\r\n") + "\r\n";
  }

  // ---------- checking typed answers and saved answers ----------
  function isPlain(x) {
    return Object.prototype.toString.call(x) === "[object Object]";
  }
  function isFilled(v) {
    return String(v == null ? "" : v).trim() !== "";
  }

  // Why a typed answer is refused, or "" when it is fine. f is a field ({ k, type, req, ph, zeroOk }), a is all the answers.
  function fieldProblem(f, v, a) {
    a = a || {};
    var s = String(v).trim(), m = f.type === "money" ? money(v) : 0;
    var isZero = /^\$?\s*0+(\.0+)?$/.test(s);
    var eg = f.ph || "350000"; // money boxes use the phone's number pad, so every example is digits only
    if (f.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)) return "that does not look like an email address";
    if (f.type === "money" && !(m > 0) && !(f.zeroOk && isZero)) return "type a number, like " + eg;
    if (f.k === "avgLoan" && m > 0 && m < 20000) return "That looks low for an average loan. Type the full amount, like 350000.";
    if (f.type === "money" && m > 0 && m < 1000) return "that looks too small. Type the full dollar amount, like " + eg;
    if (f.k === "incomeGoal" && m > MAX_GOAL) return "that is more than the $10,000,000 this tool takes. Check the number";
    if (f.type === "money" && m > 1e9) return "that looks too big. Check the number";
    if (f.type === "num") {
      var n = Number(s.replace(/,/g, ""));
      if (!isFinite(n)) return "type a number, like 5"; // "100abc" is text, not a number
      if (n < 0) return "cannot be negative";
    }
    if (f.type === "date" && !(s >= "2026-12-01" && s <= "2028-12-31")) return "pick a date from December 2026 through 2028";
    if (f.k === "bps" && (num(v) < MIN_BPS || num(v) > MAX_BPS)) return "use bps, from " + MIN_BPS + " to " + MAX_BPS + ". 100 bps is 1%";
    if (f.k === "fFunded" && isFilled(a.fLeads) && num(v) > num(a.fLeads)) return "cannot be more than your leads";
    if (f.max && s.split(/\n/).filter(isFilled).length > f.max) return "keep it to " + f.max + ", one per line";
    if (f.req && (f.type === "text" || f.type === "area") && s.length < MIN_TEXT) return "write a few words";
    return "";
  }

  // Saved answers, made safe to use: a tenure or source that is not one of the options counts as unanswered,
  // and blockers that are not real keys are dropped. plain is false when the saved answers were not an object at all.
  function cleanAnswers(a, opts) {
    var plain = isPlain(a), out = plain ? Object.assign({}, a) : {};
    if (["full", "new"].indexOf(out.tenure) < 0) delete out.tenure;
    if (opts.sources.indexOf(out.source) < 0) delete out.source;
    out.blockers = (Array.isArray(out.blockers) ? out.blockers : []).filter(function (k, i, all) {
      return opts.blockers.indexOf(k) >= 0 && all.indexOf(k) === i;
    });
    return { a: out, plain: plain };
  }

  // A gentle note, never a block: these are guesses, but a later number should not pass an earlier one.
  // Funded above pre-approvals is fine, because a refinance may never need one.
  function funnelNote(a) {
    a = a || {};
    var out = [];
    function over(k, label, k2, label2) {
      if (isFilled(a[k]) && isFilled(a[k2]) && num(a[k]) > num(a[k2])) out.push(label + " (" + num(a[k]) + ") are higher than " + label2 + " (" + num(a[k2]) + ").");
    }
    over("fApps", "Applications", "fLeads", "leads");
    over("fPre", "Pre-approvals", "fApps", "applications");
    over("fFunded", "Funded loans", "fApps", "applications");
    return out.length ? "Check these: " + out.join(" ") + " If that is right, keep going." : "";
  }

  // "10 a week" typed by someone who meant 10 a day is easy to miss, so say what the weekly number is per day.
  function perDayNote(a) {
    var w = num((a || {}).commit_v2v), d = w / DAYS;
    return w ? w + " Voice to Voice a week is " + (d < 1 ? "less than 1" : Number.isInteger(d) ? d : "about " + Math.round(d)) + " a day." : "";
  }
  // Reads the daily non negotiables for a number of calls. A note, never a block: it is a guess at the person's own words.
  function dailyNote(a) {
    a = a || {};
    var w = num(a.commit_v2v), most = 0, days = normBlocks(a.blocks).filter(function (r) { return r.on; }).length || DAYS;
    String(a.dailyNN || "").split(/\n/).forEach(function (l) {
      var m = /\b(\d{1,3})\s+(?:[a-z-]+\s+){0,3}?(?:calls?|conversations?|voice to voice|v2v)\b/i.exec(l);
      if (m && !/\b(minutes?|mins?|hours?|hrs?|am|pm|dials?)\b/i.test(m[0])) most = Math.max(most, +m[1]);
    });
    if (!w || most * days <= w) return "";
    return "<strong>Check this:</strong> you wrote " + most + " calls a day. On " + days + " call day" + (days === 1 ? "" : "s") + " that is " + most * days + " a week, but your weekly Voice to Voice number above is " + w + ". Change one so they match.";
  }

  // The sentence under the funnel when the plan could not use the person's own rate.
  function noRateNote(a, plan) {
    a = a || {};
    if (!plan || plan.isNew || plan.leadsBasis === "own") return "";
    if (num(a.fLeads) > 0 && isFilled(a.fFunded) && num(a.fFunded) === 0) return "Your 2026 funded number is 0, so this plan runs on 25-5-1.";
    return "No 2026 leads and funded numbers to work from, so this plan runs on 25-5-1.";
  }

  return {
    isPlain: isPlain,
    fieldProblem: fieldProblem,
    cleanAnswers: cleanAnswers,
    noRateNote: noRateNote,
    funnelNote: funnelNote,
    perDayNote: perDayNote,
    dailyNote: dailyNote,
    WEEKS: WEEKS,
    ACTS: ACTS,
    num: num,
    money: money,
    buildPlan: buildPlan,
    status: status,
    demoHistory: demoHistory,
    buildScorecard: buildScorecard,
    DAY_NAMES: DAY_NAMES,
    normBlocks: normBlocks,
    themeChoices: themeChoices,
    blockValid: blockValid,
    blockProblems: blockProblems,
    blockText: blockText,
    blocksText: blocksText, blocksTable: blocksTable,
    blocksIcs: blocksIcs
  };
});
