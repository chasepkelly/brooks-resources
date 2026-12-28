/* Business plan test page: the "Looking back at 2026" part of the plan and its text copy.
   h holds the page's own helpers: esc, fmt, vol, filled, one (one line of text) and funnel (the funnel line). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./plan-logic.js"));
  else root.BPK = factory(root.BP);
})(typeof self !== "undefined" ? self : this, function (BP) {
  "use strict";

  // The A and B partner counts as one sentence, or "" when they do not apply.
  function partnerLine(a, src, plan) {
    var has = src && src.ab && !plan.isNew && (String(a.aRealtors || "").trim() !== "" || String(a.bRealtors || "").trim() !== "");
    return has ?src.partners + ": " + (a.aRealtors || 0) + " A and " + (a.bRealtors || 0) + " B today." : "";
  }

  // [label, answer] pairs in the order the plan shows them. A new loan officer has none of these.
  function pairs(a, plan, h) {
    if (plan.isNew) return [];
    return [
      ["Past clients who came back or referred someone", a.pastClients], ["Hours a week on revenue generating activity", a.hours],
      ["Lead sources that worked best", a.leadSources], ["Liked most", a.likedMost], ["Liked least", a.likedLeast],
      ["What held me back in 2026", a.whyShort], ["What I will do differently", a.differently]
    ].filter(function (x) { return h.filled(x[1]); });
  }

  function lookHtml(a, plan, h) {
    if (plan.isNew) return "";
    var e = h.esc;
    return '<section class="sec blk"><h2>Looking back at 2026</h2><div class="scroll"><table><thead><tr><th>Funded</th><th>2025</th><th>2026</th></tr></thead><tbody>' +
      "<tr><td>Units</td><td>" + h.fmt(BP.num(a.units2025)) + "</td><td>" + h.fmt(plan.units26) + "</td></tr>" +
      "<tr><td>Volume</td><td>" + h.vol(BP.money(a.volume2025)) + "</td><td>" + h.vol(plan.vol26) + "</td></tr></tbody></table></div>" +
      pairs(a, plan, h).map(function (x) { return '<p class="kv"><b>' + x[0] + ":</b> " + e(x[1]) + "</p>"; }).join("") + "</section>";
  }

  function lookText(a, plan, src, h) {
    if (plan.isNew) return [];
    var out = ["", "LOOKING BACK AT 2026", "Units funded: 2025 " + h.fmt(BP.num(a.units2025)) + ", 2026 " + h.fmt(plan.units26),
      "Volume funded: 2025 " + h.vol(BP.money(a.volume2025)) + ", 2026 " + h.vol(plan.vol26)];
    if (h.funnel(a)) out.push("2026 funnel: " + h.funnel(a));
    if (partnerLine(a, src, plan)) out.push(partnerLine(a, src, plan));
    pairs(a, plan, h).forEach(function (x) { out.push(x[0] + ": " + h.one(x[1])); });
    return out;
  }

  // The optional answers the page shows under "My answers", for the text copy.
  function notesText(a, h) {
    var out = [];
    [["Perfect work week", a.perfectWeek], ["Biggest opportunity", a.opportunity], ["I will stop", a.stopDoing]].forEach(function (x) {
      if (h.filled(x[1])) out.push(x[0] + ": " + h.one(x[1]));
    });
    return out.length ? [""].concat(out) : out;
  }

  return { partnerLine: partnerLine, lookHtml: lookHtml, lookText: lookText, notesText: notesText };
});
