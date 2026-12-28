/* Business plan test page: the words and the example data. No screen code, so node can read it. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BPC = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Where most of a loan officer's loans come from. It sets the wording of the questions and the plan.
  var SOURCES = {
    realtors: { choice: "Realtors", partners: "Realtors", leads: "referred leads", names: "The first 10 realtors you will call", who: "realtors", ab: true },
    builders: { choice: "Builders", partners: "Builders", leads: "referred leads", names: "The first 10 builders or site agents you will call", who: "builders", ab: true },
    past: { choice: "Past clients and people I know", partners: "Past clients", leads: "leads", names: "The first 10 past clients or people you know you will call", who: "past clients", ab: false },
    online: { choice: "Online or bought leads", partners: "Leads", leads: "leads", names: "The first 10 leads or partners you will call", who: "online leads", ab: false },
    partners: { choice: "Other partners (financial planners, CPAs, attorneys)", partners: "Partners", leads: "referred leads", names: "The first 10 partners you will call", who: "partners", ab: true }
  };
  var SOURCE_KEYS = ["realtors", "builders", "past", "online", "partners"];

  var GREAT_CALL_TAIL = "talking real estate, asking for business, or getting a lead. A voicemail or a text does not count.";

  // Options are listed in the order Driver, Connector, Steady, Detail. The page rotates them so the pattern does not show.
  var STYLE_Q = [
    ["When a deal gets stuck, I first:", ["push for a decision", "pick up the phone and talk it through", "stay calm and work the steps", "dig into the file to find the cause"]],
    ["A great day is:", ["closing something", "meeting new people", "taking care of my regulars", "getting everything in order"]],
    ["The people who send me business would say I am:", ["direct", "fun", "dependable", "thorough"]],
    ["Prospecting calls:", ["I just make them", "I enjoy them once I start", "I would rather call people I know", "I want a plan and a script first"]],
    ["Under pressure I get:", ["impatient", "talkative", "quiet", "critical"]],
    ["What drives me most:", ["winning", "recognition", "stability and being appreciated", "getting it right"]],
    ["When I miss my numbers for the week, I:", ["push harder the next week", "talk it out with someone", "keep it to myself", "go back over what went wrong"]],
    ["My calendar is:", ["packed, and I move fast", "loose, I go where the day takes me", "about the same every week", "planned down to the hour"]],
    ["Meeting someone new who could send me business, I:", ["get to the point and ask for the business", "find what we have in common", "listen more than I talk", "walk them through how I work"]],
    ["The part of the job I put off:", ["paperwork and details", "follow-up after the first conversation", "calling people I do not know", "asking for the business before I feel ready"]],
    ["When someone tells me no, I:", ["move on to the next one", "take it personally, then bounce back", "avoid asking that person again", "want to know exactly why"]],
    ["I do my best work when:", ["there is a scoreboard and a deadline", "I am around people", "I have a routine and a steady team", "I have time to prepare"]]
  ];

  var STYLES = {
    D: { name: "Driver", line: "You move fast and go for the close.",
      strong: "Decisive. Asks for the business. Does not need a push to pick up the phone.",
      watch: "Can run past the details and past people. The second and third follow-up is where it slips.",
      move: "A fixed follow-up block every week, so speed does not skip the second and third touch.",
      coach: "Likes a scoreboard and a number to beat. Prefers short, direct updates. Works best when the challenge is set and there is room to run.",
      second: "Can move so fast that the second and third follow-up gets skipped." },
    C: { name: "Connector", line: "You win on relationships and energy.",
      strong: "People like you fast. Lunches, events and face to face are where you shine.",
      watch: "Starts strong, can skip the follow-up. A good conversation can feel like progress when nobody asked for the business.",
      move: "Log every conversation the same day, and ask for the business on every call.",
      coach: "Likes to start with the numbers, then the story. Responds to recognition in front of the team more than to a private push.",
      second: "Can take a good conversation for progress when nobody asked for the business." },
    S: { name: "Steady", line: "You are the one people count on.",
      strong: "Dependable and patient. Past clients and long-time partners stay with you.",
      watch: "Takes care of the people you already know before calling anyone new. Skips the ask if it might feel awkward.",
      move: "A set number of new people every week, on the calendar, before the regulars.",
      coach: "Prefers private check-ins, and often. Likes a routine and small weekly steps. Wants notice before the plan changes.",
      second: "Can stay with familiar people instead of calling new ones." },
    T: { name: "Detail", line: "You get it right.",
      strong: "Knows the guidelines cold. Clean files. The people who send you business trust your answers.",
      watch: "Prepares when it is time to call. Waits for the perfect plan or script before starting.",
      move: "Calls start at a set time, ready or not. Do the prep the night before.",
      coach: "Wants the plan, the script and the reason behind it. Works best with an agreed start time, so preparing does not push back the calls.",
      second: "Can keep preparing instead of starting the calls." }
  };
  // "Under pressure" is built from the person's own answers to questions 5 and 7, so it never says something they did not pick.
  var PRESSURE = {
    D: "You said you get impatient under pressure. Watch for it with the people who send you business and with your processor.",
    C: "You said you get talkative under pressure. Make sure the talking is with new people, not only the ones who already like you.",
    S: "You said you get quiet under pressure. Tell your manager early, so help shows up before the week is gone.",
    T: "You said you get critical under pressure. Point it at the plan, not at yourself or your team."
  };
  var MISSED = {
    D: "When you miss your numbers, you said you push harder the next week.",
    C: "When you miss your numbers, you said you talk it out with someone.",
    S: "When you miss your numbers, you said you keep it to yourself.",
    T: "When you miss your numbers, you said you go back over what went wrong."
  };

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
    name: "Sam Carter", managerName: "Pat Morgan", managerEmail: "pat.morgan@example.com", optIn: true,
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
    names: "Dana Whitfield\nMarcus Lee\nPriya Raman\nTom Becker\nElena Cruz\nHank Dolan\nSofia Park\nGus Tran\nRenee Abbott\nWill Okafor",
    blocks: [
      { days: ["tu", "th"], start: "08:30", end: "10:30", who: "realtors" },
      { days: ["we"], start: "08:30", end: "10:00", who: "past clients" }
    ],
    trigger: "After my Monday huddle, I make my first 10 calls",
    dailyNN: "10 Voice to Voice calls before I open email.\nEvery new lead called back within the hour.\nTomorrow's call list written before I leave.",
    weeklyNN: "5 Face to Face meetings.\nMy numbers sent to my manager every Friday.\nOne hour on Monday to plan the week.",
    stopDoing: "Chasing rate shoppers from online leads, and working files after 6 pm that my processor can handle.",
    p1_what: "Grow from 4 A Realtors to 8", p1_done: "8 realtors have each sent 4 closings", p1_by: "2027-12-31",
    p2_what: "Add 10 realtors to my active prospect list", p2_done: "All 10 have had a Face to Face", p2_by: "2027-03-31",
    p3_what: "Call every past client twice", p3_done: "All 212 have two logged calls", p3_by: "2027-11-30",
    support: "A faster answer on condo approvals, and one joint realtor event a quarter.",
    style: ["C", "D", "C", "C", "C", "C", "D", "S", "D", "C", "D", "T"], blockers: ["empty", "files"],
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
    STYLE_Q: STYLE_Q,
    STYLES: STYLES,
    PRESSURE: PRESSURE,
    MISSED: MISSED,
    BLOCKERS: BLOCKERS,
    SAM: SAM,
    SAM_WEEK: SAM_WEEK
  };
});
