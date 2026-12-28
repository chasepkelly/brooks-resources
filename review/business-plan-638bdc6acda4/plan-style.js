/* Business plan test page: scoring the sales style quiz and "what my answers say together". Pure functions, no screen code.
   The words live in plan-style-content.js. Every function returns data and plain strings. The page escapes before it shows them.
   Scoring ties: more answers wins; a tie goes to the style with more answers in the "talk" area (the conversation and the ask),
   then to the fixed order Driver, Connector, Steady, Detail. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./plan-style-content.js"));
  else root.BPS = factory(root.BPSC);
})(typeof self !== "undefined" ? self : this, function (C) {
  "use strict";

  var KEYS = C.STYLE_KEYS, STYLES = C.STYLES, QUESTIONS = C.QUESTIONS;
  var CLOSE = 2; // "within 2 answers" for flat and blend
  var MAX_ITEMS = 5;
  var DROP_FIRST = ["stretch", "mix", "blocker"]; // when more than MAX_ITEMS rules fire, these go first
  var WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

  function has(v) {
    return v != null && String(v).trim() !== "";
  }
  // A number from a form box, or null when blank or not a number.
  function val(v) {
    if (!has(v)) return null;
    var x = parseFloat(String(v).replace(/[$,\s]/g, ""));
    return isFinite(x) && x >= 0 ? x : null;
  }
  function n(v) {
    return val(v) || 0;
  }
  function fmt(x) {
    return String(Math.round(x * 10) / 10).replace(/\.0$/, "");
  }
  // The word follows the rounded number that is printed, so 1.04 reads "1 great call".
  function pl(x, one, many) {
    return fmt(x) + " " + (Math.round(x * 10) / 10 === 1 ? one : many || one + "s");
  }
  function first(name) {
    return String(name == null ? "" : name).trim().split(/\s+/)[0] || "";
  }
  function clean(t, max) {
    var s = String(t == null ? "" : t).replace(/\s+/g, " ").trim();
    return s.length > max ? s.slice(0, max).replace(/\s+\S*$/, "") + "..." : s;
  }
  function quote(t) {
    return "\u201C" + t + "\u201D";
  }

  // Saved answers from the 12 question quiz mean nothing now. A saved state without this marker has its answers cleared.
  var VERSION = 2;
  function cleanStyle(answers, version) {
    if (version !== VERSION || !Array.isArray(answers)) return [];
    return QUESTIONS.map(function (q) {
      return KEYS.indexOf(answers[q.i]) >= 0 ? answers[q.i] : "";
    });
  }

  // ---------- scoring ----------
  // answers: array of "D" | "C" | "S" | "T" by question number. Anything else counts as not answered.
  function read(answers) {
    var counts = { D: 0, C: 0, S: 0, T: 0 }, total = 0, byArea = {}, said = {};
    C.AREAS.forEach(function (ar) {
      byArea[ar.id] = { D: 0, C: 0, S: 0, T: 0, n: 0 };
    });
    QUESTIONS.forEach(function (q) {
      var k = (answers || [])[q.i];
      if (KEYS.indexOf(k) < 0) return;
      counts[k]++;
      total++;
      byArea[q.area][k]++;
      byArea[q.area].n++;
      if (q.feeds) said[q.feeds] = { s: k, t: q.answers.filter(function (x) { return x.s === k; })[0].t };
    });
    var order = KEYS.slice().sort(function (x, y) {
      return counts[y] - counts[x] || byArea.talk[y] - byArea.talk[x] || KEYS.indexOf(x) - KEYS.indexOf(y);
    });
    var spread = counts[order[0]] - counts[order[3]];
    var kind = !total ? "none" : spread <= CLOSE ? "flat" : counts[order[0]] - counts[order[1]] <= CLOSE ? "blend" : "one";
    var named = kind === "blend" || kind === "one";
    var primary = named ? order[0] : null;
    var secondary = named && counts[order[1]] > 0 ? order[1] : null;
    var pct = {};
    KEYS.forEach(function (k) {
      pct[k] = total ? Math.round((counts[k] / total) * 100) : 0;
    });
    var P = primary ? STYLES[primary] : null, P2 = secondary ? STYLES[secondary] : null;

    var head = kind === "none" ? { title: C.NONE, text: "" }
      : kind === "flat" ? { title: C.FLAT.title, text: "Your answers were spread across all four styles." }
      : kind === "blend" && P2 ? { title: "A mix of " + P.name + " and " + P2.name + ".", text: P.line + " " + P2.line }
      : { title: P.name + " first" + (P2 ? ", " + P2.name + " second" : "") + ".", text: P.line };

    // An area leans somewhere else when it has at least 3 answers, one style clearly tops it with at least 2 of them,
    // and that style is not the overall primary. Two styles tied at the top is not a lean.
    var leans = [];
    if (primary) {
      C.AREAS.forEach(function (ar) {
        var b = byArea[ar.id];
        if (b.n < 3) return;
        var ranked = KEYS.slice().sort(function (x, y) { return b[y] - b[x]; });
        var top = ranked[0];
        if (b[top] < 2 || b[top] === b[ranked[1]] || top === primary) return;
        leans.push({
          area: ar.id, label: ar.label, style: top, count: b[top], of: b.n,
          text: "Overall you lean " + P.name + ", but when it comes to " + ar.phrase + " you lean " + STYLES[top].name + "."
        });
      });
    }

    // The write-up follows the person's own answers where an area leans: the conversation parts follow the "talk" area,
    // the follow up part follows "follow", the thin pipeline part follows "pressure". With no lean the primary is used.
    var leanOf = {};
    leans.forEach(function (l) { leanOf[l.area] = l.style; });
    function sty(area) { return STYLES[leanOf[area] || primary]; }
    var parts = P ? { open: sty("talk").sell.open, ask: sty("talk").sell.ask, follow: sty("follow").sell.follow, thin: sty("pressure").thin } : null;

    return {
      parts: parts,
      of: QUESTIONS.length, total: total, counts: counts, pct: pct, order: order, kind: kind,
      primary: primary, secondary: secondary, head: head,
      basis: C.BASIS.replace("{n}", total),
      style: P, pair: primary && secondary ? C.PAIRS[primary + secondary] : "",
      flat: kind === "flat" ? C.FLAT : null,
      manager: P ? P.manager : kind === "flat" ? C.FLAT.manager : null,
      leans: leans,
      // The advice follows the answer that was picked, not the overall style.
      pressure: said.pressure ? "When the pressure is on, you said: " + quote("I " + said.pressure.t + ".") + " " + STYLES[said.pressure.s].pressure : "",
      missed: said.miss ? "When you miss your numbers for a week, you said: " + quote("I " + said.miss.t + ".") : ""
    };
  }

  // ---------- what my answers say together ----------
  function times(r) {
    var h = Math.round(r * 2) / 2, whole = Math.floor(h), half = h - whole > 0;
    if (h === 2) return "twice as many";
    if (whole > 10) return fmt(h) + " times as many";
    return WORDS[whole] + (half ? " and a half" : "") + " times as many";
  }

  // key, plural, singular, and the word used in the question
  var STAGES = [["leads", "leads", "lead", "lead"], ["apps", "applications", "application", "application"], ["pre", "pre-approvals", "pre-approval", "pre-approval"], ["funded", "funded loans", "funded loan", "closing"]];
  function art(w) {
    return (/^[aeiou]/.test(w) ? "an " : "a ") + w;
  }
  var WHO = { realtors: "realtors", builders: "builders", partners: "partners" };

  function insights(a, plan) {
    a = a || {};
    var p = plan || {}, r = read(a.style), style = r.primary, out = [];
    // A new loan officer skips the look back page, so any 2026 answers still in the form are left alone.
    var look = !(p.isNew || a.tenure === "new");

    // a. what I said I did versus what I just committed to
    var honest = Math.round(n(a.honest_v2v) * 10) / 10, committed = n(a.commit_v2v) + n(a.teamCalls), need = n(p.callsWeek);
    if (look && honest > 0 && committed * 2 >= honest * 3) {
      out.push({ k: "gap", title: "What you did and what you committed to",
        text: "In 2026 you made about " + pl(honest, "great call") + " a week. You just committed to " + fmt(committed) + (n(a.teamCalls) > 0 ? ", counting your team's calls" : "") +
          "." + (honest >= 5 ? " That is " + times(committed / honest) + "." : "") + (need > 0 ? " Your goal needs about " + fmt(need) + " a week." : "") + " " + (style ? STYLES[style].stick : C.STICK_ANY) });
    }

    // b. the biggest drop in the 2026 funnel, by the person's own numbers
    var seen = STAGES.map(function (s) { return { s: s, v: val(a[{ leads: "fLeads", apps: "fApps", pre: "fPre", funded: "fFunded" }[s[0]]]) }; })
      .filter(function (x) { return x.v != null; });
    var steady = seen.every(function (x, i) { return i === 0 || x.v <= seen[i - 1].v; });
    if (look && seen.length >= 2 && seen[0].s[0] === "leads" && seen[0].v > 0 && steady) {
      var worst = null;
      seen.forEach(function (x, i) {
        if (i === 0 || seen[i - 1].v <= 0) return;
        var prev = seen[i - 1].v, loss = 1 - x.v / prev;
        if (!worst || loss > worst.loss) worst = { loss: loss, prev: prev, lost: prev - x.v, from: seen[i - 1].s, to: x.s };
      });
      // whole number math for the cut offs, so 30% is exactly 30%
      if (worst && worst.lost * 10 >= worst.prev * 3) {
        var how = worst.lost * 10 >= worst.prev * 6 ? "most" : worst.lost * 100 >= worst.prev * 45 ? "about half" : "about " + Math.round(worst.loss * 10) + " in 10";
        out.push({ k: "funnel", title: "Where your numbers drop",
          text: "By your own numbers, " + how + " of your " + worst.from[1] + " never became " + art(worst.to[2]) + ". Some of these numbers may be guesses, so treat this as a place to look, not a fact. " +
            "What happens between " + art(worst.from[3]) + " and " + art(worst.to[3]) + " that you would change?" });
      }
    }

    // c. most business comes from people, but almost no time with them in person
    var f2f = n(a.commit_f2f), bb = n(a.commit_bb);
    if (WHO[a.source] && (has(a.commit_f2f) || has(a.commit_bb)) && f2f + bb <= 1) {
      out.push({ k: "mix", title: "Where your time goes",
        text: "You said most of your loans come from " + WHO[a.source] + ". Your plan commits to " + fmt(f2f) + " Face to Face and " + pl(bb, "Break Bread") +
          " a week. Business from " + WHO[a.source] + " is usually built in person. Where will the in person time with them come from?" });
    }

    // d. a blocker the person picked that fits their style
    var notes = [];
    if (style && Array.isArray(a.blockers)) {
      a.blockers.forEach(function (b) {
        var bn = Object.prototype.hasOwnProperty.call(C.BLOCKER_NOTES, b) ? C.BLOCKER_NOTES[b] : null;
        if (bn && bn[style] && notes.length < 2) notes.push(bn);
      });
    }
    if (notes.length) {
      out.push({ k: "blocker", title: "What gets in your way",
        text: notes.map(function (bn) { return "You said " + quote(bn.name) + " gets in your way. " + bn[style]; }).join(" ") + " " + notes[0].q });
    }

    // e. how big the goal is next to 2026, tied to the weekly numbers
    var g = p.growthPct;
    if (typeof g === "number" && isFinite(g) && g > 0 && p.loans > 0 && p.callsWeek > 0) {
      var size = g <= 20 ? "That is a realistic step." : g <= 50 ? "That is a stretch." : "That is a big stretch.";
      var gap = p.v2vGap < 0 ? " Your weekly commitment is " + pl(-p.v2vGap, "call") + " short of that." : "";
      out.push({ k: "stretch", title: "How big the goal is",
        text: "Your income goal is about " + g + "% above 2026. " + size + " It takes " + pl(p.loans, "funded loan") + " this year, which is " + pl(p.perWeek, "closing") + " a week, and about " +
          pl(p.callsWeek, "great call") + " a week." + gap + (g > 50 ? " What would have to be true in the first 90 days for you to believe it?" : "") });
    }

    // f. their own words next to what the plan says now. The words are quoted, never analyzed.
    var why = has(a.whyShort) ? { label: "What held you back, in your words: ", t: a.whyShort } : has(a.differently) ? { label: "What you said you would do differently: ", t: a.differently } : null;
    var said = Math.round(committed * 10) / 10 > 0;
    if (look && why && (has(a.trigger) || said)) {
      out.push({ k: "words", title: "In your own words",
        text: why.label + quote(clean(why.t, 200)) + " What your plan says now: " +
          (has(a.trigger) ? quote(clean(a.trigger, 160)) + (said ? " and " : "") : "") + (said ? pl(committed, "great call") + " a week" : "") +
          ". Does your plan answer what you wrote, or is something from your own words still missing?" });
    }

    while (out.length > MAX_ITEMS) {
      var drop = DROP_FIRST.filter(function (k) { return out.some(function (x) { return x.k === k; }); })[0] || out[out.length - 1].k;
      out = out.filter(function (x) { return x.k !== drop; });
    }
    return out;
  }

  // ---------- plain text copy ----------
  function lines(a, plan) {
    a = a || {};
    var r = read(a.style), out = ["HOW YOU SELL", r.head.title + (r.head.text ? " " + r.head.text : "")];
    function list(title, arr) {
      out.push(title);
      arr.forEach(function (x) { out.push("- " + x); });
    }
    if (r.kind !== "none") out.push(r.basis);
    if (r.pair) out.push(r.pair);
    if (r.flat) out.push(r.flat.text, r.flat.question);
    if (r.style) {
      list("What you are great at:", r.style.great);
      list("What trips you up:", r.style.trips);
      list("In a conversation:", ["How you open: " + r.parts.open, "How you ask for the business: " + r.parts.ask, "How you follow up: " + r.parts.follow]);
      out.push("When your pipeline gets thin: " + r.parts.thin, "One move for this week: " + r.style.move);
    }
    r.leans.forEach(function (l) { out.push(l.text); });
    if (r.pressure || r.missed) out.push("Under pressure and when you miss:");
    if (r.pressure) out.push(r.pressure);
    if (r.missed) out.push(r.missed);
    var items = insights(a, plan);
    if (items.length) {
      out.push("", "WHAT YOUR ANSWERS SAY TOGETHER");
      items.forEach(function (x) { out.push("- " + x.title + ": " + x.text); });
      out.push(C.INSIGHTS_NOTE);
    }
    if (r.manager) out.push("", "HOW TO WORK WITH " + (first(a.name) || "THEM").toUpperCase(), "Your manager and Brooks see this same note.", "Praise: " + r.manager.praise, "Push: " + r.manager.push, "Check each week: " + r.manager.check);
    return out;
  }

  return {
    STYLE_KEYS: KEYS,
    AREAS: C.AREAS,
    QUESTIONS: QUESTIONS,
    STYLES: STYLES,
    PAIRS: C.PAIRS,
    FLAT: C.FLAT,
    INSIGHTS_NOTE: C.INSIGHTS_NOTE,
    VERSION: VERSION,
    cleanStyle: cleanStyle,
    read: read,
    insights: insights,
    lines: lines,
    first: first
  };
});
