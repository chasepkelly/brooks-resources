/* Business plan test page: the screen markup for the style quiz and the "How you sell" section.
   Every piece of text goes through esc() here, because the answers read back can hold the visitor's own words. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./plan-style.js"), require("./plan-look.js"));
  else root.BPSV = factory(root.BPS, root.BPK);
})(typeof self !== "undefined" ? self : this, function (BPS, BPK) {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function list(arr) {
    return "<ul>" + arr.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>";
  }
  function left(answers) {
    return BPS.QUESTIONS.filter(function (q) { return BPS.STYLE_KEYS.indexOf((answers || [])[q.i]) < 0; }).map(function (q) { return q.i; });
  }
  function countText(answers) {
    return BPS.QUESTIONS.length - left(answers).length + " of " + BPS.QUESTIONS.length + " answered";
  }

  // The 20 questions in their stored order, under the six area headings.
  function quizHtml(answers) {
    var ans = answers || [], last = "";
    var labels = {};
    BPS.AREAS.forEach(function (ar) { labels[ar.id] = ar.label; });
    return '<p class="qcount" id="qcount" role="status" aria-live="polite">' + esc(countText(ans)) + "</p>" + BPS.QUESTIONS.map(function (q) {
      var head = q.area !== last ? '<h2 class="area">' + esc(labels[q.area]) + "</h2>" : "";
      last = q.area;
      return head + '<fieldset class="q" id="sq' + q.i + '" tabindex="-1"><legend>' + (q.i + 1) + ". " + esc(q.stem) + "</legend>" + q.answers.map(function (o) {
        return '<label class="choice"><input type="radio" name="s' + q.i + '" data-s="' + q.i + '" value="' + o.s + '"' + (ans[q.i] === o.s ? " checked" : "") + "><span>" + esc(o.t) + "</span></label>";
      }).join("") + "</fieldset>";
    }).join("");
  }

  // Block after block, so a printed page never ends on a heading alone (each .blk is kept together by the print rules).
  function personHtml(a, plan) {
    a = a || {};
    var r = BPS.read(a.style), S = r.style, out = ['<section class="sec person"><h2>How you sell</h2>'];
    out.push('<p class="lead"><b>' + esc(r.head.title) + "</b>" + (r.head.text ? " " + esc(r.head.text) : "") + "</p>");
    if (r.kind === "none") return out.join("") + "</section>";
    out.push('<p class="help">' + esc(r.basis) + "</p>");
    var most = Math.max.apply(null, r.order.map(function (k) { return r.counts[k]; }));
    out.push('<div class="bars blk">' + r.order.slice().sort(function (x, y) { return BPS.STYLE_KEYS.indexOf(x) - BPS.STYLE_KEYS.indexOf(y); }).map(function (k) {
      return '<div class="barrow' + (r.counts[k] === most ? " most" : "") + '"><span>' + esc(BPS.STYLES[k].name) + '</span><div class="track"><i style="width:' + r.pct[k] + '%"></i></div><span>' + r.counts[k] + " of " + r.total + " (" + r.pct[k] + "%)</span></div>";
    }).join("") + "</div>");
    if (r.pair) out.push('<p class="blk">' + esc(r.pair) + "</p>");
    if (r.flat) out.push('<div class="blk"><p>' + esc(r.flat.text) + "</p><p><b>A question to think about:</b> " + esc(r.flat.question) + "</p></div>");
    if (S) {
      out.push('<div class="two blk"><div><h3>What you are great at</h3>' + list(S.great) + "</div><div><h3>What trips you up</h3>" + list(S.trips) + "</div></div>");
      out.push('<div class="blk"><h3>In a conversation</h3>' + BPK.answers([["How you open", r.parts.open], ["How you ask for the business", r.parts.ask], ["How you follow up", r.parts.follow]], esc) + "</div>");
      out.push('<div class="blk"><h3>When your pipeline gets thin</h3><p>' + esc(r.parts.thin) + "</p></div>");
      out.push('<div class="move blk"><h3>One move for this week</h3><p>' + esc(S.move) + "</p></div>");
    }
    if (r.leans.length) out.push('<div class="blk"><h3>Where you lean a different way</h3>' + list(r.leans.map(function (l) { return l.text; })) + "</div>");
    if (r.pressure || r.missed) out.push('<div class="blk"><h3>Under pressure and when you miss</h3>' + (r.pressure ? "<p>" + esc(r.pressure) + "</p>" : "") + (r.missed ? "<p>" + esc(r.missed) + "</p>" : "") + "</div>");
    var items = BPS.insights(a, plan);
    out.push('</section><section class="sec person">');
    if (items.length) {
      out.push("<h2>What your answers say together</h2>" + items.map(function (x) {
        return '<div class="say blk"><h3>' + esc(x.title) + "</h3><p>" + esc(x.text) + "</p></div>";
      }).join("") + '<p class="help stay">' + esc(BPS.INSIGHTS_NOTE) + "</p>");
    }
    if (r.manager) {
      out.push('<div class="coach blk"><h2>How to work with ' + esc(BPS.first(a.name) || "them") + '</h2><p>Your manager and Brooks see this same note.</p>' +
        BPK.answers([["How to praise", r.manager.praise], ["How to push", r.manager.push], ["What to check each week", r.manager.check]], esc) + "</div>");
    }
    return out.join("") + "</section>";
  }

  return { esc: esc, left: left, countText: countText, quizHtml: quizHtml, personHtml: personHtml };
});
