/* Email sign-up box under the split sheet and the band press kit.
   It sends the address and the page name to Kit, only when the button is pressed.
   No Kit script, and nothing typed into the tool above is read. */
(function () {
  // The Kit form address: https://app.kit.com/forms/<number>/subscriptions. Empty means no box.
  var KIT_FORM_ACTION = "https://app.kit.com/forms/10412323/subscriptions";
  if (!/^https:\/\/app\.kit\.com\/forms\/\d+\/subscriptions$/.test(KIT_FORM_ACTION)) return;

  var after = document.querySelector("section.tp-answer");
  if (!after) return;
  var press = document.body.classList.contains("bpk");
  var thing = press ? "press kit" : "sheet";
  var page = press ? "band-press-kit" : "split-sheet";
  var KEY = "ksAskSent";
  var box = document.createElement("section");
  box.className = "ask" + (press ? " ask--press" : "");
  box.setAttribute("aria-labelledby", "ask-h");
  box.innerHTML =
    '<div class="ask-say"><h2 id="ask-h">Hear about new free tools for bands.</h2><p>One short email when there’s a new one, once a month at most. Unsubscribe any time.</p></div>' +
    '<div class="ask-do">' +
    '<form novalidate><label class="k-label" for="ask-email">Your email</label><div class="ask-row">' +
    '<input class="k-input" id="ask-email" name="email_address" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" placeholder="you@example.com" aria-describedby="ask-err">' +
    '<p class="ask-err" id="ask-err"></p><button class="k-btn ask-go">Tell me about new tools</button></div></form>' +
    '<div class="ask-done" hidden><h3 tabindex="-1"></h3><p></p><button type="button" class="k-linkbtn" data-ask="again"></button><a class="k-btn ask-go" target="_blank" rel="noopener">Open Kit’s check in a new tab</a></div>' +
    // one live region that is always there, so screen readers hear every change
    '<p class="k-vh" role="status" aria-live="polite"></p>' +
    '<div class="ask-foot"><p class="ask-fine">Sends your email, this page and the date to Kit, which runs the list. Nothing from your ' + thing + '. <a href="/privacy#emails">Privacy</a></p>' +
    '<a class="ask-badge" href="https://kit.com" rel="noopener"><span>Built with Kit</span></a></div></div>';

  function $(s) { return box.querySelector(s); }
  var inp = $("#ask-email"), err = $("#ask-err"), go = $("form .ask-go"), live = $("[role=status]");
  var last = "";

  function show(state, mail, move) {
    if (mail !== undefined) last = mail;
    var sent = state === "check" || state === "already" || state === "botcheck";
    $("form").hidden = sent;
    $(".ask-done").hidden = !sent;
    $(".ask-fine").hidden = state === "already";
    if (sent) {
      var h = $(".ask-done h3"), p = $(".ask-done p"), again = $("[data-ask=again]");
      again.hidden = state === "botcheck";
      $(".ask-done a").hidden = state !== "botcheck";
      if (state === "check") {
        h.textContent = "Check your email to confirm.";
        p.innerHTML = "A link is on its way to <b></b>. Click it to finish, and check spam if it’s missing. Already on the list? Then no new email comes.";
        p.querySelector("b").textContent = last;
        again.textContent = "Use a different address";
      } else if (state === "already") {
        h.textContent = "You’ve signed up here before.";
        p.textContent = "If you haven’t confirmed yet, search your inbox for the link.";
        again.textContent = "Add another address";
      } else {
        h.textContent = "One more step.";
        p.textContent = "Kit wants to check you’re a person. After that, look for the confirm email.";
      }
      live.textContent = h.textContent + " " + p.textContent;
      if (move) h.focus();
      return;
    }
    var busy = state === "sending";
    if (mail !== undefined) inp.value = mail;
    inp.readOnly = busy;
    if (state === "bad") inp.setAttribute("aria-invalid", "true"); else inp.removeAttribute("aria-invalid");
    go.setAttribute("aria-disabled", busy ? "true" : "false");
    go.textContent = busy ? "Sending…" : state === "failed" ? "Try again" : "Tell me about new tools";
    err.innerHTML = state === "bad" ? "That doesn’t look like an email address. Check for a typo."
      : state === "failed" ? "That didn’t go through. Your " + thing + ' is fine. Try again, or write to <a href="mailto:hello@kitesink.com">hello@kitesink.com</a>.' : "";
    live.textContent = busy ? "Sending." : err.textContent;
    if (move && !busy) inp.focus();
  }

  // Kit's robot check is a page of its own. Only link to Kit.
  function kitLink(url) {
    try {
      var u = new URL(url);
      return u.protocol === "https:" && /(^|\.)(kit|convertkit)\.com$/.test(u.hostname) ? u.href : "";
    } catch (x) { return ""; }
  }

  function send(mail) {
    var data = new FormData();
    data.append("email_address", mail);
    data.append("fields[page]", page);
    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 10000);
    show("sending", mail);
    fetch(KIT_FORM_ACTION, { method: "POST", body: data, headers: { Accept: "application/json" }, credentials: "omit", signal: stop.signal })
      .then(function (res) { if (!res.ok) throw new Error(String(res.status)); return res.json(); })
      .then(function (said) {
        if (said.status === "success") {
          try { localStorage.setItem(KEY, "1"); } catch (x) {}
          return show("check", mail, true);
        }
        var check = said.status === "quarantined" && kitLink(said.url);
        if (!check) throw new Error("not accepted");
        $(".ask-done a").href = check;
        show("botcheck", mail, true);
      })
      .catch(function () { show("failed", mail, true); })
      .then(function () { clearTimeout(timer); });
  }

  box.addEventListener("submit", function (e) {
    e.preventDefault();
    if (go.getAttribute("aria-disabled") === "true") return;
    var v = inp.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return show("bad", v, true);
    send(v);
  });
  box.addEventListener("click", function (e) {
    if (e.target.closest("[data-ask=again]")) { show("empty", last, true); inp.select(); }
  });

  var seen = false;
  try { seen = localStorage.getItem(KEY) === "1"; } catch (x) {}
  show(seen ? "already" : "empty", "");

  after.parentNode.insertBefore(box, after);
  // line the two columns up with the split sheet's own columns
  var grid = document.getElementById("split-tool");
  if (grid) box.style.setProperty("--ask-col", getComputedStyle(grid).columnGap);
})();
