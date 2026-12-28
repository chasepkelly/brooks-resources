/* Business plan test page: the sales style quiz (20 questions) and every written read for it. Words only, no scoring and no screen code. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BPSC = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var STYLE_KEYS = ["D", "C", "S", "T"]; // Driver, Connector, Steady, Detail

  // Six areas of a loan officer's day. phrase finishes "when it comes to ...".
  var AREAS = [
    { id: "prospect", label: "How I prospect", phrase: "prospecting" },
    { id: "talk", label: "How I run a conversation and ask for the business", phrase: "running the conversation" },
    { id: "follow", label: "How I follow up and stay organized", phrase: "follow up" },
    { id: "pressure", label: "What I do under pressure or when the pipeline is thin", phrase: "pressure and thin weeks" },
    { id: "week", label: "How I plan my week and handle interruptions", phrase: "planning your week" },
    { id: "coach", label: "How I like to be coached and recognized", phrase: "being coached" }
  ];

  // Authored in the order Driver, Connector, Steady, Detail. build() below sets the on-screen order.
  // feeds: "pressure" and "miss" questions also feed the "Under pressure" and "When I miss" lines.
  var RAW = [
    ["prospect", "My best way to find new business is to:", ["set a number and call until I hit it", "show up where people gather and talk", "stay in touch with people who already trust me", "pick the best targets and work that list"]],
    ["prospect", "Before a block of prospecting calls, I usually:", ["start dialing right away", "think about who I am excited to reach", "open my usual list and begin the same way", "check my notes on each person first"]],
    ["prospect", "For someone I want as a referral partner, I first:", ["call and say what I can do for them", "find a way to meet face to face", "ask someone we both know to introduce us", "learn about their business before I reach out"]],
    ["prospect", "When my call list runs short, I:", ["add fifty names and keep moving", "ask people I meet who else to call", "go back to the people I know best", "rebuild the list around likely referrers"]],

    ["talk", "On a first call with a referral source, I mostly:", ["get to what I offer and what I need", "find common ground and enjoy the talk", "listen for what they need before I say much", "explain how I work and what to count on"]],
    ["talk", "When it is time to ask for the business, I:", ["ask directly, early in the conversation", "ask once we have built some warmth", "wait for a sign they are ready", "ask after I have covered their questions"]],
    ["talk", "When someone says they already have a lender, I:", ["ask what it would take to earn a shot", "stay friendly and keep the door open", "thank them and stay in touch for later", "ask what matters most to them, then show how I compare"]],
    ["talk", "I feel most like myself on a call when:", ["it is quick and moving toward a decision", "the talk is easy and the laughs come", "the other person is relaxed and at ease", "I know the answer to every question asked"]],

    ["follow", "After a good first conversation, I:", ["set the next step before we hang up", "send a friendly note the same day", "check in again after a few days", "log my notes and send what I promised"]],
    ["follow", "My follow up works best when it is:", ["short, direct and on a schedule", "personal and a little fun", "regular and low pressure", "complete and tracked in one place"]],
    ["follow", "To remember who I owe a call, I:", ["keep a short list of the hottest ones", "follow my gut on who needs to hear from me", "repeat the same routine every week", "keep detailed notes in my system"]],

    ["pressure", "When the pipeline gets thin, I first:", ["pick up the phone and push harder", "reach out to more people and lean on friends", "go back to my steady partners and clients", "study where deals stalled and fix that"], null],
    ["pressure", "When the pressure is on, I:", ["move fast and want answers now", "talk it through with whoever is nearby", "get quiet and keep to myself", "go deep on what is wrong"], "pressure"],
    ["pressure", "When I miss my numbers for a week, I:", ["push harder the next week", "talk it over with someone", "keep it to myself and carry on", "go back over what went wrong"], "miss"],

    ["week", "My calendar for the week looks:", ["packed, and I adjust as I go", "open, so I can go where people are", "about the same every week", "planned by the hour ahead of time"]],
    ["week", "When a file fire drill hits during call time, I:", ["handle it fast and get back to calling", "get the people involved on the phone and sort it out", "finish what is in front of me first", "decide what is truly urgent before I move"]],
    ["week", "I plan my next week:", ["Monday morning, in a few minutes", "as the week unfolds, around people", "Friday, the same way each time", "ahead of time, in detail"]],

    ["coach", "My check-in with my manager works best when it is:", ["short, with my numbers and the next target", "a real conversation with some energy", "regular and predictable", "prepared, with a clear agenda"]],
    ["coach", "I feel most recognized when:", ["my results are up on the board", "someone praises me in front of the team", "my manager notices how reliable I am", "someone notices the quality of my work"]],
    ["coach", "When I need to change how I work, I want:", ["a clear target and room to run", "someone to try it with me", "small steps and time to settle in", "the reasons, the plan and the details"]]
  ];

  // Each answer stores its style explicitly: { s: "C", t: "text" }. Question i starts with style i % 4, so each
  // style is first exactly 5 times in 20 and sits in every position 5 times. The array order is the on-screen order.
  function build(raw) {
    return raw.map(function (r, i) {
      var shift = i % 4;
      var answers = STYLE_KEYS.map(function (k, j) {
        return { s: k, t: r[2][j] };
      });
      answers = answers.slice(shift).concat(answers.slice(0, shift));
      return { i: i, area: r[0], stem: r[1], answers: answers, feeds: r[3] || null };
    });
  }
  var QUESTIONS = build(RAW);

  var STYLES = {
    D: {
      name: "Driver",
      line: "You move fast, make the call and go for the close.",
      great: ["You decide quickly and ask for the business without a long wind up.", "You pick up the phone without needing a push.", "A number to beat brings out your best."],
      trips: ["The second and third follow up can get skipped once the next deal shows up.", "Speed can run past the details in a file or the pace of the person across from you.", "A slow partner, processor or borrower can wear down your patience."],
      sell: {
        open: "You open by getting to what you can do for them and what you need to know.",
        ask: "You ask early and plainly, often before the other person expected it.",
        follow: "You set the next step before you hang up, and the later touches are where it can slip."
      },
      thin: "You go to the phone and push, which works when the calls go to the right people. If the week is only more of the same calls, stop on Wednesday and pick the ten people most likely to say yes.",
      move: "Put a fixed follow up block on the calendar every week and work it before you chase anything new.",
      stick: "For a Driver, a daily number on a scoreboard usually makes a jump like this stick.",
      manager: {
        praise: "Name the number they beat, in front of the team. Keep it short.",
        push: "Set a clear target and a date, then step back and let them run.",
        check: "Whether the second and third follow ups happened, not only the new calls."
      },
      pressure: "Watch for it with the people who send you business and with your processor."
    },
    C: {
      name: "Connector",
      line: "You win on relationships and energy.",
      great: ["People like you quickly and remember you.", "Lunches, events and face to face are where you shine.", "You read a room and find common ground fast."],
      trips: ["A good conversation can feel like progress when nobody asked for the business.", "Follow up can fade when the next person to meet shows up.", "Notes and paperwork can lag behind the conversations."],
      sell: {
        open: "You open with the person: what you share and what they care about.",
        ask: "You ask once the warmth is there, and sometimes the moment passes first.",
        follow: "You send a friendly note the same day, and the later touches depend on how full your calendar is."
      },
      thin: "You reach out to more people and lean on friendships, which fills the calendar. Check that each conversation includes a clear ask, and pick three people this week to ask for a specific referral.",
      move: "Log every conversation the same day, and end each one by asking for the business or a next step.",
      stick: "For a Connector, calling alongside someone else usually makes a jump like this stick.",
      manager: {
        praise: "Recognize them in front of the team, then go over the numbers.",
        push: "Start with the numbers and the story behind them, then agree on one follow up to finish.",
        check: "Whether each conversation this week ended with an ask and a logged next step."
      },
      pressure: "Make sure some of that talking is with new people, not only the ones who already like you."
    },
    S: {
      name: "Steady",
      line: "You are the one people count on.",
      great: ["People you serve stay with you for years.", "You are calm, patient and consistent week after week.", "Partners and clients trust you to do what you said."],
      trips: ["The people you know can get your time before anyone new does.", "Asking can feel awkward, so the ask can wait.", "A sudden change of plan costs you more than it costs others."],
      sell: {
        open: "You open by listening for what the other person needs.",
        ask: "You wait for a sign they are ready, which can mean the ask never comes.",
        follow: "You check in on a steady rhythm, and people notice and value it."
      },
      thin: "You go back to the partners and clients who already trust you, which is a good base. Add a set number of new people each week so that base keeps growing.",
      move: "Put a set number of new people on the calendar every week, and call them before your regulars.",
      stick: "For a Steady, adding calls in small steps each week usually makes a jump like this stick.",
      manager: {
        praise: "Say it privately and say it often. Name the reliability you see.",
        push: "Give small weekly steps and warn them before the plan changes.",
        check: "Whether the new people got called before the regulars, and whether they raised a concern early."
      },
      pressure: "Tell your manager early, so help shows up before the week is gone."
    },
    T: {
      name: "Detail",
      line: "You get it right.",
      great: ["You know the guidelines cold and your files are clean.", "Partners trust your answers because they hold up.", "You prepare, so you are rarely caught off guard."],
      trips: ["Preparing can push the start of the calls back.", "A plan or script can wait for perfect before it gets used.", "A file or call that went wrong can stay with you longer than it needs to."],
      sell: {
        open: "You open by learning about them, then walk them through how you work.",
        ask: "You ask after you have answered every question, which can be later than it needs to be.",
        follow: "You send exactly what you promised, logged and on time."
      },
      thin: "You study where deals stalled and fix the process, which helps as long as the calls still happen while you study. Set the call start time first, then do the review after.",
      move: "Start the calls at a set time, ready or not, and do the prep the night before.",
      stick: "For a Detail, a set start time and a call list ready the night before usually make a jump like this stick.",
      manager: {
        praise: "Recognize the quality of the work and name the specific thing done well.",
        push: "Give the plan, the script and the reason behind it, and agree on a start time.",
        check: "Whether calls started on time and whether prep stayed out of the call block."
      },
      pressure: "Point it at the plan, not at yourself or your team."
    }
  };

  // How the second style colors the first. Key is primary then secondary. One sentence each.
  var PAIRS = {
    DC: "The Connector side helps you win people over on the way to the close, so watch that a good talk is not counted as a done deal.",
    DS: "The Steady side makes you patient with long term partners, so decide on purpose each week whether it needs a push or a steady hand.",
    DT: "The Detail side makes your push precise, so your closes come fast and your files hold up, as long as you stay patient with people who move slower.",
    CD: "The Driver side gives your warmth a point, so you ask for the business sooner than most Connectors, and the habit to hold is asking when the talk gets comfortable.",
    CS: "The Steady side makes your friendships last, so people trust you, and the risk is staying in comfortable conversations instead of starting new ones.",
    CT: "The Detail side backs up your warmth with answers that hold up, and the habit to watch is waiting for a perfect answer before you reach out.",
    SD: "The Driver side gives your steadiness an edge, so use it to ask and to call new people, not only to fix problems that already arrived.",
    SC: "The Connector side makes your steadiness warm, so people enjoy working with you, and the next step is letting that warmth reach people you have not met.",
    ST: "The Detail side adds care to your reliability, so you do what you said and do it right, and the risk is staying with what is familiar and prepared.",
    TD: "The Driver side keeps your preparation from taking over, so lean on it to start the calls on time, not only to finish the file.",
    TC: "The Connector side makes your accuracy easy to hear, so people listen, and the habit to watch is waiting for every answer before you talk to someone new.",
    TS: "The Steady side makes your care patient and consistent, so you are a safe pair of hands, and the risk is a careful plan with comfortable calls."
  };

  var FLAT = {
    title: "No strong lean.",
    text: "Your answers were spread across all four styles. That is common, and it often means you adjust to the person and the moment instead of leaning on one habit. The cost is that no single habit carries you on a hard week, so it helps to choose one on purpose.",
    question: "When a week goes well, which of your habits was doing the work, and which one do you reach for when it does not?",
    manager: {
      praise: "Ask how they like to be recognized.",
      push: "Ask what kind of push helps them most.",
      check: "Ask which habit carried the week and which one they would change."
    }
  };

  // A pattern between a blocker a person picked and their style. Only combinations that are recognizable are listed.
  // q is the one question to sit with. A blocker or style with no entry stays silent.
  var BLOCKER_NOTES = {
    files: { name: "getting pulled into files and fire drills", q: "What could you hand off so the call block stays whole?",
      D: "Drivers are quick to jump in and fix a stuck file, so the call block is the first thing to go.",
      C: "Connectors want to help the person in front of them, and helping feels like progress, so the call block is the first thing to go.",
      S: "Steady people take care of the person in front of them first, so the calls wait.",
      T: "Detail people want the file right, so a file can take more time than it needs." },
    empty: { name: "prospecting only when the pipeline is empty", q: "What would it take to make the calls the same size in a busy month?",
      D: "Many Drivers run on urgency, and a full pipeline takes the urgency away.",
      C: "Connectors feel their energy rise around people, and when the calendar is full the calls can start to feel optional.",
      S: "When the regulars keep you busy, prospecting can feel like it can wait.",
      T: "When things look fine, there is usually something left to prepare first." },
    nolist: { name: "not having a clear list of who to call", q: "Who are ten people you could write down today?",
      S: "Steady people reach for who they already know, so the list of new names is the part that gets left out.",
      T: "For a Detail, a list can feel not ready until it is complete, and a rough list of ten names beats a perfect one that starts next week." },
    bother: { name: "not wanting to bother people", q: "What is one useful thing you could lead with?",
      S: "Steady people care about not imposing, and leading with something useful for them often makes the call feel easier.",
      T: "Detail people want to be sure a call is worth the other person's time, and one useful fact in the first sentence settles that." },
    words: { name: "not being sure what to say", q: "What is the one script you would try first?",
      S: "Steady people want to sound right with someone new, and a short script takes the guessing out.",
      T: "Detail people want the right words before they dial, so one script used for 30 days gives you a start." },
    inbox: { name: "a morning that goes to email and texts", q: "What would a morning look like with the call block first?",
      C: "Connectors can feel that messages are conversations, so answering them feels like the job.",
      T: "Detail people want every message answered fully and right, which can fill a morning." },
    nobody: { name: "having nobody checking in", q: "Who could you send your numbers to this Friday?",
      D: "Drivers often want a scoreboard someone reads, so sending your numbers each Friday can give you that.",
      S: "Steady people do well with regular check-ins, so a standing weekly time is worth asking for.",
      C: "Connectors do better with company, so a calling partner may help as much as a manager does." }
  };

  // Used when the quiz shows no lean, so the "what makes it stick" line never invents a style.
  var STICK_ANY = "A jump like this usually sticks when the calls have a set time and someone you send your numbers to.";

  var NONE = "No quiz answers yet.";
  var INSIGHTS_NOTE = "This is a read from your own answers, to think with. It is not a test of ability.";
  var BASIS = "Based on {n} quick answers. It describes habits, not who you are.";

  return {
    STYLE_KEYS: STYLE_KEYS,
    AREAS: AREAS,
    QUESTIONS: QUESTIONS,
    STYLES: STYLES,
    PAIRS: PAIRS,
    FLAT: FLAT,
    BLOCKER_NOTES: BLOCKER_NOTES,
    STICK_ANY: STICK_ANY,
    NONE: NONE,
    INSIGHTS_NOTE: INSIGHTS_NOTE,
    BASIS: BASIS
  };
});
