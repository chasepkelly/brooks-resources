/* Business plan test page: the words and the example data. No screen code, so node can read it. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BPC = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Where most of a loan officer's loans come from. It sets the wording of the questions and the plan.
  var SOURCES = {
    realtors: { choice: "Realtors", partners: "Realtors", leads: "referred leads", who: "realtors", ab: true },
    builders: { choice: "Builders", partners: "Builders", leads: "referred leads", who: "builders", ab: true },
    past: { choice: "Past clients and people I know", partners: "Past clients", leads: "leads", who: "past clients", ab: false },
    online: { choice: "Online or bought leads", partners: "Leads", leads: "leads", who: "online leads", ab: false },
    partners: { choice: "Other partners (financial planners, CPAs, attorneys)", partners: "Partners", leads: "referred leads", who: "partners", ab: true }
  };
  var SOURCE_KEYS = ["realtors", "builders", "past", "online", "partners"];

  var GREAT_CALL_TAIL = "talking real estate, asking for business, or getting a lead. A voicemail or a text does not count.";

  // fix is the grey example inside the "When this happens, I will:" box.
  var BLOCKERS = [
    { k: "files", text: "I get pulled into files and fire drills", fix: "Protect the call block. Files wait until it is done." },
    { k: "empty", text: "I only prospect when my pipeline is empty", fix: "Same calls every week, busy or not." },
    { k: "nolist", text: "I do not have a clear list of who to call", fix: "Build next week's call list every Friday afternoon." },
    { k: "bother", text: "I do not want to bother people", fix: "Lead with something useful for them, then ask." },
    { k: "words", text: "I am not sure what to say", fix: "Use one script for 30 days and bring my scripting question to my manager." },
    { k: "inbox", text: "My morning goes to email and texts", fix: "No inbox until the call block is done." },
    { k: "nobody", text: "I do better when someone is checking in", fix: "Send my manager my numbers every Friday." },
    { k: "worn", text: "I am worn out, or things outside work are heavy", fix: "Tell your manager. Shrink the plan before you drop it." }
  ];

  var SAM = {
    name: "Sam Carter", workEmail: "sam.carter@example.com", managerName: "Pat Morgan", managerEmail: "pat.morgan@example.com", optIn: true,
    source: "realtors", tenure: "full",
    units2026: "48", volume2026: "16.8 million", units2025: "41", volume2025: "13.9 million",
    fLeads: "240", fApps: "120", fPre: "84", fFunded: "48", aRealtors: "4", bRealtors: "9", pastClients: "14",
    honest_v2v: "25", honest_f2f: "2", honest_bb: "1", honest_social: "1", honest_events: "0.5", hours: "12",
    leadSources: "Realtor referrals and past clients. Online leads cost me the most time for the fewest closings.",
    likedMost: "Helping first-time buyers, and working with the realtors who call me first.",
    likedLeast: "Chasing rate shoppers, and how uneven my months were.",
    whyShort: "I prospected only when the pipeline was empty.",
    differently: "Make the same calls every week, busy or not.",
    incomeGoal: "200,000", avgLoan: "350,000", bps: "100",
    opportunity: "New construction on the north side. Two builders have no preferred lender.",
    perfectWeek: "Calls done by 10:30. Two lunches with realtors. Files in the afternoon. Done by 6.",
    commit_v2v: "50", commit_f2f: "5", commit_bb: "2", commit_social: "3", commit_events: "1",
    blocks: [
      { day: "mo", on: true, start: "10:00", end: "12:00", theme: "A Realtors", other: "" },
      { day: "tu", on: true, start: "10:00", end: "12:00", theme: "B Realtors", other: "" },
      { day: "we", on: true, start: "10:00", end: "12:00", theme: "New Realtors", other: "" },
      { day: "th", on: true, start: "10:00", end: "12:00", theme: "Past clients", other: "" },
      { day: "fr", on: true, start: "10:00", end: "12:00", theme: "Follow-ups", other: "" }
    ],
    trigger: "After my Monday huddle, I make my first 10 calls",
    dailyNN: "10 Voice to Voice calls before I open email.\nEvery new lead called back within the hour.\nTomorrow's call list written before I leave.",
    weeklyNN: "5 Face to Face meetings.\nMy numbers sent to my manager every Friday.\nOne hour on Monday to plan the week.",
    stopDoing: "Chasing rate shoppers from online leads, and working files after 6 pm that my processor can handle.",
    p1_what: "Grow from 4 A Realtors to 8", p1_done: "8 realtors have each sent 4 closings", p1_by: "2027-12-31",
    p2_what: "Add 10 realtors to my active prospect list", p2_done: "All 10 have had a Face to Face", p2_by: "2027-03-31",
    p3_what: "Call every past client twice", p3_done: "All 212 have two logged calls", p3_by: "2027-11-30",
    support: "A faster answer on condo approvals, and one joint realtor event a quarter.",
    style: "CDCCCDCDTTCDDDSCDCCD".split(""), blockers: ["empty", "files"],
    bfix_empty: "Make the same calls every week, busy or not.",
    bfix_files: "Finish my call block first. Files wait until it is done.",
    blockerOwn: "When a file blows up I drop everything, and the calls are the first thing to go."
  };
  var SAM_WEEK = { v2v: "46", f2f: "5", bb: "1", social: "3", events: "1", leads: "5", pulls: "3", funded: "1",
    win: "Got my first referral from the north side builder's sales rep.",
    question: "What do I say when a realtor tells me they already have a lender?",
    struggle: "Lost two mornings to a condo file and skipped my call block." };

  return {
    SOURCES: SOURCES,
    SOURCE_KEYS: SOURCE_KEYS,
    GREAT_CALL_TAIL: GREAT_CALL_TAIL,
    BLOCKERS: BLOCKERS,
    SAM: SAM,
    SAM_WEEK: SAM_WEEK
  };
});
