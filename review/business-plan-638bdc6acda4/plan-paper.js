/* Business plan test page: the two paper pieces. trackerPdf() writes a one page fillable PDF for the week,
   worksheetHtml() draws every question with room to write. No screen code, so node can test it. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BPP = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];

  // The rows match the Friday check-in: great calls first, then the other activities, then results.
  function trackerRows(plan, leadsLabel) {
    var rows = plan.rows.map(function (r) { return { key: r.key, label: r.label, goal: r.week }; });
    if (plan.teamCalls > 0) rows.splice(1, 0, { key: "team", label: "Team calls", goal: plan.teamCalls });
    return rows.concat([
      { key: "leads", label: leadsLabel.charAt(0).toUpperCase() + leadsLabel.slice(1), goal: plan.leadsWeek },
      { key: "pulls", label: "Credit pulls", goal: "" },
      { key: "funded", label: "Loans funded", goal: plan.loans ? plan.loans + " / year" : "" }
    ]);
  }

  // The built in PDF fonts only hold Latin letters. Curly quotes become straight ones; anything else unknown prints as "?".
  function pdfText(s) {
    return String(s == null ? "" : s).normalize("NFC").replace(/[\u2018\u2019]/g, "'").replace(/[\u201C\u201D]/g, '"')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, "?").replace(/([\\()])/g, "\\$1");
  }

  // Returns the file as a string with one character per byte.
  function trackerPdf(o) {
    var rows = trackerRows(o.plan, o.leadsLabel), draw = [], fields = [];
    function text(x, y, size, s, bold) { draw.push("BT /" + (bold ? "HeBo" : "Helv") + " " + size + " Tf " + x + " " + y + " Td (" + pdfText(s) + ") Tj ET"); }
    function box(name, tip, x, y, w, h, many) {
      fields.push("<</Type/Annot/Subtype/Widget/FT/Tx/T(" + pdfText(name) + ")/TU(" + pdfText(tip) + ")/Rect[" + [x, y, x + w, y + h].join(" ") + "]/F 4/Ff " + (many ? 4096 : 0) +
        "/Q " + (many ? 0 : 1) + "/DA(/Helv " + (many ? 10 : 11) + " Tf 0 g)/MK<</BC[.6 .65 .72]/BG[1 1 1]>>/BS<</W 1/S/S>>/P 3 0 R>>");
    }
    draw.push("0 .067 .247 rg");
    text(40, 742, 20, "My week: 2027 tracker", true);
    text(40, 724, 11, String(o.name || "").slice(0, 60));
    text(392, 742, 11, "Week of", true); box("week_of", "Week of", 442, 734, 130, 22);
    text(40, 698, 11, "Calls first. Hit the great calls number before you work on the rest.", true);
    var X = { goal: 158, day: 218, total: 443, ytd: 510 }, y = 672;
    text(40, y, 9, "Activity", true); text(X.goal, y, 9, "Weekly goal", true);
    DAYS.forEach(function (d, i) { text(X.day + i * 45 + 10, y, 9, d, true); });
    text(X.total, y, 9, "Week total", true); text(X.ytd, y, 9, "Year so far", true);
    rows.forEach(function (r, n) {
      y -= 32;
      var top = n === 0;
      if (top) draw.push(".9 .93 .98 rg 34 " + (y - 6) + " 544 32 re f 0 .067 .247 rg");
      text(40, y + 6, 11, r.label, top); text(X.goal, y + 6, 11, String(r.goal), true);
      DAYS.forEach(function (d, i) { box(r.key + "_" + d.toLowerCase(), r.label + ", " + d, X.day + i * 45, y - 1, 41, 22); });
      box(r.key + "_total", r.label + ", week total", X.total, y - 1, 62, 22);
      box(r.key + "_ytd", r.label + ", year so far", X.ytd, y - 1, 62, 22);
    });
    [["win", "1 professional win from this week"], ["question", "1 question about prospecting, sales or scripting"], ["struggle", "1 struggle"]].forEach(function (q) {
      y -= 30; text(40, y, 11, q[1], true);
      y -= 48; box(q[0], q[1], 40, y, 532, 42, true);
    });
    text(40, 36, 9, "Great call: talking real estate, asking for business, or getting a lead. A voicemail or a text does not count.");

    var stream = draw.join("\n"), refs = fields.map(function (f, i) { return 7 + i + " 0 R"; }).join(" ");
    var fonts = "<</Font<</Helv 5 0 R/HeBo 6 0 R>>>>";
    var objs = [
      "<</Type/Catalog/Pages 2 0 R/AcroForm<</Fields[" + refs + "]/NeedAppearances true/DR" + fonts + "/DA(/Helv 11 Tf 0 g)>>>>",
      "<</Type/Pages/Kids[3 0 R]/Count 1>>",
      "<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources" + fonts + "/Contents 4 0 R/Annots[" + refs + "]>>",
      "<</Length " + stream.length + ">>stream\n" + stream + "\nendstream",
      "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>",
      "<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>"
    ].concat(fields);
    var out = "%PDF-1.5\n", at = objs.map(function (b, i) { var p = out.length; out += i + 1 + " 0 obj\n" + b + "\nendobj\n"; return p; }), xref = out.length;
    return out + "xref\n0 " + (objs.length + 1) + "\n0000000000 65535 f \n" + at.map(function (p) { return String(p).padStart(10, "0") + " 00000 n \n"; }).join("") +
      "trailer\n<</Size " + (objs.length + 1) + "/Root 1 0 R>>\nstartxref\n" + xref + "\n%%EOF\n";
  }
  function bytes(s) { return Uint8Array.from(s, function (c) { return c.charCodeAt(0); }); }

  // o: { esc, steps: [{ title, items, style, block }], questions, blockers, days, themes }
  function worksheetHtml(o) {
    var esc = o.esc;
    function line(n) { return new Array((n || 1) + 1).join('<i class="wl"></i>'); }
    function picks(arr) { return '<ul class="wpick">' + arr.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"; }
    function field(f) {
      if (f.type === "check") return '<div class="wq">' + picks([f.label]) + "</div>";
      return '<div class="wq"><b>' + esc(f.label) + "</b>" + (f.req === false ? " (optional)" : "") + (f.help ? '<p class="help">' + esc(f.help) + "</p>" : "") +
        (f.type === "radio" ? picks(f.opts.map(function (x) { return x[1]; })) : line(f.type === "area" ? 3 : 1)) + "</div>";
    }
    function item(it) {
      if (it.live) return "";
      if (it.note) return "<p>" + it.note + "</p>"; // our own words, never typed text
      if (it.head) return "<h3>" + esc(it.head) + "</h3>";
      if (it.calls) return '<div class="wq"><h3>Your call blocks</h3><p class="help">Themes: ' + esc(o.themes.join(", ")) + ', or your own.</p><table class="days"><thead><tr><th>Day</th><th>From</th><th>To</th><th>Theme</th></tr></thead><tbody>' +
        o.days.map(function (d) { return "<tr><td>" + d + "</td><td></td><td></td><td></td></tr>"; }).join("") + "</tbody></table></div>";
      if (it.more) return it.items.map(item).join("");
      if (it.group) return '<div class="wg"><h3>' + esc(it.label) + "</h3>" + (it.help ? '<p class="help">' + esc(it.help) + "</p>" : "") + '<div class="wrow">' + it.fields.map(field).join("") + "</div></div>";
      return field(it);
    }
    return '<div class="doc paper"><div class="dochead"><h1>2027 Business Plan worksheet</h1></div><p>Work on paper first. Then type your answers into the page, so it can do the math and build your plan.</p>' +
      o.steps.map(function (st, i) {
        var body = st.style ? o.questions.map(function (q) { return '<div class="wq"><b>' + (q.i + 1) + ". " + esc(q.stem) + "</b>" + picks(q.answers.map(function (x) { return x.t; })) + "</div>"; }).join("")
          : st.block ? '<div class="wq"><b>What keeps you from doing the things you know you need to do? Pick up to 3.</b>' + picks(o.blockers.map(function (b) { return b.text; })) + "</div>" +
            [1, 2, 3].map(function (n) { return field({ label: "When pick " + n + " happens, I will:", type: "area", req: n === 1 }); }).join("") + field({ label: "In your own words: what gets in the way?", type: "area", req: false })
          : st.items.map(item).join("");
        return '<section class="sec"><h2>' + (i + 1) + ". " + esc(st.title) + "</h2>" + (st.skip ? '<p class="help">' + esc(st.skip) + "</p>" : "") + body + "</section>";
      }).join("") + "</div>";
  }

  return { trackerRows: trackerRows, trackerPdf: trackerPdf, bytes: bytes, worksheetHtml: worksheetHtml };
});
