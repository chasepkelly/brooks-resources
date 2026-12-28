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
  var STYLE_KEYS = ["D", "C", "S", "T"]; // Driver, Connector, Steady, Detail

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
    var funded = num(a.fFunded) || units26;
    if (!isNew && leads > 0 && funded > 0 && funded <= leads && loans > 0) {
      var rate = funded / leads;
      var leadsNeeded = up(loans / rate);
      var betterRate = Math.min(1, rate * BETTER); // a conversion rate cannot pass 100%
      var betterLoans = Math.floor(leadsNeeded * betterRate + 1e-9);
      own = {
        leads: leads,
        funded: funded,
        ratePct: Math.round(rate * 100),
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

  // answers: array of "D" | "C" | "S" | "T". Ties go to the earlier style in STYLE_KEYS.
  function scoreStyle(answers) {
    var counts = { D: 0, C: 0, S: 0, T: 0 };
    var total = 0;
    (answers || []).forEach(function (k) {
      if (counts[k] != null) {
        counts[k]++;
        total++;
      }
    });
    var order = STYLE_KEYS.slice().sort(function (x, y) {
      return counts[y] - counts[x] || STYLE_KEYS.indexOf(x) - STYLE_KEYS.indexOf(y);
    });
    var pct = {};
    STYLE_KEYS.forEach(function (k) {
      pct[k] = total ? Math.round((counts[k] / total) * 100) : 0;
    });
    return {
      counts: counts,
      pct: pct,
      total: total,
      primary: total ? order[0] : null,
      secondary: total && counts[order[1]] > 0 ? order[1] : null,
      mixed: total > 0 && counts[order[0]] - counts[order[1]] <= 1,
      // no style stands out: every count is within one answer of every other
      flat: total > 0 && counts[order[0]] - counts[order[3]] <= 1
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

    return {
      weekNum: weekNum,
      rows: rows,
      hits: hits,
      hitsOf: scored.length,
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

  // ---------- call blocks and the first 10 names ----------
  // A block is { days: ["tu","th"], start: "08:30", end: "10:30", who: "realtors" }. Times are 24 hour "HH:MM".
  function blockValid(b) {
    if (!b || typeof b !== "object") return false;
    var days = (Array.isArray(b.days) ? b.days : []).filter(function (d) {
      return DAY_KEYS.indexOf(d) >= 0;
    });
    var re = /^([01]\d|2[0-3]):[0-5]\d$/;
    return days.length > 0 && re.test(b.start || "") && re.test(b.end || "") && b.end > b.start && String(b.who || "").trim().length >= 2;
  }

  function clock(t) {
    var h = +t.slice(0, 2), m = t.slice(3, 5);
    return { text: ((h + 11) % 12 + 1) + ":" + m, ampm: h < 12 ? "AM" : "PM" };
  }

  function blockDays(b) {
    var names = DAY_KEYS.filter(function (d) {
      return b.days.indexOf(d) >= 0;
    }).map(function (d) {
      return DAY_NAMES[d];
    });
    return names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
  }

  // "Tuesday and Thursday 8:30 to 10:30 AM for realtors"
  function blockText(b) {
    if (!blockValid(b)) return "";
    var s = clock(b.start), e = clock(b.end);
    var span = s.ampm === e.ampm ? s.text + " to " + e.text + " " + e.ampm : s.text + " " + s.ampm + " to " + e.text + " " + e.ampm;
    return blockDays(b) + " " + span + " for " + String(b.who).trim();
  }

  function blocksText(blocks) {
    return (Array.isArray(blocks) ? blocks : []).map(blockText).filter(Boolean);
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

  // One weekly repeating event per valid block, in floating local time (no time zone), through the end of 2027.
  function blocksIcs(blocks, startIso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(startIso || "") || /^(2027)-(01)-(04)$/.exec("2027-01-04");
    var start = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    var dow = new Date(start).getUTCDay(); // 0 is Sunday
    var now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    var out = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Business Plan 2027//Call blocks//EN", "CALSCALE:GREGORIAN"];
    (Array.isArray(blocks) ? blocks : []).filter(blockValid).forEach(function (b, i) {
      var days = DAY_KEYS.filter(function (d) {
        return b.days.indexOf(d) >= 0;
      });
      var offset = Math.min.apply(null, days.map(function (d) {
        return (DAY_KEYS.indexOf(d) + 1 - dow + 7) % 7;
      }));
      var date = new Date(start + offset * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
      var who = String(b.who).trim();
      out.push(
        "BEGIN:VEVENT",
        "UID:call-block-" + (i + 1) + "-" + date + "-" + b.start.replace(":", "") + "@business-plan-2027",
        "DTSTAMP:" + now,
        "DTSTART:" + date + "T" + b.start.replace(":", "") + "00",
        "DTEND:" + date + "T" + b.end.replace(":", "") + "00",
        "RRULE:FREQ=WEEKLY;BYDAY=" + days.map(function (d) { return d.toUpperCase(); }).join(",") + ";UNTIL=20271231T235959",
        "SUMMARY:" + icsEscape("Call block: " + who),
        "END:VEVENT"
      );
    });
    out.push("END:VCALENDAR");
    return out.map(icsFold).join("\r\n") + "\r\n";
  }

  function nameList(text) {
    return String(text == null ? "" : text)
      .split(/\r?\n/)
      .map(function (l) {
        return l.trim();
      })
      .filter(Boolean)
      .slice(0, 10);
  }

  return {
    WEEKS: WEEKS,
    ACTS: ACTS,
    STYLE_KEYS: STYLE_KEYS,
    num: num,
    money: money,
    buildPlan: buildPlan,
    scoreStyle: scoreStyle,
    status: status,
    demoHistory: demoHistory,
    buildScorecard: buildScorecard,
    blockValid: blockValid,
    blockText: blockText,
    blocksText: blocksText,
    blocksIcs: blocksIcs,
    nameList: nameList
  };
});
