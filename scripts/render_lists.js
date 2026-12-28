// Prints, as JSON, the lists that /library, /blog and /games draw with scripts, so the build can put them in
// the HTML for readers without scripts. It runs each page's own scripts on its own data files against a
// stand-in document, so there is no second copy of the markup or of the data.
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const PUBLIC = path.join(__dirname, "..", "public");
const PAGES = {
  library: ["shelves", "count"],
  blog: ["introCount", "legend", "featured", "listHeading", "shownCount", "postList"],
  games: ["madeFeature", "loveGrid"],
};

// Anything the lists do not depend on: every property and call answers with itself.
function anything() {
  const self = new Proxy(function () {}, {
    get: (t, key) => key === Symbol.toPrimitive ? () => "" : key === "length" ? 0 : key === "forEach" ? () => {} : self,
    set: () => true,
    apply: () => self,
    construct: () => self,
  });
  return self;
}

function element() {
  const own = { innerHTML: "", textContent: "", value: "", style: {}, setAttribute() {}, getAttribute: () => null,
    appendChild() {}, addEventListener() {}, closest: () => element(), querySelectorAll(selector) {
      if (selector !== "a[data-cats]") return [];
      return [...own.innerHTML.matchAll(/<a [^>]*?data-cats="([^"]*)" data-ext="(\d)"/g)].map(([, cats, ext]) =>
        ({ style: {}, getAttribute: (name) => name === "data-cats" ? cats : ext }));
    } };
  return own;
}

function render(name) {
  const html = fs.readFileSync(path.join(PUBLIC, name + ".html"), "utf8");
  const found = {};
  const document = new Proxy({
    getElementById: (id) => found[id] || (found[id] = element()),
    createElement: element, querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
  }, { get: (t, key) => key in t ? t[key] : anything() });
  const sandbox = { document, location: { pathname: "/" + name, search: "", hash: "" }, URLSearchParams,
    navigator: { platform: "" }, setTimeout() {}, setInterval() {}, clearTimeout() {}, clearInterval() {},
    requestAnimationFrame() {}, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    localStorage: anything(), sessionStorage: anything(), history: anything(), CSS: anything(),
    IntersectionObserver: anything(), MutationObserver: anything(), ResizeObserver: anything() };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const [, src, code] of html.matchAll(/<script(?: src="([^"]*)")?>([\s\S]*?)<\/script>/g)) {
    const file = src && path.join(PUBLIC, src.split("?")[0]);
    vm.runInContext(file ? fs.readFileSync(file, "utf8") : code, sandbox, { filename: file || name + ".html" });
  }
  return Object.fromEntries(PAGES[name].map((id) => {
    const el = found[id], text = el && (el.innerHTML || el.textContent);
    if (!text) throw new Error(`/${name}: nothing was drawn into #${id}`);
    return [id, el.innerHTML || el.textContent.replace(/&/g, "&amp;").replace(/</g, "&lt;")];
  }));
}

process.stdout.write(JSON.stringify(Object.fromEntries(Object.keys(PAGES).map((name) => [name, render(name)]))));
