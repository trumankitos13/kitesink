/* The split sheet on its own page (/music/split-sheet). /music-tools.js runs the generator; this only lays it out:
   the preview is open beside the form on a wide screen and before printing, and each writer's society, IPI name
   number and publisher fields fold under one button. */
(function () {
  "use strict";
  var list = document.querySelector(".ss-rows"), preview = document.querySelector("details.tp-preview");
  if (!list || !preview) return;

  var wide = window.matchMedia("(min-width: 920px)");
  var summary = preview.querySelector("summary");
  // on a wide screen the summary is only a heading: out of the tab order, and it never closes the sheet
  function openWide() {
    summary.tabIndex = wide.matches ? -1 : 0;
    if (!wide.matches) return;
    preview.open = true;
    var sheet = preview.querySelector(".ss-sheet"); if (sheet) sheet.dispatchEvent(new Event("ss-fit"));
  }
  summary.addEventListener("click", function (e) { if (wide.matches) e.preventDefault(); });
  openWide();
  if (wide.addEventListener) wide.addEventListener("change", openWide);
  window.addEventListener("beforeprint", function () { preview.open = true; });   // a closed preview prints blank

  var open = [];   // which writers are unfolded, by position: the generator redraws every row on add and remove
  function rows() { return [].slice.call(list.querySelectorAll(".ss-row")); }
  function fold() {
    rows().forEach(function (li, i) {
      if (li.querySelector(".tp-rowfoot")) return;
      var foot = document.createElement("div"); foot.className = "tp-rowfoot";
      var b = document.createElement("button"); b.type = "button"; b.textContent = "PRO, IPI, publisher";
      b.setAttribute("aria-label", "PRO, IPI, publisher for writer " + (i + 1));
      b.setAttribute("aria-expanded", open[i] ? "true" : "false");
      li.classList.toggle("open", !!open[i]);
      b.addEventListener("click", function () {
        var at = rows().indexOf(li);
        open[at] = li.classList.toggle("open");
        b.setAttribute("aria-expanded", open[at] ? "true" : "false");
      });
      foot.appendChild(b);
      var remove = li.querySelector(".ss-remove");
      if (remove) { remove.textContent = "Remove"; remove.setAttribute("aria-label", "Remove writer " + (i + 1)); foot.appendChild(remove); }
      li.querySelector(".ss-grid").appendChild(foot);
      var name = li.querySelector('[name="name"]'); if (name) name.placeholder = "Legal name";
    });
  }
  // capture: note which row goes before the generator redraws the list
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-ss]"); if (!btn) return;
    var what = btn.getAttribute("data-ss");
    if (what === "remove") open.splice(rows().indexOf(btn.closest(".ss-row")), 1);
    if (what === "clear") {
      var was = open, row = rows()[0]; open = [];
      setTimeout(function () { if (row && row.isConnected) open = was; }, 0);   // cancelled: the rows were not redrawn
    }
  }, true);
  new MutationObserver(fold).observe(list, { childList: true });
  fold();
})();
