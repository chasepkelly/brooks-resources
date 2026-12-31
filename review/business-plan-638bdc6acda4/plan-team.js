/* Business plan page: everything that talks to the server. Sign in, saving to the account, sending the plan,
   the weekly check-in, the dashboard and the team list. The server (business-plan function) decides who may see what.
   Answers always stay in this browser too, so nothing here can lose them when the server cannot be reached. */
(function (root) {
  "use strict";
  var API = "https://oznktsrggzrzjgzzhyxv.supabase.co/functions/v1/business-plan";
  var SKEY = "bp2027-session", DOMAIN = "@planethomelending.com";
  var X, session = null, me = null, linkToken = "", linkEmail = "", timer = 0, busy = false, seen = "", seq = 0, flash = "";
  try { session = localStorage.getItem(SKEY) || null; } catch (e) {}

  var WORDS = [["win", "1 professional win from this week", "Your win"], ["question", "1 question about prospecting, sales or scripting", "Your question"], ["struggle", "1 struggle", "Your struggle"]];

  function esc(s) { return X.esc(s); }
  function isPlanet(v) { return new RegExp("^[^@\\s]+" + DOMAIN.replace(/\./g, "\\.") + "$", "i").test(String(v || "").trim()); }
  function day(iso) { return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" }); }
  function weekName(iso) { return "Week of " + day(iso); }
  function shift(iso, days) { return new Date(Date.parse(iso + "T00:00:00Z") + days * 864e5).toISOString().slice(0, 10); }
  // The database hands keys back in its own order, so compare with the keys sorted.
  function sorted(v) {
    if (Array.isArray(v)) return v.map(sorted);
    return v && typeof v === "object" ? Object.keys(v).sort().map(function (k) { return [k, sorted(v[k])]; }) : v;
  }
  function same(a, b) { return JSON.stringify(sorted(a || {})) === JSON.stringify(sorted(b || {})); }
  // Has the person answered anything? A new plan already holds blank call blocks, a blank quiz and the sign in email.
  function answered(a) {
    return Object.keys(a || {}).some(function (k) {
      return k !== "blocks" && k !== "workEmail" && (Array.isArray(a[k]) ? a[k].some(Boolean) : a[k] === true || String(a[k] == null || a[k] === false ? "" : a[k]).trim() !== "");
    });
  }
  function sameTime(a, b) { return !!a && !!b && Date.parse(a) === Date.parse(b); }
  function el(id) { return document.getElementById(id); }

  function setSession(t) {
    session = t; if (!t) me = null;
    try { if (t) localStorage.setItem(SKEY, t); else localStorage.removeItem(SKEY); } catch (e) {}
    nav();
  }
  // Always resolves. {ok, status, ...answer}. status 0 means the server could not be reached.
  function call(action, body) {
    var h = { "Content-Type": "application/json" };
    if (session) h.Authorization = "Bearer " + session;
    var used = session;
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 45000);
    return fetch(API, { method: "POST", signal: stop.signal, headers: h, body: JSON.stringify(Object.assign({ action: action }, body || {})) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        clearTimeout(t);
        if (j.error === "session" && used === session) setSession(null);
        return Object.assign({}, j, { ok: r.ok, status: r.status });
      });
    }, function () { return { ok: false, status: 0, message: "Could not reach the server. Check your connection and try again. Your answers are still on this device." }; });
  }
  function sorry(r) { return r.message || "Something went wrong. Try again in a minute."; }

  // ---------- keeping the answers in the account ----------
  function status(t) { var s = el("saveState"); if (s) s.textContent = t; }
  function touch() {
    // Leaving a box fires "change" again with nothing new in it. Only a different answer counts.
    var S = X.S(), nowA = JSON.stringify(S.a);
    if (nowA === seen) return;
    seen = nowA; S.dirty = true; S.changed = true; X.save();
    if (!session || !S.owner) { if (S.owner) status("Saved on this device. Sign in again to save it to your account."); return; }
    status("Saving to your account...");
    clearTimeout(timer); timer = setTimeout(push, 1200);
  }
  // Another copy is in the account. If it is the same answers (a reply got lost on the way), carry on. True when the person has to choose.
  function clash(plan) {
    var S = X.S();
    if (!plan) return false;
    if (same(plan.draft, S.a)) { S.base = plan.draft_updated_at; X.save(); return false; }
    S.other = { a: plan.draft, at: plan.draft_updated_at }; X.save(); X.go("#choose");
    return true;
  }
  function push() {
    var S = X.S();
    if (!session || !S.owner || !S.dirty || S.sample) return Promise.resolve(true);
    if (busy) { clearTimeout(timer); timer = setTimeout(push, 800); return Promise.resolve(false); }
    busy = true;
    var copy = JSON.stringify(S.a);
    return call("save_draft", { answers: S.a, base: S.base || undefined }).then(function (r) {
      busy = false; S = X.S();
      if (r.ok) {
        S.base = r.savedAt;
        if (JSON.stringify(S.a) === copy) { S.dirty = false; status("Saved to your account."); }
        X.save();
        return true;
      }
      if (r.status === 409) { if (!clash(r.plan)) return push(); }
      else status("Saved on this device. " + (r.error === "session" ? "Sign in again to save it to your account." : r.status ? sorry(r) : "It will save to your account when the connection is back."));
      return false;
    });
  }
  function take(plan) {
    var S = X.S();
    if (answered(S.a) && !same(S.a, plan.draft)) X.backup();
    S.a = Object.assign({}, plan.draft); S.base = plan.draft_updated_at; S.dirty = false; S.changed = !!plan.submitted && !same(plan.draft, plan.submitted);
    S.started = answered(S.a); S.done = !!plan.submitted || X.ready(); S.step = 0;
    X.clean(); X.save(); seen = JSON.stringify(S.a);
  }
  // Decides which copy of the answers wins after signing in or opening the page. True when the person has to choose.
  function reconcile() {
    var S = X.S(), plan = me.plan, has = plan && answered(plan.draft), mine = answered(S.a);
    if (S.owner && S.owner !== me.email) { X.backup(); X.reset(); S = X.S(); mine = false; } // someone else's answers on a shared computer
    S.owner = me.email; S.sentAt = plan && plan.submitted_at || null;
    if (!S.a.workEmail) S.a.workEmail = me.email;
    X.save();
    if (!has) { S.base = plan ? plan.draft_updated_at : null; if (mine) { S.dirty = true; push(); } return false; }
    if (!mine || !S.dirty && S.base || same(S.a, plan.draft)) { if (!sameTime(S.base, plan.draft_updated_at) || !mine) take(plan); return false; }
    if (sameTime(S.base, plan.draft_updated_at)) { push(); return false; }
    S.other = { a: plan.draft, at: plan.draft_updated_at }; X.save();
    return true;
  }
  function load() {
    return call("me").then(function (r) { if (r.ok) { me = r; nav(); } return r; });
  }

  // ---------- the bar at the top ----------
  function nav() {
    var n = el("nav");
    if (!n) return;
    n.innerHTML = session
      ? '<a href="#dashboard">Dashboard</a>' + (me && (me.teamCount || me.everyone) ? '<a href="#team">' + (me.everyone ? "Everyone" : "My team") + "</a>" : "") + '<a class="wide" href="#signout">Sign out</a>'
      : '<a href="#signin">Sign in</a>';
  }

  // ---------- sign in ----------
  function signinView(message) {
    var S = X.S(), w = S.signin && Date.now() - S.signin.at < 18e5 ? S.signin : null;
    var note = message ? '<div class="errs" role="alert">' + esc(message) + "</div>" : "";
    if (linkToken && !linkEmail) {
      // Say whose account this opens, so a link passed on by someone else is easy to spot.
      var t = linkToken, n = seq;
      X.app.innerHTML = '<p class="lead">Checking your link...</p>';
      call("link_email", { token: t }).then(function (r) {
        if (n !== seq || t !== linkToken) return;
        if (r.ok && r.email) { linkEmail = r.email; signinView(); }
        else { linkToken = ""; signinView(r.ok ? "That link was already used or is too old. Ask for a new code." : sorry(r)); }
      });
    } else if (linkToken) {
      X.app.innerHTML = "<h1>Welcome</h1>" + note + '<p class="lead">You are signing in as <b>' + esc(linkEmail) + '</b>. If that is not you, close this page.</p><div class="btns"><button class="btn primary" data-act="t_link">Sign in</button></div>' +
        '<p class="help">Did you start your plan in another browser? Go back to it and type the code from the email there, so your answers come with you.</p>';
    } else if (w) {
      X.app.innerHTML = "<h1>Check your email</h1>" + note + '<p class="lead">We sent a 6 digit code to <b>' + esc(w.email) + "</b>. Type it here.</p>" +
        '<div class="f"><label for="t_code">Your code</label><input type="text" id="t_code" inputmode="numeric" autocomplete="one-time-code" maxlength="9" data-enter="t_code"></div>' +
        '<div class="btns"><button class="btn primary" data-act="t_code">Sign in</button><button class="btn" data-act="t_again">Use another email</button></div>' +
        '<p class="help">It comes from "2027 Business Plan". If it is not there in a few minutes, look in your junk folder. The code works for 30 minutes. <button class="linkbtn" data-act="t_resend">Send a new code</button></p>';
    } else {
      X.app.innerHTML = "<h1>Sign in with your work email</h1>" + note + '<p class="lead">We email you a code. There is no password.</p>' +
        '<div class="f"><label for="t_email">Your Planet Home Lending email</label><input type="email" id="t_email" autocomplete="email" data-enter="t_send" value="' + esc(me ? me.email : S.a.workEmail || "") + '"></div>' +
        '<div class="btns"><button class="btn primary" data-act="t_send">Email me a code</button><button class="btn" data-act="home">Back</button></div>';
    }
  }
  function signoutView() {
    var note = flash; flash = "";
    X.app.innerHTML = "<h1>Sign out</h1>" + (note ? '<div class="errs" role="alert">' + esc(note) + "</div>" : "") +
      '<p class="lead">This signs you out and clears your answers from this browser. They stay in your account.</p>' +
      '<div class="btns"><button class="btn primary" data-act="t_out">Sign out</button><a class="btn" href="#dashboard">Back to my dashboard</a></div>';
  }
  function wait(b, text) { b.disabled = true; b.dataset.was = b.textContent; b.textContent = text; }
  function sendCode(email, b) {
    if (!isPlanet(email)) return signinView("Use your Planet Home Lending email. It ends in " + DOMAIN + ".");
    wait(b, "Sending...");
    call("request_link", { email: email }).then(function (r) {
      var S = X.S();
      if (r.ok || r.status === 429) S.signin = { email: String(email).trim().toLowerCase(), at: Date.now() };
      X.save(); signinView(r.ok ? "" : sorry(r));
      if (r.ok && el("t_code")) el("t_code").focus();
    });
  }
  function finish(r) {
    if (!r.ok) { linkToken = ""; signinView(sorry(r)); return; }
    linkToken = ""; setSession(r.session);
    load().then(function (m) {
      if (!m.ok) { signinView(sorry(m)); return; }
      var S = X.S(), next = S.next;
      S.signin = null; S.next = null; X.leaveSample(); X.save();
      if (reconcile()) { X.S().next = next; X.go("#choose"); return; }
      after(next);
    });
  }
  function after(next) {
    if (next) X.go(next, true);
    else if (me && me.plan && me.plan.submitted) X.go("#dashboard", true);
    else if (me && (me.teamCount || me.everyone)) X.go("#team", true);
    else if (X.ready()) X.go("#plan", true);
    else X.go("#dashboard", true);
  }
  function chooseView() {
    var S = X.S(), o = S.other;
    if (!o) { X.go("#dashboard", true); return; }
    X.app.innerHTML = "<h1>Which answers do you want to keep?</h1>" +
      '<p class="lead">Your plan was changed in two places, so there are two copies. Pick one. The other is replaced.</p>' +
      '<div class="btns"><button class="btn primary" data-act="t_account">Keep the copy saved ' + esc(new Date(o.at).toLocaleString("en-US", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" })) + '</button><button class="btn" data-act="t_device">Keep the copy on this device</button></div>' +
      '<p class="help">The first one came from your account, from another phone or computer. The second is what you typed here.</p>';
  }

  // ---------- screens that need the server ----------
  // Shows "Loading", then draws only if the person is still on the same screen.
  function page(ask, draw) {
    var mine = ++seq;
    if (!session) { X.S().next = location.hash; X.save(); X.go("#signin", true); return; }
    X.app.innerHTML = '<p class="lead" role="status">Loading...</p>';
    ask().then(function (r) {
      if (mine !== seq) return;
      if (r.ok) { try { draw(r); } catch (e) { X.crash(); } }
      else if (r.error === "session") { X.S().next = location.hash; X.save(); X.go("#signin", true); }
      else X.app.innerHTML = '<div class="errs" role="alert"><p>' + esc(sorry(r)) + '</p><p style="margin:0"><button class="btn" data-act="t_retry">Try again</button></p></div>';
      window.scrollTo(0, 0);
    });
  }
  function worked(weeks) { return weeks.filter(function (w) { return w.entry.off !== true; }); }
  function scoreFor(a, all) {
    var weeks = worked(all);
    if (!weeks.length) return "";
    var last = weeks[weeks.length - 1];
    return '<div class="doc"><h2>' + weekName(last.week_start) + "</h2>" + X.scoreBody(a, last.entry, weeks.slice(0, -1).map(function (w) { return w.entry; })) + "</div>";
  }
  function weekTable(weeks, change) {
    return '<h2>Every week</h2><div class="scroll"><table class="weeks"><thead><tr><th>Week of</th><th>Calls</th><th>Leads</th><th>Funded</th>' + (change ? "<th></th>" : "") + "</tr></thead><tbody>" + weeks.slice().reverse().map(function (w) {
      return "<tr><td>" + day(w.week_start) + "</td>" + (w.entry.off === true ? '<td colspan="3">Off</td>' : "<td>" + X.fmt(+w.entry.v2v || 0) + "</td><td>" + X.fmt(+w.entry.leads || 0) + "</td><td>" + X.fmt(+w.entry.funded || 0) + "</td>") +
        (change ? '<td><button class="linkbtn" data-act="t_week" data-week="' + esc(w.week_start) + '" aria-label="Change the ' + weekName(w.week_start).toLowerCase() + '">Change</button></td>' : "") + "</tr>";
    }).join("") + "</tbody></table></div>";
  }
  function dashboardView() {
    X.leaveSample();
    page(load, function (r) {
      if (reconcile()) { X.go("#choose"); return; }
      var S = X.S();
      if (S.wk && r.weeks.some(function (w) { return w.week_start === S.wk.week; })) { S.wk = null; X.save(); } // a change left halfway must not reopen in place of the week that is due
      var sent = r.plan && r.plan.submitted, name = X.first((sent || S.a).name || "");
      var top = '<div class="eyebrow">' + esc(r.email) + "</div><h1>" + (name === "You" ? "My dashboard" : esc(name) + "'s dashboard") + "</h1>" + (flash ? '<div class="note" role="status"><strong>' + esc(flash) + "</strong></div>" : "");
      flash = "";
      var foot = '<div class="btns"><button class="btn" data-act="toPlan">See my plan</button><button class="btn" data-act="edit">Change my answers</button></div>' +
        '<p class="help">' + (r.emailsStopped ? 'Your weekly emails are off. <button class="linkbtn" data-act="t_emails" data-stop="">Turn them back on</button>' : '<button class="linkbtn" data-act="t_emails" data-stop="1">Stop the weekly emails</button>') + "</p>" +
        '<p class="help"><button class="linkbtn" data-act="t_out">Sign out and clear this browser</button></p>';
      if (!sent) {
        X.app.innerHTML = top + '<div class="note"><strong>' + (S.started ? "Your plan is not sent yet." : "You have not started a plan yet.") + "</strong> Finish it and press Send. Then you log your week here every Friday." +
          (S.started ? "" : " Started on another phone or computer? Open the page there and sign in, and your answers will show up here.") + "</div>" +
          '<div class="btns"><button class="btn primary" data-act="' + (X.ready() ? "toPlan" : "start") + '">' + (X.ready() ? "See my plan and send it" : S.started ? "Continue my plan" : "Start my plan") + "</button></div>" + foot.replace(/^<div class="btns">.*?<\/div>/, "");
        return;
      }
      var todo = r.missing || [];
      X.app.innerHTML = top +
        (r.week < r.firstWeek ? '<div class="note"><strong>Your plan is in.</strong> Weekly check-ins start the week of ' + day(r.firstWeek) + ". You get a reminder every Friday at noon Central.</div>"
          : todo.length ? '<div class="note"><strong>' + (todo.length === 1 ? weekName(todo[0]) + " is not logged yet." : todo.length + " weeks are not logged yet.") + '</strong> It takes about 2 minutes.<div class="btns"><button class="btn primary" data-act="t_week" data-week="' + todo[todo.length - 1] + '">Log my week</button></div></div>'
            : '<div class="note"><strong>You are up to date.</strong> Your next check-in is due Friday at noon Central.</div>') +
        (S.changed ? '<div class="note">You changed your answers after you sent your plan. <button class="linkbtn" data-act="toPlan">See the plan and send the changes</button></div>' : "") +
        repliesHtml(r.replies) + (r.weeks.length ? scoreFor(sent, r.weeks) + weekTable(r.weeks, true) : "") + foot;
    });
  }

  // ---------- the weekly check-in ----------
  function checkinView() {
    X.leaveSample();
    page(load, function (r) {
      var S = X.S(), a = r.plan && r.plan.submitted;
      if (!a || r.week < r.firstWeek) { X.go("#dashboard", true); return; }
      var logged = {}, choices;
      r.weeks.forEach(function (w) { logged[w.week_start] = w.entry; });
      choices = Object.keys(logged).concat(r.missing || []); if (choices.indexOf(r.week) < 0) choices.push(r.week);
      choices.sort().reverse();
      var t = r.missing && r.missing.length ? r.missing[r.missing.length - 1] : r.week;
      if (!S.wk || choices.indexOf(S.wk.week) < 0) S.wk = { week: t, e: {} };
      if (!Object.keys(S.wk.e).length && logged[S.wk.week] && !logged[S.wk.week].off) S.wk.e = Object.assign({}, logged[S.wk.week]);
      var e = S.wk.e, p = BP.buildPlan(a), L = X.cap(X.leads(a));
      function box(key, label, hint) {
        return '<div class="wk"><label for="e_' + key + '">' + label + "<small>" + hint + '</small></label><input type="number" min="0" step="any" inputmode="decimal" id="e_' + key + '" data-w="' + key + '" value="' + esc(e[key]) + '"></div>';
      }
      X.app.innerHTML = '<div class="eyebrow">About 2 minutes</div><h1>Log my week</h1>' +
        '<div class="f"><label for="t_week">Which week?</label><select id="t_week">' + choices.map(function (w) { return '<option value="' + esc(w) + '"' + (w === S.wk.week ? " selected" : "") + ">" + weekName(w) + (logged[w] ? (logged[w].off ? " (off)" : " (logged)") : "") + "</option>"; }).join("") + "</select></div>" +
        (logged[S.wk.week] ? "" : '<p class="help">On vacation? <button class="linkbtn" data-act="t_off">I was off the ' + weekName(S.wk.week).replace("Week", "week") + "</button> An off week does not count as missed. Your plan already leaves room for 2.</p>") +
        p.rows.map(function (x) { return box(x.key, x.label, "You committed to " + X.fmt(x.week)); }).join("") +
        box("leads", L, "Your goal needs " + X.fmt(p.leadsWeek) + " a week") + box("pulls", "Credit pulls", "This week") + box("funded", "Loans funded", "This week") +
        '<h2 style="margin-top:22px">Three short answers</h2>' +
        WORDS.map(function (x) { return '<div class="f"><label for="e_' + x[0] + '">' + x[1] + '</label><textarea rows="2" maxlength="1000" id="e_' + x[0] + '" data-w="' + x[0] + '">' + esc(e[x[0]]) + "</textarea></div>"; }).join("") +
        '<p class="help">You, ' + esc(X.first(a.managerName)) + " and Brooks see these answers.</p>" +
        '<div class="errs" id="errs" role="alert" hidden></div><div class="btns"><button class="btn primary" data-act="t_log">Save my week</button><button class="btn" data-act="t_dash">Back to my dashboard</button></div>';
      X.save();
    });
  }
  function logWeek(b) {
    var S = X.S(), e = S.wk.e, list = [];
    BP.ACTS.map(function (x) { return [x.key, x.label]; }).concat([["leads", "Leads"], ["pulls", "Credit pulls"], ["funded", "Loans funded"]]).forEach(function (x) {
      var v = String(e[x[0]] == null ? "" : e[x[0]]).trim();
      if (!v) list.push({ label: x[1], anchor: "e_" + x[0] });
      else if (!(Number(v) >= 0)) list.push({ label: x[1], anchor: "e_" + x[0], why: "type a number, zero or more" });
    });
    WORDS.forEach(function (x) { if (!String(e[x[0]] || "").trim()) list.push({ label: x[2], anchor: "e_" + x[0] }); });
    X.showMissing(list);
    if (list.length) return;
    saveWeek(b, e);
  }
  function saveWeek(b, e) {
    var S = X.S();
    wait(b, "Saving...");
    call("check_in", { week: S.wk.week, entry: e }).then(function (r) {
      if (r.ok) { flash = weekName(S.wk.week) + (e.off ? " is marked as off." : " is saved."); S.wk = null; X.go("#dashboard", true); return; }
      if (r.error === "session") { S.next = "#checkin"; X.save(); X.go("#signin"); return; }
      b.disabled = false; b.textContent = b.dataset.was;
      var box = el("errs"); if (box) { box.hidden = false; box.textContent = sorry(r); }
    });
  }

  // ---------- managers and Brooks ----------
  function teamView(week) {
    X.leaveSample();
    page(function () { return call("team", week ? { week: week } : {}); }, function (r) {
      if (!me) load();
      var rows = r.rows, inn = rows.filter(function (x) { return x.checkedIn; }).length, look = rows.filter(function (x) { return x.flags.length; }), off = rows.filter(function (x) { return x.off; }).length;
      function said(title, k) {
        var l = rows.filter(function (x) { return x[k]; });
        return l.length ? "<h2>" + title + '</h2><ul class="said">' + l.map(function (x) { return "<li><b>" + esc(x.name) + ":</b> " + esc(x[k]) + "</li>"; }).join("") + "</ul>" : "";
      }
      function asked() {
        var l = r.asked || [];
        return l.length ? '<h2>Most asked, with a coaching agenda</h2><p class="help">Topics more than one person raised in the 4 weeks up to this one.</p><ol class="said asked">' + l.map(function (t) {
          return "<li><b>" + esc(t.title) + "</b> (" + X.fmt(t.people) + " people)<p><b>Agenda:</b> " + esc(t.agenda) + "</p><details><summary>What they said</summary><ul>" +
            t.said.map(function (x) { return "<li><b>" + esc(x.name) + ":</b> " + esc(x.text) + "</li>"; }).join("") + "</ul></details></li>";
        }).join("") + "</ol>" : "";
      }
      function needs() {
        var l = rows.filter(function (x) { return x.support; });
        return l.length ? '<h2>Asked for support, not answered yet</h2><ul class="said">' + l.map(function (x) { return "<li><b>" + esc(x.name) + ":</b> " + esc(x.support) + '<br><button class="linkbtn" data-act="t_open" data-id="' + (+x.personId) + '">Answer ' + esc(X.first(x.name)) + "</button></li>"; }).join("") + "</ul>" : "";
      }
      function card(x) {
        return '<li class="person1"><div><button class="linkbtn" data-act="t_open" data-id="' + (+x.personId) + '">' + esc(x.name) + "</button>" + (r.everyone && x.manager ? '<span class="help"> Manager: ' + esc(x.manager) + "</span>" : "") + "</div><p>" +
          (x.off ? "Off this week. " : "") + (x.checkedIn ? "<b>" + X.fmt(x.calls) + "</b> of " + X.fmt(x.callsGoal) + " great calls this week. " : "") +
          (x.weeksIn ? "<b>" + X.fmt(x.callsYtd) + "</b> of " + X.fmt(x.callsYtdGoal) + " so far this year. " : "") + "<b>" + X.fmt(x.funded) + "</b> of " + X.fmt(x.loansGoal) + " loans." + (x.weeksOff ? " " + X.pl(x.weeksOff, "week") + " off." : "") + "</p>" +
          "<p>" + X.chip(x.pace) + x.flags.filter(function (f) { return f.indexOf("Calls:") !== 0; }).map(function (f) { return ' <span class="st bad">' + esc(f) + "</span>"; }).join("") + "</p></li>";
      }
      var early = r.week < r.firstWeek, prev = r.week > r.firstWeek, next = r.week < r.latest && !early;
      X.app.innerHTML = '<div class="eyebrow">For coaching and development</div><h1>' + (r.everyone ? "Everyone" : "My team") + "</h1>" +
        (!rows.length ? '<div class="note"><strong>No plans yet.</strong> ' + (r.everyone ? "Plans show up here as soon as a loan officer sends one." : "A loan officer shows up here when they send a plan and name you as their manager.") + "</div>"
          : early ? '<div class="note"><strong>' + X.pl(rows.length, "plan") + " in.</strong> Weekly check-ins start the week of " + day(r.firstWeek) + ".</div>"
            : '<div class="weeknav">' + (prev ? '<button class="btn" data-act="t_team" data-week="' + shift(r.week, -7) + '">Earlier week</button>' : "") + "<h2>" + weekName(r.week) + "</h2>" + (next ? '<button class="btn" data-act="t_team" data-week="' + shift(r.week, 7) + '">Later week</button>' : "") + "</div>" +
              '<p class="lead">' + inn + " of " + (rows.length - off) + " checked in." + (off ? " " + off + " off." : "") + (look.length ? " " + look.length + (look.length === 1 ? " needs" : " need") + " your attention." : "") + "</p>") +
        (rows.length && !early && look.length ? "<h2>Needs your attention</h2>" + '<ul class="people">' + look.map(card).join("") + "</ul>" : "") +
        (rows.length > look.length || early ? "<h2>" + (early ? "Plans" : "Doing well") + '</h2><ul class="people">' + rows.filter(function (x) { return early || !x.flags.length; }).map(card).join("") + "</ul>" : "") +
        needs() + said("Wins to praise", "win") + asked() + said("Questions they asked", "question") + said("Where they are struggling", "struggle");
    });
  }
  // What a manager or Brooks wrote back about "support I need". Everyone on the plan sees all of it.
  function repliesHtml(list) {
    return (list || []).map(function (x) {
      return '<div class="note"><strong>' + esc(x.author_name) + " answered on " + esc(new Date(x.created_at).toLocaleDateString("en-US", { month: "long", day: "numeric" })) + ':</strong><p class="said1">' + esc(x.body) + '</p><p class="help">About: ' + esc(x.ask) + "</p></div>";
    }).join("");
  }
  function sendReply(b) {
    var S = X.S(), id = +b.dataset.id, text = el("t_text").value, note = el("replyState");
    if (!text.trim()) { note.textContent = "Type your answer first."; return; }
    wait(b, "Sending...");
    call("reply", { personId: id, ask: b.dataset.ask, text: text }).then(function (r) {
      if (r.error === "session") { S.next = "#person-" + id; X.save(); X.go("#signin"); return; }
      if (!r.ok || r.failed.length) {
        note.textContent = r.ok ? "Your answer is saved, but an email did not go out. Press the button to try again." : sorry(r);
        b.disabled = false; b.textContent = b.dataset.was; return;
      }
      S.reply = null; X.save(); flash = "Your answer is sent."; X.route();
    });
  }
  function personView(id) {
    X.leaveSample();
    page(function () { return call("person", { personId: id }); }, function (r) {
      var last = r.weeks.length, S = X.S(), n = esc(X.first(r.answers.name)), ask = String(r.answers.support || "").trim(), note = flash; flash = "";
      var support = !ask && !(r.replies || []).length ? "" : '<div class="noprint"><h2>Support ' + n + " asked for</h2>" + (note ? '<div class="note" role="status"><strong>' + esc(note) + "</strong></div>" : "") + repliesHtml(r.replies) +
        (ask ? "<p>" + esc(ask) + '</p><div class="f"><label for="t_text">Your answer</label><textarea rows="3" maxlength="2000" id="t_text" data-reply="' + id + '">' + esc(S.reply && S.reply.id === id ? S.reply.t : "") + '</textarea></div><div class="btns"><button class="btn primary" data-act="t_reply" data-id="' + id + '" data-ask="' + esc(ask.slice(0, 2000)) + '">Send my answer</button></div><p class="help" id="replyState" role="status">Emails ' + n + (r.everyone ? "." : ", with a copy to Brooks.") + "</p>" : "") + "</div>";
      X.app.innerHTML = '<div class="btns noprint"><button class="btn" data-act="t_back">Back to the list</button><button class="btn" data-act="pdf">Print this plan</button></div>' + support +
        (last ? '<div class="noprint">' + scoreFor(r.answers, r.weeks) + weekTable(r.weeks) + "</div>" : '<p class="help noprint">No weekly check-ins yet.</p>') + X.planHtml(r.answers);
    });
  }

  // ---------- the send box on the plan ----------
  function sendBox(a) {
    var S = X.S(), who = "you, " + esc(X.first(a.managerName)) + " and Brooks";
    if (S.sample) return '<li><b>Send my plan</b><p class="help">In your own plan, this button emails the PDF to you, your manager and Brooks.</p></li>';
    return '<li><button class="btn primary" data-act="t_submit">' + (S.sentAt ? "Send my changes" : "Send my plan") + "</button>" +
      '<p class="help" id="sentState" role="status">' + (S.sentAt && !S.changed ? "Sent " + esc(new Date(S.sentAt).toLocaleDateString("en-US", { month: "long", day: "numeric" })) + ". You can change your answers and send it again any time." :
        S.sentAt ? "Emails the new PDF to you and Brooks. " + esc(X.first(a.managerName)) + " sees the changes on their dashboard."
          : "Emails the PDF to " + who + ", and opens your dashboard." + (session ? "" : " First we email you a code to sign in.")) + "</p></li>";
  }
  function submit(b) {
    var S = X.S();
    if (!isPlanet(S.a.managerEmail)) { el("sentState").textContent = "Your manager's email needs to end in " + DOMAIN + ". Press Change my answers to fix it, then send."; return; }
    if (!session) { S.next = "#plan"; X.save(); X.go("#signin"); return; }
    clearTimeout(timer); wait(b, "Sending...");
    var say = function (t) { var s = el("sentState"); if (s) s.textContent = t; b.disabled = false; b.textContent = b.dataset.was; };
    sendNow(b, say, true);
  }
  function sendNow(b, say, retry) {
    if (busy) { setTimeout(function () { sendNow(b, say, retry); }, 300); return; } // a save is on its way: let it land first
    var S = X.S(), copy = JSON.stringify(S.a);
    busy = true;
    call("submit", { answers: S.a, base: S.base || undefined }).then(function (r) {
      busy = false; S = X.S();
      if (r.error === "session") { S.next = "#plan"; X.save(); X.go("#signin"); return; }
      if (r.status === 409) {
        S.next = "#plan";
        if (clash(r.plan)) return;
        S.next = null;
        if (retry) { sendNow(b, say, false); return; }
      }
      if (!r.ok) { say(sorry(r)); return; }
      S.base = r.savedAt; S.sentAt = r.submittedAt;
      if (JSON.stringify(S.a) === copy) { S.dirty = false; S.changed = r.failed.length > 0; } else push();
      X.save();
      if (r.failed.length) { say("Your plan is saved, but the email to " + r.failed.map(function (f) { return f === "self" ? "you" : f === "manager" ? X.first(S.a.managerName) : "Brooks"; }).join(" and ") + " did not go out. Press the button to try again."); return; }
      flash = "Your plan is sent."; X.go("#dashboard");
    });
  }

  var ACT = {
    t_send: function (b) { sendCode(el("t_email").value, b); },
    t_resend: function (b) { sendCode(X.S().signin.email, b); },
    t_again: function () { X.S().signin = null; X.save(); signinView(); },
    t_code: function (b) { wait(b, "Signing in..."); call("sign_in", { email: X.S().signin.email, code: el("t_code").value }).then(finish); },
    t_link: function (b) { wait(b, "Signing in..."); call("sign_in", { token: linkToken }).then(finish); },
    t_account: function () { var S = X.S(); X.backup(); take({ draft: S.other.a, draft_updated_at: S.other.at, submitted: me && me.plan && me.plan.submitted }); S.other = null; var n = S.next; S.next = null; X.save(); after(n); },
    t_device: function (b) { var S = X.S(); S.base = S.other.at; S.other = null; S.dirty = true; var n = S.next; S.next = null; wait(b, "Saving..."); push().then(function (ok) { if (location.hash === "#choose" && (ok || !X.S().other)) after(n); }); },
    t_retry: function () { X.route(); },
    t_dash: function () { X.go("#dashboard"); },
    t_week: function (b) { X.S().wk = { week: b.dataset.week, e: {} }; X.go("#checkin"); },
    t_log: logWeek,
    t_off: function (b) { saveWeek(b, { off: true }); },
    t_reply: sendReply,
    t_team: function (b) { X.go("#team-" + b.dataset.week); },
    t_open: function (b) { X.go("#person-" + b.dataset.id); },
    t_back: function () { if (history.state && /^#team/.test(history.state.from || "")) history.back(); else X.go("#team"); },
    t_submit: submit,
    t_emails: function (b) { wait(b, "Saving..."); call("emails", { stopped: !!b.dataset.stop }).then(function (r) { flash = r.ok ? (b.dataset.stop ? "Your weekly emails are off." : "Your weekly emails are on.") : sorry(r); X.route(); }); },
    // The answers leave this browser only after the account has them.
    t_out: function (b) {
      wait(b, "Signing out..."); clearTimeout(timer);
      push().then(function (ok) {
        if (!ok) { flash = "Not signed out yet. Your newest answers are not in your account. Check your connection and try again."; X.route(); return; }
        call("sign_out").then(function () { setSession(null); X.reset(true); X.go(""); });
      });
    }
  };

  root.BPT = {
    ACT: ACT, touch: touch, sendBox: sendBox, isPlanet: isPlanet,
    signedIn: function () { return !!session; },
    init: function (ctx) {
      X = ctx; seen = JSON.stringify(X.S().a); nav();
      X.app.addEventListener("input", function (ev) { var k = ev.target.dataset.w, S = X.S(); if (k && S.wk) { S.wk.e[k] = ev.target.value; X.save(); } if (ev.target.dataset.reply) { S.reply = { id: +ev.target.dataset.reply, t: ev.target.value }; X.save(); } });
      X.app.addEventListener("change", function (ev) { if (ev.target.id === "t_week") { var S = X.S(), old = (me && me.weeks || []).some(function (w) { return w.week_start === S.wk.week || w.week_start === ev.target.value; }); S.wk = { week: ev.target.value, e: old ? {} : S.wk.e }; checkinView(); } });
      X.app.addEventListener("keydown", function (ev) { var a = ev.target.dataset && ev.target.dataset.enter; if (a && ev.key === "Enter" && !ev.isComposing) { ev.preventDefault(); X.app.querySelector('button[data-act="' + a + '"]').click(); } });
      window.addEventListener("online", push);
      document.addEventListener("visibilitychange", function () {
        if (document.hidden) { if (X.S().dirty) { clearTimeout(timer); push(); } }
        else if (!X.S().dirty && !busy) root.BPT.start(); // back to this tab: pick up changes from another device
      });
    },
    // Runs once when the page opens: pick up changes made on another device.
    start: function () {
      if (!session || /^#(signin|dashboard|checkin)/.test(location.hash)) return;
      load().then(function (r) { if (!r.ok) return; var S = X.S(), before = JSON.stringify(S.a); if (S.sample) return; if (reconcile()) X.go("#choose"); else if (JSON.stringify(X.S().a) !== before) X.route(); });
    },
    // True when this address is one of the screens above.
    route: function (h) {
      var m;
      seq++;
      if ((m = /^#signin(?:=([\w-]+))?$/.exec(h))) { if (m[1]) { linkToken = m[1]; linkEmail = ""; X.fixUrl("#signin"); } signinView(); }
      else if (h === "#dashboard") dashboardView();
      else if (h === "#choose") chooseView();
      else if (h === "#signout") { if (session) signoutView(); else signinView(); }
      else if (h === "#checkin" && !X.S().sample) checkinView();
      else if ((m = /^#team(?:-(\d{4}-\d\d-\d\d))?$/.exec(h))) teamView(m[1]);
      else if ((m = /^#person-(\d+)$/.exec(h))) personView(+m[1]);
      else return false;
      return true;
    }
  };
})(typeof self !== "undefined" ? self : this);
