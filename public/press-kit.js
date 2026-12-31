/* /music/band-press-kit: the form, the sheet beside it and the printed page. Nothing you type here leaves
   the browser: no form submit, and none of it goes into a request, the address or analytics (a copy
   or a print sends only the tool's name, to count the use). The draft is kept in this
   browser's storage only. The example band is made up. */
(function () {
  "use strict";
  var KEY = "ksPressKit", BACK = "ksPressKit.cleared", DAMAGED = "ksPressKit.damaged";
  var MOMENTS = ["Ceremony", "Drinks", "Dinner", "First dance", "Dance floor"];
  var LIMIT = 1020;                       /* usable height of one printed page, in px at 794 wide; Safari's US Letter page is 1027 */

  function lineup() { return { name: "", price: "", players: "", space: "", power: "" }; }
  function video() { return { label: "", url: "" }; }
  function blank() {
    return { name: "", email: "", phone: "", web: "", line: "", area: "",
      lineups: [lineup()], moments: MOMENTS.map(function () { return { length: "", songs: "" }; }),
      loadin: "", outdoor: "", bring: "", videos: [video()] };
  }

  /* ---------- made-up data ---------- */
  function make(o) { var d = blank(); Object.keys(o).forEach(function (k) { d[k] = JSON.parse(JSON.stringify(o[k])); }); return d; }
  var EXAMPLE = make({
    name: "The Saltbox Herons",
    line: "A live band for weddings and private parties: soul, folk-pop and late-night dancing.",
    area: "Travels up to 90 miles",
    lineups: [
      { name: "Trio", price: "$1,400", players: "Voice, acoustic guitar, double bass", space: "8 × 6 ft", power: "1 outlet" },
      { name: "Five-piece", price: "$2,900", players: "Voice, guitar, bass, keys, drums", space: "16 × 10 ft", power: "2 circuits, 20 A each" },
      { name: "Eight-piece", price: "$4,600", players: "2 voices, guitar, bass, keys, drums, sax, trumpet", space: "20 × 12 ft", power: "3 circuits, 20 A each" }
    ],
    moments: [
      { length: "30", songs: "Paper Boats\nMorning on the Pier\nSlow Lantern" },
      { length: "60", songs: "Lemon Street\nSecond Glass\nSunday Linen\nHarbour Waltz" },
      { length: "60", songs: "Candle Low\nEasy Tide\nThe Long Table\nLate Plums" },
      { length: "4", songs: "Only the Porch Light\nTwo Left Shoes\nHold the Kettle" },
      { length: "2 × 45", songs: "Shake the Rafters\nLast Bus Home\nCopper Shoes\nNeon Orchard\nKitchen Radio\nUp the Stairwell" }
    ],
    loadin: "90 minutes before guests arrive",
    outdoor: "A roof and a flat, dry floor",
    bring: "Our own PA and stage lights",
    videos: [{ label: "Full band, dance floor", url: "example.com/saltbox/dancing" }, { label: "Trio, drinks hour", url: "example.com/saltbox/trio" }],
    email: "bookings@example.com", phone: "555-0134", web: "example.com/saltbox"
  });

  /* ---------- state and storage ---------- */
  var store = null;
  try { localStorage.setItem(KEY + ".t", "1"); localStorage.removeItem(KEY + ".t"); store = localStorage; } catch (e) {}
  /* Keeps every text it can read. bad: something in the draft is not what this page saves. */
  function parse(raw) {
    var o, d = blank(), bad = false;
    try { o = JSON.parse(raw); } catch (e) { return null; }
    if (!o || typeof o !== "object" || Array.isArray(o)) return null;
    function texts(from, to) {
      if (!from || typeof from !== "object" || Array.isArray(from)) { bad = true; return to; }
      Object.keys(from).forEach(function (k) {
        if (!Object.prototype.hasOwnProperty.call(to, k)) bad = true;
        else if (typeof to[k] !== "string") return;                  /* the three lists, read below */
        else if (typeof from[k] === "string") to[k] = from[k];
        else bad = true;
      });
      return to;
    }
    texts(o, d);
    [["lineups", lineup], ["videos", video]].forEach(function (list) {
      var v = o[list[0]];
      if (v === undefined) return;
      if (!Array.isArray(v) || !v.length) { bad = true; return; }
      d[list[0]] = v.map(function (x) { return texts(x, list[1]()); });
    });
    if (o.moments !== undefined) {
      if (!Array.isArray(o.moments) || o.moments.length !== d.moments.length) bad = true;
      if (Array.isArray(o.moments)) d.moments.forEach(function (m, i) { if (o.moments[i] !== undefined) texts(o.moments[i], m); });
    }
    return { d: d, bad: bad };
  }
  /* A saved draft with anything this page cannot read is copied aside before anything can write over it. If it
     cannot be copied, the page stops saving rather than lose it. An earlier copy is never written over. */
  function load(key) {
    if (!store) return null;
    var raw = store.getItem(key), r = raw ? parse(raw) : null;
    if (raw && (!r || r.bad)) try {
      var base = DAMAGED + (key === BACK ? ".cleared" : ""), at = base, n = 1;
      while (store.getItem(at) !== null && store.getItem(at) !== raw) at = base + "." + ++n;
      store.setItem(at, raw);
    } catch (e) { store = null; }
    return r && !(r.bad && isBlank(r.d)) ? r.d : null;
  }
  var S = load(KEY) || blank();
  var backup = load(BACK);
  var memoryOnly = !store;
  function save() {
    if (!store) return;
    try { store.setItem(KEY, JSON.stringify(S)); } catch (e) { store = null; memoryOnly = true; refresh(); }
  }
  function setBackup(d) {
    backup = d;
    if (!store) return;
    try { if (d) store.setItem(BACK, JSON.stringify(d)); else store.removeItem(BACK); } catch (e) {}
  }

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function t(v) { return String(v || "").trim(); }
  function any(o) { return Object.keys(o).some(function (k) { return t(o[k]); }); }
  function isBlank(d) {
    return !["name", "email", "phone", "web", "line", "area", "loadin", "outdoor", "bring"].some(function (k) { return t(d[k]); }) &&
      !d.lineups.some(any) && !d.moments.some(any) && !d.videos.some(any);
  }
  function songs(m) { return String(m.songs || "").split("\n").map(t).filter(Boolean); }
  function lenText(v) { v = t(v); return /^\d+(\s*[x×*]\s*\d+)?$/i.test(v) ? v.replace(/\s*[x×*]\s*/i, " × ") + " min" : v; }
  /* "from" is added by the sheet: not twice, and not before words such as "Ask us" */
  function amount(p) { return t(p).replace(/^from\s+/i, ""); }
  function fromTag(p) { return /\d/.test(p) ? "<small>from</small>" : ""; }
  /* One plain price: a number ("1,400", "1 400", "1’400", "1.400,50", "1.5k") with an optional currency or a short
     word on either side. Anything else, such as a range or "Ask us", is null. */
  var PRICE = /^((?:\p{L}{1,3}\.?\s?)?\p{Sc}?)\s*(\d{1,3}(?:([\s,.'’ʼ])\d{3})(?:\3\d{3})*|\d+)([.,]\d{1,2})?(?:[.,][-–—]+)?(?:\s*(k)(?!\p{L}))?\s*(\p{Sc}|\p{L}{1,7}\.?)?\s*\+?$/iu;
  function readPrice(p) {
    var m = amount(p).match(PRICE);
    if (!m || (m[3] && (m[5] || m[4] && m[4][0] === m[3]))) return null;       /* "1.400k" could be two prices */
    return { n: +(m[2].replace(/\D/g, "") + (m[4] || "").replace(",", ".")) * (m[5] ? 1000 : 1), unit: (m[1] + (m[6] || "")).replace(/[\s.]/g, "").toLowerCase() };
  }
  /* The lowest price, for the top of the sheet. Empty unless two or more lineups have a price and every price
     can be read and compared: the same currency, or no currency beside a plain one. */
  function fromPrice(L) {
    var priced = L.filter(function (l) { return t(l.price); }), best = "", n = Infinity, unit = "";
    if (priced.length < 2) return "";
    for (var i = 0; i < priced.length; i++) {
      var x = readPrice(priced[i].price);
      if (!x) return "";
      if (x.unit && unit && x.unit !== unit) return "";
      unit = unit || x.unit;
      if (x.n < n) { n = x.n; best = amount(priced[i].price); }
    }
    var bare = priced.some(function (l) { return !readPrice(l.price).unit; });
    return bare && unit && !/^\p{L}{0,3}\p{Sc}$/u.test(unit) ? "" : best;
  }
  /* links print without the clutter; the PDF link keeps the full address */
  function shownUrl(u) {
    if (!href(u)) return t(u);
    var s = t(u).replace(/^https?:\/\//i, "").replace(/^www\./i, ""), hash = "", at = s.indexOf("#");
    if (at >= 0) { hash = s.slice(at); s = s.slice(0, at); }
    var q = s.indexOf("?"), path = q < 0 ? s : s.slice(0, q);
    var kept = q < 0 ? [] : s.slice(q + 1).split("&").filter(function (x) { return x && !/^(utm_[^=]*|si|fbclid|feature)(=|$)/i.test(x); });
    return (path + (kept.length ? "?" + kept.join("&") : "") + hash).replace(/\/$/, "");
  }
  function breakable(s) { return esc(s).replace(/(@|\/|\?|&amp;)/g, "$1<wbr>"); }
  /* Links are made only from one real address each; "" means print it as plain text. */
  var HOST = /^(?!www\.[^.]*$)(?:[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?\.)+(?:\p{L}[\p{L}\p{M}]+|xn--[a-z0-9-]+)(?::\d{1,5})?$/iu;
  function href(u) {
    u = t(u);
    var bare = u.replace(/^https?:\/\//i, "");
    if (/\s/.test(u) || !HOST.test(bare.split(/[\/?#]/)[0])) return "";                          /* "@ourband", "IG: ourband", "soon" */
    if (/[,;|]$|[^\/=:]https?:\/\/|[,;|](?:https?:|@|[^\/?#&=,;|]+\.\p{L}{2,}(?:[\/?#:,;|]|$))/iu.test(bare)) return "";    /* "a.com/x,b.com/y" */
    return bare === u ? "https://" + u : u;
  }
  function mailto(v) { v = t(v); return /^[^\s@,;:<>()]+@[^\s@,;:<>()]+\.[^\s@,;:<>().]+$/.test(v) ? "mailto:" + v : ""; }
  /* 14 digits or more with spaces and no "+", 00 or 011 in front are likely two short numbers: no link */
  function tel(v) { v = t(v); return !(/^(?!\+|00|011(?!\d\b)).*\s/.test(v) && digits(v) > 13) && /^\+?[\d\s().-]+$/.test(v) && /\d{3}/.test(v) && v.replace(/\D/g, "").length < 16 ? "tel:" + (v[0] === "+" ? v.replace(/\(0\)/, "") : v).replace(/[^\d+]/g, "") : ""; }

  /* Two or more numbers typed with only spaces between them come apart, but only where one reading is left.
     A "+" always opens a number. All else stays as typed, and tel() makes no link of a text too long for one number. */
  function phones(v) {
    v = t(v);
    var parts = v.split(/\s+(?=\+)/);
    if (!/^[\d\s().+-]+$/.test(v) || v.split(/\s+/).some(function (x) { return !/\d/.test(x); }) || parts.some(function (x) { return digits(x) < 7; })) return [v];
    return parts.reduce(function (all, x) { return all.concat(apart(x)); }, []);
  }
  function digits(x) { return x.replace(/\D/g, "").length; }
  function apart(v) {
    var w = v.split(/\s+/), plus = v[0] === "+", code = /^\+(?!298|299|376)\d{1,3}$/.test(w[0]) ? 1 : 0, reads = [], i;
    var text = function (a, b) { return w.slice(a, b).join(" "); }, groups = function (x) { return x.match(/\d+/g) || []; };
    var shape = function (x) { return groups(x).map(function (g) { return g.length; }).join(); };
    var fits = function (x) { return digits(x) > 6 && digits(x) < 14; };
    if (digits(v) < (plus ? 16 : 14) || /^(00|011(?!\d\b))/.test(v) || w.length > 60) return [v];    /* one number can be this long */
    if (w.every(function (x) { return digits(x) > 6; })) return w;
    for (i = 1; i < w.length; i++) {                                                           /* "555-0134 (615) 555-0199" */
      if (/^\(\d{2,}/.test(w[i]) && /\d{4}$/.test(w[i - 1]) && digits(text(0, i)) > 6 && digits(text(i)) > 6) return apart(text(0, i)).concat(apart(text(i)));
    }
    /* every number grouped as the first one is, or as the first one is after its country code */
    function read(from, to, zero) {
      var first = text(from, to), out = [text(0, to)], heads = [groups(first)[0]], cur = "";
      for (var n = to; n < w.length; n++) {
        cur = (cur + " " + w[n]).trim();
        if (shape(zero ? cur.replace(/^\(?0/, "") : cur) !== shape(first) || zero && !/^\(?0/.test(cur)) continue;
        out.push(cur); heads.push(groups(cur)[0]); cur = "";
      }
      if (cur || out.length < 2 || !fits(first) || !out.every(fits)) return;
      reads.push({ out: out, alike: heads[0].length > 2 && heads.every(function (h) { return h === heads[0] || h[0] === "0" && heads[0][0] === "0"; }) });
    }
    for (i = 1; i < w.length; i++) { read(0, i); if (code && i > 1) { read(1, i); read(1, i, true); } }
    /* the places where a cut leaves two numbers of a likely length */
    var cuts = w.map(function (x, n) { return n; }).filter(function (n) { return n && fits(text(0, n)) && fits(text(n)) && (!plus || digits(text(0, n)) > 8); });
    var sizes = groups(text(code)).map(function (g) { return g.length; }), even = sizes.every(function (n) { return n === sizes[0]; });
    /* groups all of one size show no edge: then the numbers must also open alike, or no other cut may be possible.
       Very long numbers must open alike too, and none starts with 0. Numbers after +298, +299 and +376 are too
       short to tell from the next country code. */
    if (even && (reads.length > 1 || cuts.length !== 1 || sizes[0] > 5) || reads.some(function (r) { return digits(r.out[1]) > 12; })) reads = reads.filter(function (r) { return r.alike && (digits(r.out[1]) < 13 || v[0] !== "0"); });
    if (reads.length) return reads.length === 1 ? reads[0].out : [v];
    /* two numbers grouped differently: a leading 0 opens the second, and three numbers would not fit */
    var three = w.some(function (x, a) {
      return digits(text(0, a)) > 6 && w.some(function (y, b) { return b > a && digits(text(a, b)) > 6 && digits(text(b)) > 6; });
    });
    return cuts.length === 1 && !three && (plus || /^\(?0/.test(v)) && /^\(?0/.test(w[cuts[0]]) ? [text(0, cuts[0]), text(cuts[0])] : [v];
  }

  /* ---------- the paper ---------- */
  /* a first guess, from the letter count, at the largest type the longest of these words fits the 698px measure in;
     fitWords then measures the real words */
  function fitted(words, max) {
    var n = words.reduce(function (m, w) { return Math.max(m, w.length); }, 1);
    return Math.max(18, Math.min(max, Math.floor(690 / (n * 0.62))));
  }
  /* Makes names and large contacts smaller until no word is broken in the middle. force: also over the sizes the
     phone dialog sets. */
  function fitWords(root, force) {
    root.querySelectorAll("h1, .o-p2 h2, .o-lineups h2, .o-book[style]").forEach(function (el) {
      var s = el.style, room = (el.closest(".o-p2") || el).getBoundingClientRect().width, size = parseFloat(getComputedStyle(el).fontSize);
      var least = Math.min(size, force && el.matches("h1") ? 8 : force || el.matches(".o-lineups h2") ? 11 : 18), wide = function () {
        s.overflowWrap = "normal"; s.width = "min-content";
        var w = el.getBoundingClientRect().width;
        s.overflowWrap = s.width = "";
        return w;
      };
      for (var w = wide(); w > room - 1 && size > least; w = wide()) {
        size = Math.max(least, Math.min(size - 1, Math.floor(size * (room - 1) / w)));
        s.setProperty("font-size", size + "px", force ? "important" : "");
      }
      if (!s.length) el.removeAttribute("style");
    });
  }
  function topHTML(d, L, o) {
    var from = fromPrice(L), n = t(d.name);
    var size = n.length > 64 ? "len-xl" : n.length > 40 ? "len-l" : n.length > 22 ? "len-m" : "";
    var big = o.poster && n ? ' style="font-size:' + fitted(n.split(/[\s-]+/), n.length > 64 ? 52 : n.length > 40 ? 68 : n.length > 22 ? 92 : 128) + 'px"' : "";
    return (o.stamp ? '<p class="o-stamp">Made-up example. Not a real band.</p>' : "") +
      '<header class="o-top"><div>' + (n ? '<h1 class="' + size + '" dir="auto"' + big + '>' + esc(n) + "</h1>" : o.ghost ? '<h1 class="o-ghost">Your band&#39;s name</h1>' : "") +
      (t(d.line) ? '<p class="o-line" dir="auto">' + esc(d.line) + "</p>" : "") + "</div>" +
      (from || t(d.area) ? '<div class="o-from">' + (from ? "<p>from <b>" + esc(from) + "</b></p>" : "") + (t(d.area) ? '<p dir="auto">' + esc(d.area) + "</p>" : "") + "</div>" : "") + "</header>";
  }
  function lineupsHTML(L) {
    if (!L.length) return "";
    var cols = L.length === 4 ? 4 : Math.min(L.length, 3);
    return '<div class="o-lineups" style="--cols:' + cols + '">' + L.map(function (l) {
      return "<section>" + (t(l.name) ? '<h2 dir="auto">' + esc(l.name) + "</h2>" : "") + (t(l.price) ? '<p class="o-price">' + fromTag(l.price) + esc(amount(l.price)) + "</p>" : "") +
        (t(l.players) ? '<p dir="auto">' + esc(l.players) + "</p>" : "") +
        (t(l.space) || t(l.power) ? '<p class="o-need">' + [t(l.space) && "Space " + l.space, t(l.power) && "Power " + l.power].filter(Boolean).map(esc).join("<br>") + "</p>" : "") + "</section>";
    }).join("") + "</div>";
  }
  function moments(d) {
    return d.moments.map(function (m, i) { return { name: MOMENTS[i], length: lenText(m.length), songs: songs(m) }; })
      .filter(function (m) { return m.length || m.songs.length; });
  }
  function lenHTML(v) {
    if (!v) return "";
    var m = v.match(/^(\d+(?: × \d+)?) (min|mins|minutes|hr|hrs|hours?)$/i);
    if (m) return "<b>" + esc(m[1]) + "</b><span>" + esc(m[2]) + "</span>";
    return '<b class="' + (v.length > 7 ? "wordy" : "") + '">' + esc(v) + "</b>";
  }
  /* Songs read down each column. The columns are built here because Safari does not print CSS columns. */
  function songCols(list, cols) {
    var each = Math.ceil(list.length / cols), out = "";
    for (var i = 0; i < list.length; i += each) out += "<span>" + list.slice(i, i + each).map(function (s) { return "<span>" + esc(s) + "</span>"; }).join("") + "</span>";
    return '<p class="o-songs" dir="auto">' + out + "</p>";
  }
  function dayHTML(M, cols) {
    if (!M.length) return "";
    return '<ol class="o-day">' + M.map(function (m) {
      return '<li><div class="o-len">' + lenHTML(m.length) + '</div><div class="o-what"><h3>' + esc(m.name) + "</h3>" + (cols && m.songs.length ? songCols(m.songs, cols) : "") + "</div></li>";
    }).join("") + "</ol>";
  }
  function footHTML(d, o) {
    var room = [t(d.loadin) && "Load-in: " + d.loadin, t(d.outdoor) && "Outdoors: " + d.outdoor, t(d.bring) && "We bring: " + d.bring].filter(Boolean);
    var V = d.videos.filter(function (v) { return t(v.url); });
    var link = function (text, url) { var shown = /^mailto:/.test(url) ? breakable(text).replace(/\./g, ".<wbr>") : breakable(text); return o.links && url ? '<a href="' + esc(url) + '">' + shown + "</a>" : shown; };
    var book = [t(d.email) && link(t(d.email), mailto(d.email)), t(d.phone) && phones(d.phone).map(function (n) { return link(n, tel(n)); }).join(" "), t(d.web) && link(shownUrl(d.web), href(d.web))].filter(Boolean);
    if (!room.length && !V.length && !book.length) return o.ghost ? '<footer class="o-foot"><section class="o-book o-ghost"><h2>Book us</h2><p>Your email, phone or website</p></section></footer>' : "";
    return '<div class="o-spacer"></div><footer class="o-foot' + (!room.length && !V.length ? " o-foot--only" : "") + '">' +
      (room.length ? "<section><h2>For the venue</h2>" + room.map(function (r) { return '<p dir="auto">' + esc(r) + "</p>"; }).join("") + "</section>" : "") +
      (V.length ? "<section><h2>Watch</h2>" + V.map(function (v) { return '<p dir="auto">' + (t(v.label) ? esc(v.label) + "<br>" : "") + link(shownUrl(v.url), href(v.url)) + "</p>"; }).join("") + "</section>" : "") +
      (book.length ? '<section class="o-book"' + (o.poster && !room.length && !V.length ? ' style="font-size:' + fitted([t(d.email), t(d.phone), shownUrl(d.web)], o.solo ? 56 : 44) + 'px"' : "") + '><h2>Book us</h2>' + book.map(function (b) { return "<p>" + b + "</p>"; }).join("") + "</section>" : "") + "</footer>";
  }
  function songPageHTML(d, sets, n) {
    return '<header class="o-p2"><h2 dir="auto">' + esc(t(d.name) || "Our") + (n ? ": more songs" : ": songs") + "</h2><p>" + esc(t(d.email) || t(d.phone) || shownUrl(d.web)) + "</p></header>" +
      sets.map(function (m) {
        return '<div class="o-set"><h3>' + esc(m.name) + (m.cont ? ", continued" : "") + (m.length && !m.cont ? " <i>" + esc(m.length) + "</i>" : "") + "</h3>" + songCols(m.songs, 3) + "</div>";
      }).join("");
  }

  var ruler;
  /* one page as it will print: its words fitted, and its height */
  function lay(html, cls, f) {
    if (!ruler) { ruler = document.createElement("div"); ruler.setAttribute("aria-hidden", "true"); ruler.style.cssText = "position:absolute;left:-12000px;top:0;visibility:hidden"; document.body.appendChild(ruler); }
    ruler.innerHTML = '<div class="sheet ' + cls + '" style="min-height:0;width:' + 794 / f + 'px">' + html + "</div>";
    fitWords(ruler);
    var p = { html: ruler.firstChild.innerHTML, cls: cls, f: f, h: ruler.firstChild.offsetHeight * f };
    ruler.innerHTML = "";
    return p;
  }
  function shrink(html, cls) {
    for (var f = 1; f >= 0.839; f = Math.round((f - 0.02) * 100) / 100) { var p = lay(html, cls, f); if (p.h <= LIMIT) return p; }
    return null;
  }
  /* fills one song page at a time, so every page carries the band's name and a contact */
  function songPages(d, M) {
    var left = M.filter(function (m) { return m.songs.length; }), pages = [], cur = [];
    var part = function (m, from, to, cont) { return { name: m.name, length: m.length, songs: m.songs.slice(from, to), cont: cont }; };
    var fits = function (sets) { return lay(songPageHTML(d, sets, pages.length), "", 1).h <= LIMIT; };
    while (left.length) {
      var m = left.shift();
      if (fits(cur.concat([m]))) { cur.push(m); continue; }
      var lo = 0, hi = m.songs.length - 1;
      while (lo < hi) { var mid = Math.ceil((lo + hi) / 2); if (fits(cur.concat([part(m, 0, mid, m.cont)]))) lo = mid; else hi = mid - 1; }
      if (lo < 6 && cur.length) { left.unshift(m); }          /* no stub of a moment at the foot of a page */
      else { lo = Math.max(1, lo); cur.push(part(m, 0, lo, m.cont)); if (lo < m.songs.length) left.unshift(part(m, lo, m.songs.length, true)); }
      pages.push(cur); cur = [];
    }
    if (cur.length) pages.push(cur);
    return pages.map(function (sets, i) { return lay(songPageHTML(d, sets, i), "", 1); });
  }

  /* Venue notes too long for page 1 go on in pages of their own. We cut them, so every browser prints the number
     of pages we say and none is blank. null: page 1 is too long even without them. */
  var NOTES = [["loadin", "Load-in"], ["outdoor", "Outdoors"], ["bring", "We bring"]];
  function spill(body, d, o) {
    var words = [];
    NOTES.forEach(function (n) { (t(d[n[0]]).match(/\S{1,40}\s*/g) || []).forEach(function (w) { words.push({ k: n[0], w: w }); }); });
    var cut = function (from, to) {
      var c = Object.assign({}, d, { loadin: "", outdoor: "", bring: "" });
      words.slice(from, to).forEach(function (x) { c[x.k] += x.w; });
      return c;
    };
    var first = function (to) { return lay(body + footHTML(cut(0, to), o), "dense", 0.84); };
    var page = function (from, to) {
      var c = cut(from, to);
      return lay('<header class="o-p2"><h2 dir="auto">' + esc(t(d.name) || "Our") + ": for the venue</h2><p>" + esc(t(d.email) || t(d.phone) || shownUrl(d.web)) + "</p></header>" +
        NOTES.map(function (n) {
          return t(c[n[0]]) ? '<p class="o-note" dir="auto">' + n[1] + (from && words[from - 1].k === n[0] ? ", continued" : "") + ": " + esc(c[n[0]]) + "</p>" : "";
        }).join(""), "", 1);
    };
    var most = function (from, height) {
      var lo = from, hi = words.length;
      while (lo < hi) { var mid = Math.ceil((lo + hi) / 2); if (height(mid) <= LIMIT) lo = mid; else hi = mid - 1; }
      return lo;
    };
    var n = most(0, function (to) { return first(to).h; }), pages = [first(n)];
    if (pages[0].h > LIMIT) return null;
    while (n < words.length) {
      var to = Math.max(n + 1, most(n, function (x) { return page(n, x).h; }));
      pages.push(page(n, to)); n = to;
    }
    return pages;
  }

  /* The whole long-sheet rule lives here:
     1 full size  2 tighter, four song columns  3 shrink down to 84%  4 kit on page 1, songs on page 2+ */
  function plan(d, o) {
    var L = d.lineups.filter(any), M = moments(d), hasSongs = M.some(function (m) { return m.songs.length; });
    if (isBlank(d)) {
      return { pages: [{ cls: "", f: 1, html: o.ghost ? topHTML(d, L, o) + '<div class="o-blankmid">Your lineups, your day and your songs<br>appear here as you type.</div>' + footHTML(d, o)
        : '<p style="font-size:18px">Nothing to print yet. Add your band name and one way to reach you, then print again.</p>' }], kind: "blank", count: 1 };
    }
    var body = function (cols) { return topHTML(d, L, o) + lineupsHTML(L) + dayHTML(M, cols); };
    var full = body(3) + footHTML(d, o), p;
    if (!M.length) {
      var po = Object.assign({ poster: true, solo: !L.length }, o), big = topHTML(d, L, po) + lineupsHTML(L) + footHTML(d, po), pc = "roomy poster" + (po.solo ? " solo" : "");
      p = lay(big, pc, 1);
      if (p.h <= LIMIT) return { pages: [p], kind: "fits", count: 1 };
    }
    p = lay(full, "roomy", 1);
    if (p.h > LIMIT) p = lay(full, "", 1);
    if (p.h <= LIMIT) return { pages: [p], kind: "fits", count: 1 };
    full = body(4) + footHTML(d, o);
    p = shrink(full, "dense");
    if (p) return { pages: [p], kind: "tight", count: 1 };
    if (!hasSongs) {
      var kit = spill(body(4), d, o);
      if (kit) return { pages: kit, kind: kit.length > 1 ? "over" : "tight", count: kit.length };
      p = lay(full, "dense", 0.84); return { pages: [p], kind: "over", count: Math.ceil(p.h / LIMIT) };
    }
    var first = body(0) + '<p class="o-more">Song list starts on the next page.</p>' + footHTML(d, o);
    var p1 = shrink(first, "") || shrink(first, "dense") || lay(first, "dense", 0.84);
    var front = p1.h > LIMIT && spill(body(0) + '<p class="o-more">Song list follows.</p>', d, o);
    var rest = songPages(d, M);
    return { pages: (front || [p1]).concat(rest), kind: "two", count: (front ? front.length : Math.max(1, Math.ceil(p1.h / LIMIT))) + rest.length };
  }
  function sheetTag(p, extra) { return '<div class="sheet ' + p.cls + '" style="--fit:' + p.f + ";zoom:" + p.f + ";width:" + (794 / p.f) + "px;min-height:" + (1056 / p.f) + 'px"' + (extra || "") + ">" + p.html + "</div>"; }
  function message(r) {
    if (r.kind === "blank") return "";
    if (r.kind === "fits") return "Fits on one page.";
    if (r.kind === "tight") return "Fits on one page, set a little tighter.";
    if (r.kind === "two") return "Too long for one page, so it prints on " + r.count + ": your kit first, then the song list. Cut songs to get back to one.";
    return "Too long for one page: it prints on " + r.count + ". Shorten the venue notes or remove a lineup.";
  }

  function scalePages(root) {
    (root || document).querySelectorAll(".bpk-pages").forEach(function (box) {
      box.querySelectorAll(".bpk-page").forEach(function (pg) {
        var w = pg.clientWidth; if (w) pg.firstElementChild.style.setProperty("--s", w);
        var inner = pg.firstElementChild; if (w && inner) inner.style.zoom = Math.min(1, w / 794);
      });
    });
  }
  function pagesHTML(r) {
    return r.pages.map(function (p, i) {
      return (r.pages.length > 1 ? '<p class="bpk-pageno">Page ' + (i + 1) + "</p>" : "") + '<div class="bpk-page"><div>' + sheetTag(p) + "</div></div>";
    }).join("");
  }
  var painting, paintTook = 0;
  /* After a key press: at once while drawing is quick, else when the typing pauses, so a long song list does not
     slow the keys. The draft is saved on every key either way. */
  function paintSoon() {
    if (paintTook < 30) return paint();
    clearTimeout(painting); painting = setTimeout(paint, 500);
  }
  function paint() {
    clearTimeout(painting);
    var began = performance.now();
    var out = plan(S, { ghost: false, links: true });
    /* with a name and a contact the preview is the printed sheet without its links: no need to lay it out twice */
    var view = t(S.name) && (t(S.email) || t(S.phone) || t(S.web))
      ? { pages: out.pages.map(function (p) { return { cls: p.cls, f: p.f, html: p.html.replace(/<\/?a\b[^>]*>/g, "") }; }) }
      : plan(S, { ghost: true, links: false });
    document.querySelectorAll("[data-mine]").forEach(function (el) { el.innerHTML = pagesHTML(view); });
    $("print-root").innerHTML = out.pages.map(function (p) { return sheetTag(p); }).join("");
    var msg = message(out);
    document.querySelectorAll(".bpk-fitmsg").forEach(function (e) { e.textContent = msg; e.toggleAttribute("data-long", out.kind === "two" || out.kind === "over"); });
    scalePages();
    paintTook = performance.now() - began;
  }

  /* ---------- the form ---------- */
  var open = {}, asking = "";
  function field(label, path, o) {
    o = o || {};
    var id = "f-" + path.replace(/\./g, "-"), v = path.split(".").reduce(function (x, k) { return x[k]; }, S);
    var at = ' class="k-input" id="' + id + '" data-k="' + path + '" autocomplete="off" dir="auto"' + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : "") + (o.attr || "");
    var ctl = o.rows ? "<textarea" + at + ' rows="' + o.rows + '">' + esc(v) + "</textarea>" : "<input" + at + ' type="' + (o.type || "text") + '" value="' + esc(v) + '">';
    return '<div class="k-field ' + (o.cls || "") + '"><label class="k-label' + (o.hide ? " k-vh" : "") + '" for="' + id + '">' + esc(label) + "</label>" + ctl + "</div>";
  }
  function isOpen(key) { return !!open[key]; }
  /* what a closed group holds; refresh() writes it into the group's summary */
  function foldNote(key) {
    var l = S.lineups[key.slice(4)], n;
    if (/^need/.test(key)) return l ? [t(l.space), t(l.power)].filter(Boolean).join(", ") : "";
    if (key === "about") return [t(S.line), t(S.area)].filter(Boolean).join(", ");
    if (key === "venue") { n = [S.loadin, S.outdoor, S.bring].filter(t).length; return n ? n + " filled" : ""; }
    if (key === "videos") { n = S.videos.filter(any).length; return n ? n + (n === 1 ? " link" : " links") : ""; }
    return "";
  }
  function fold(key, title, inner) {
    return '<details class="bpk-fold" data-fold="' + key + '"' + (isOpen(key) ? " open" : "") + "><summary><b>" + title + '</b></summary><div class="bpk-fold-in">' + inner + "</div></details>";
  }
  function confirmBox(question, yes, act, i) {
    return '<div class="bpk-confirm" role="group" aria-label="' + esc(question) + '"><span>' + esc(question) + '</span><button type="button" class="k-btn k-btn--ghost" data-act="' + act + '" data-i="' + i + '">' + yes + '</button><button type="button" class="k-btn" data-act="keep" data-from="' + act + '" data-i="' + i + '">Keep it</button></div>';
  }
  function removeBtn(kind, i, label) {
    if (asking === kind + ":" + i) return confirmBox("Remove " + label + "?", "Yes, remove", "drop-" + kind, i);
    return '<button type="button" class="bpk-text bpk-text--quiet" data-act="ask-' + kind + '" data-i="' + i + '">Remove ' + (kind === "lineup" ? "this lineup" : "this video") + "</button>";
  }
  function songsLabel(i) { var n = songs(S.moments[i]).length; return n ? n + (n === 1 ? " song" : " songs") : "Songs"; }

  function formHTML() {
    var h = '<p class="bpk-warn" id="nosave" hidden>This browser is not saving your draft. Print or copy it before you close the tab.</p><p class="bpk-ready" id="ready" role="status"></p><button type="button" class="bpk-text bpk-back" id="backbtn" data-act="bring-back" hidden>Bring back what you cleared</button>';
    h += '<section class="bpk-sec" aria-labelledby="h-basics"><h2 class="bpk-h2" id="h-basics">The basics</h2>' +
      field("Band name", "name", { cls: "bpk-name", ph: "Your band's name" }) +
      '<div class="bpk-2">' + field("Email", "email", { type: "email", ph: "you@example.com" }) + field("Phone", "phone", { type: "tel" }) + "</div>" +
      field("Website or socials", "web", { ph: "example.com/yourband", attr: ' inputmode="url" spellcheck="false"' }) +
      '<p class="bpk-hint">One way to reach you is enough.</p></section>';

    h += '<section class="bpk-sec" aria-labelledby="h-who"><h2 class="bpk-h2" id="h-who">Who can play <span class="bpk-opt">optional</span></h2>' + S.lineups.map(function (l, i) {
      var p = "lineups." + i + ".";
      var head = '<legend class="k-vh">Lineup ' + (i + 1) + "</legend>" +
        '<div class="bpk-l1">' + field("Lineup", p + "name", { ph: "e.g. Trio" }) + field("From price", p + "price", { ph: "e.g. $900" }) + "</div>" +
        field("Who plays", p + "players", { ph: "e.g. voice, guitar, bass", rows: 1 });
      var need = fold("need" + i, "Space and power", '<div class="bpk-2">' + field("Space needed", p + "space", { ph: "e.g. 8 × 6 ft" }) + field("Power needed", p + "power", { ph: "e.g. 1 outlet" }) + "</div>");
      return '<fieldset class="bpk-line">' + head + '<div class="bpk-rowfoot">' + need + (S.lineups.length > 1 ? removeBtn("lineup", i, t(l.name) || "lineup " + (i + 1)) : "") + "</div></fieldset>";
    }).join("") + '<button type="button" class="k-btn k-btn--ghost k-btn--sm bpk-add" data-act="add-lineup">Add a lineup</button></section>';

    h += '<section class="bpk-sec" aria-labelledby="h-day"><h2 class="bpk-h2" id="h-day">The day, in order <span class="bpk-opt">optional</span></h2>' +
      '<p class="bpk-hint">Set length in minutes (2 × 45 works), songs, or both. Empty moments do not print. A very long list moves to page 2.</p><ol class="bpk-day">' + S.moments.map(function (m, i) {
        var p = "moments." + i + ".", on = isOpen("songs" + i);
        return "<li><h3>" + MOMENTS[i] + "</h3>" + field(MOMENTS[i] + " set length", p + "length", { ph: "min", cls: "bpk-len", hide: true }) +
          '<button type="button" class="bpk-text bpk-songsbtn" data-act="songs" data-i="' + i + '" aria-expanded="' + on + '" aria-controls="songs-' + i + '" aria-label="' + songsLabel(i) + ", " + MOMENTS[i] + '">' + songsLabel(i) + "</button>" +
          '<div class="bpk-songs" id="songs-' + i + '"' + (on ? "" : " hidden") + ">" + field(MOMENTS[i] + " songs", p + "songs", { rows: 4, hide: true, ph: "One song per line. You can paste a whole list." }) + "</div></li>";
      }).join("") + "</ol></section>";

    h += '<section class="bpk-sec" aria-labelledby="h-more"><h2 class="bpk-h2" id="h-more">More <span class="bpk-opt">optional</span></h2><div class="bpk-folds">' +
      fold("about", "About you", field("One line about you", "line", { rows: 2, ph: "What you play, and for whom" }) + field("Where you play", "area", { ph: "e.g. up to 90 miles" })) +
      fold("venue", "What the venue should know", field("Load-in", "loadin", { rows: 1, ph: "e.g. 90 minutes before guests" }) + field("Outdoors we need", "outdoor", { rows: 1, ph: "e.g. a roof and a dry floor" }) + field("We bring", "bring", { rows: 1, ph: "e.g. our own PA and lights" })) +
      fold("videos", "Videos", S.videos.map(function (v, i) {
        return '<div class="bpk-2">' + field("What it shows", "videos." + i + ".label", { ph: "e.g. full band, live" }) + field("Link", "videos." + i + ".url", { ph: "example.com/video", attr: ' inputmode="url" spellcheck="false"' }) + "</div>" + (S.videos.length > 1 ? removeBtn("video", i, "video " + (i + 1)) : "");
      }).join("") + '<button type="button" class="k-btn k-btn--ghost k-btn--sm bpk-add" data-act="add-video">Add a video</button>') + "</div></section>";

    h += '<div class="bpk-actions"><button type="button" class="k-btn" data-act="print">Print or save as PDF</button><button type="button" class="k-btn k-btn--ghost" data-act="copy">Copy as text</button><span class="bpk-status" id="status" role="status"></span></div>' +
      '<p class="bpk-fitmsg" role="status"></p><div class="bpk-end">' +
      (asking === "clear" ? confirmBox("Clear everything you typed?", "Yes, clear it", "clear", 0) : '<button type="button" class="bpk-text bpk-text--quiet" id="clearbtn" data-act="ask-clear">Clear the form</button>') + "</div>";
    return h;
  }
  function renderForm() { $("form").innerHTML = formHTML(); refresh(); }
  /* everything that changes while typing, without redrawing the fields */
  function refresh() {
    var name = !!t(S.name), reach = !!(t(S.email) || t(S.phone) || t(S.web)), r = $("ready");
    if (!r) return;
    var msg = name && reach ? (S.lineups.some(any) ? "Ready to print. Everything else is optional." : "Ready to print. A lineup with a price is worth adding.")
      : name ? "Add an email, phone or website, then print." : reach ? "Add your band name, then print." : "To print you need a band name and one way to reach you.";
    if (r.textContent !== msg) r.textContent = msg;
    r.toggleAttribute("data-ok", name && reach);
    S.moments.forEach(function (m, i) { var b = document.querySelector('[data-act="songs"][data-i="' + i + '"]'); if (b) { b.textContent = songsLabel(i); b.setAttribute("aria-label", songsLabel(i) + ", " + MOMENTS[i]); } });
    document.querySelectorAll("#form [data-fold]").forEach(function (f) {
      var note = foldNote(f.getAttribute("data-fold")), sum = f.querySelector("summary"), el = sum.querySelector("i");
      if (!note) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement("i"); sum.append(" ", el); }
      if (el.textContent !== note) el.textContent = note;
    });
    var empty = isBlank(S);
    if ($("clearbtn")) $("clearbtn").hidden = empty;
    if ($("backbtn")) $("backbtn").hidden = !(empty && backup);
    $("nosave").hidden = !memoryOnly;
  }
  var sayTimer;
  function say(msg) { var s = $("status"); s.textContent = msg; clearTimeout(sayTimer); sayTimer = setTimeout(function () { s.textContent = ""; }, 5000); }
  function focusOn(sel) { var el = document.querySelector("#form " + sel); if (el) el.focus(); }
  function unmark() {
    var p = $("err"); if (p) p.remove();
    document.querySelectorAll("#form [aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); el.removeAttribute("aria-describedby"); });
  }
  /* the reason sits under the field, wherever the Print button was pressed from */
  function mark(id, msg) {
    unmark();
    var el = $(id), p = document.createElement("p");
    p.id = "err"; p.className = "bpk-err"; p.setAttribute("role", "alert"); p.textContent = msg;
    el.after(p); el.setAttribute("aria-invalid", "true"); el.setAttribute("aria-describedby", "err"); el.focus();
  }

  function asText() {
    var o = [], L = S.lineups.filter(any);
    [S.name, S.line, S.area].forEach(function (x) { if (t(x)) o.push(t(x)); });
    if (L.length) { o.push("", "LINEUPS"); L.forEach(function (l) { o.push([t(l.name), t(l.players), t(l.price) && (/\d/.test(l.price) ? "from " : "") + amount(l.price), t(l.space) && "space " + t(l.space), t(l.power) && "power " + t(l.power)].filter(Boolean).join(" | ")); }); }
    moments(S).forEach(function (m) { o.push("", (m.name + (m.length ? " (" + m.length + ")" : "")).toUpperCase()); o.push.apply(o, m.songs); });
    var room = [t(S.loadin) && "Load-in: " + t(S.loadin), t(S.outdoor) && "Outdoors: " + t(S.outdoor), t(S.bring) && "We bring: " + t(S.bring)].filter(Boolean);
    if (room.length) o.push.apply(o, ["", "FOR THE VENUE"].concat(room));
    var V = S.videos.filter(function (v) { return t(v.url); });
    if (V.length) { o.push("", "WATCH"); V.forEach(function (v) { o.push([t(v.label), href(v.url) || t(v.url)].filter(Boolean).join(": ")); }); }
    var book = [t(S.email), t(S.phone), t(S.web)].filter(Boolean);
    if (book.length) o.push.apply(o, ["", "BOOK US"].concat(book));
    return o.join("\n").trim();
  }

  /* one dialog, two uses: the made-up example, or the band's own sheet at a size it can be read */
  function showSheet(btn, own) {
    var dlg = $("example");
    $("example-title").textContent = own ? "Your sheet" : "A made-up example";
    $("example-note").textContent = own ? "Check every word and link before you send it." : "Not a real band. Your form has not changed, and printing still prints your own sheet.";
    $("example-pages").innerHTML = pagesHTML(plan(own ? S : EXAMPLE, own ? { ghost: true, links: false } : { stamp: true, links: false }));
    dlg.showModal(); dlg.scrollTop = 0; scalePages(dlg); fitWords(dlg, true);
    dlg.onclose = function () { btn.focus(); };
  }

  document.addEventListener("input", function (e) {
    var k = e.target.getAttribute && e.target.getAttribute("data-k");
    if (!k) return;
    var a = k.split("."), last = a.pop();
    a.reduce(function (x, key) { return x[key]; }, S)[last] = e.target.value;
    unmark();
    save(); paintSoon(); refresh();
  });
  document.addEventListener("change", function (e) { if (e.target.getAttribute && e.target.getAttribute("data-k")) paint(); });
  document.addEventListener("toggle", function (e) {
    var key = e.target.getAttribute && e.target.getAttribute("data-fold");
    if (key) open[key] = e.target.open;
    scalePages();
  }, true);
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(".bpk-jump")) {
      e.preventDefault(); var see = $("see"); see.open = true; scalePages(); see.scrollIntoView(); see.querySelector("summary").focus({ preventScroll: true }); return;
    }
    var b = e.target.closest && e.target.closest("[data-act]");
    if (!b) return;
    var act = b.getAttribute("data-act"), i = +b.getAttribute("data-i");
    if (act === "example" || act === "read") return showSheet(b, act === "read");
    if (act === "close-example") return $("example").close();
    if (act === "songs") {
      var on = b.getAttribute("aria-expanded") !== "true";
      open["songs" + i] = on; b.setAttribute("aria-expanded", on); $("songs-" + i).hidden = !on;
      if (on) focusOn('[data-k="moments.' + i + '.songs"]');
      return;
    }
    if (act === "print") {
      if (!t(S.name)) return mark("f-name", "Add your band name first.");
      if (!(t(S.email) || t(S.phone) || t(S.web))) return mark("f-email", "Add an email, phone or website first.");
      paint(); if (window.ksCount) window.ksCount("press-kit"); window.print(); return;
    }
    if (act === "copy") {
      if (isBlank(S)) return say("Nothing to copy yet.");
      var fail = function () { say("Could not copy. Print or save as PDF instead."); };
      if (!navigator.clipboard) return fail();
      navigator.clipboard.writeText(asText()).then(function () { say("Copied."); if (window.ksCount) window.ksCount("press-kit"); }, fail);
      return;
    }
    if (act === "ask-clear") { asking = "clear"; renderForm(); paint(); focusOn('[data-act="keep"]'); return; }
    if (act === "ask-lineup" || act === "ask-video") {
      var kind = act.slice(4), item = S[kind + "s"][i];
      if (!any(item)) { act = "drop-" + kind; }
      else { asking = kind + ":" + i; renderForm(); paint(); focusOn('[data-act="keep"]'); return; }
    }
    if (act === "keep") {
      var from = b.getAttribute("data-from"); asking = ""; renderForm(); paint();
      focusOn(from === "clear" ? "#clearbtn" : '[data-act="ask-' + from.slice(5) + '"][data-i="' + i + '"]'); return;
    }
    asking = "";
    var at = null;
    if (act === "clear") { setBackup(S); S = blank(); open = {}; at = '[data-k="name"]'; }
    if (act === "bring-back" && backup) { S = backup; setBackup(null); open = {}; at = '[data-k="name"]'; }
    if (act === "add-lineup") { S.lineups.push(lineup()); at = '[data-k="lineups.' + (S.lineups.length - 1) + '.name"]'; }
    if (act === "drop-lineup") { S.lineups.splice(i, 1); delete open["need" + i]; at = '[data-act="add-lineup"]'; }
    if (act === "add-video") { S.videos.push(video()); at = '[data-k="videos.' + (S.videos.length - 1) + '.label"]'; }
    if (act === "drop-video") { S.videos.splice(i, 1); at = '[data-act="add-video"]'; }
    save(); renderForm(); paint();
    if (at) focusOn(at);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && asking) { var k = document.querySelector('[data-act="keep"]'); if (k) k.click(); }
  });
  /* another tab saved: show its draft here too, so the two cannot overwrite each other */
  window.addEventListener("storage", function (e) {
    if (!store || (e.key !== KEY && e.key !== BACK)) return;
    var id = document.activeElement && document.activeElement.id;
    S = load(KEY) || blank(); backup = load(BACK); memoryOnly = !store; renderForm(); paint();
    if (id && $(id)) $(id).focus();
  });
  window.addEventListener("beforeunload", function (e) { if (memoryOnly && !isBlank(S)) { e.preventDefault(); e.returnValue = ""; } });
  var TITLE = document.title;
  window.addEventListener("beforeprint", function () { paint(); document.title = (t(S.name) || "Band") + " - press kit"; });
  window.addEventListener("afterprint", function () { document.title = TITLE; });
  window.addEventListener("resize", function () { scalePages(); if ($("example").open) fitWords($("example"), true); });

  $("tool").innerHTML = '<div class="bpk-grid"><div><form id="form" class="k-card bpk-card" onsubmit="return false" novalidate></form>' +
    '<div class="bpk-phone"><details class="bpk-fold" id="see" data-fold="see"><summary>See the sheet as it will print</summary><button type="button" class="k-btn k-btn--ghost k-btn--sm bpk-read" data-act="read" aria-haspopup="dialog">Read it larger</button><div class="bpk-pages" data-mine></div><p class="bpk-fitmsg" aria-hidden="true"></p></details></div></div>' +
    '<aside class="bpk-side" aria-label="Preview"><div class="bpk-cap"><h2>Your sheet as it will print</h2><button type="button" class="k-btn k-btn--ghost k-btn--sm" data-act="read" aria-haspopup="dialog">Read it larger</button><button type="button" class="k-btn k-btn--ghost k-btn--sm" data-act="print">Print or save as PDF</button></div><div class="bpk-pages" data-mine></div><p class="bpk-fitmsg" aria-hidden="true"></p></aside></div>';
  renderForm(); paint();
  if (document.fonts) document.fonts.ready.then(paint);
  document.querySelector(".bpk-headbtns").hidden = false;
  document.documentElement.classList.add("bpk-live");     /* from here the page prints the sheet, not the form */
})();
