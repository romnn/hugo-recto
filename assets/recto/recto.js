"use strict";

const root = document.documentElement;

// Color theme: "system" removes the attribute so the stylesheet follows the operating system.
const THEME_KEY = "recto-theme";

function storedTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "system";
  } catch {
    return "system";
  }
}

function applyTheme(choice) {
  if (choice === "light" || choice === "dark") {
    root.dataset.theme = choice;
  } else {
    delete root.dataset.theme;
  }
  for (const button of document.querySelectorAll("[data-theme-choice]")) {
    button.setAttribute("aria-pressed", String(button.dataset.themeChoice === choice));
  }
}

for (const button of document.querySelectorAll("[data-theme-choice]")) {
  button.addEventListener("click", () => {
    const choice = button.dataset.themeChoice;
    try {
      if (choice === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, choice);
    } catch {}
    applyTheme(choice);
  });
}
applyTheme(storedTheme());

// Shows for a moment that a copy succeeded; see `.is-copied`.
function showCopied(element) {
  element.classList.add("is-copied");
  setTimeout(() => element.classList.remove("is-copied"), 1600);
}

// Copy buttons: a code block copies its code, all of it even while collapsed, and any other button
// copies its `data-copy` text.
for (const button of document.querySelectorAll(".code__copy, [data-copy]")) {
  button.addEventListener("click", async () => {
    const text = button.dataset.copy ?? button.closest(".code")?.querySelector(".code__body")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    showCopied(button);
  });
}

// "Copy page" copies the page's Markdown copy.
// Safari lets a click write to the clipboard only while the write starts within the click, so the
// write is handed the text still to be fetched instead of waiting for it.
// Where copying fails, a link to the Markdown takes the button's place.
for (const button of document.querySelectorAll("[data-copy-page]")) {
  button.addEventListener("click", async () => {
    const text = fetch(button.dataset.copyPage).then(async (response) => {
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return new Blob([await response.text()], { type: "text/plain" });
    });
    try {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]);
    } catch {
      button.hidden = true;
      button.nextElementSibling.hidden = false;
      return;
    }
    showCopied(button);
  });
}

// A section's `#` link also copies the section's address, while the page still follows it.
// A click with a modifier, such as one opening a new tab, is left to the browser.
// The status region tells assistive technology what the note beside the link shows.
const status = document.getElementById("recto-status");
for (const anchor of document.querySelectorAll(".prose .anchor")) {
  anchor.addEventListener("click", (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    navigator.clipboard.writeText(anchor.href).then(
      () => {
        showCopied(anchor);
        if (status) {
          // A message the same as the last one is not announced again, so the region empties first.
          status.textContent = "";
          setTimeout(() => {
            status.textContent = "Link copied";
          }, 50);
        }
      },
      () => {},
    );
  });
}

// A collapsed code block shows all of its lines, and its first ones again, at the button below it.
for (const button of document.querySelectorAll(".code__more")) {
  const block = button.closest(".code");
  const label = button.querySelector("span");
  const collapsedText = label.textContent;
  button.addEventListener("click", () => {
    const expanded = !block.classList.toggle("code--collapsed");
    button.setAttribute("aria-expanded", String(expanded));
    label.textContent = expanded ? "Show fewer lines" : collapsedText;
    // Collapsing from far below would leave the reader past the block.
    if (!expanded) button.scrollIntoView({ block: "nearest" });
  });
}

// Tabs: picking one picks the same choice in every group of the same key, and is remembered for
// later pages.
// The stored choice wins where a group has it; otherwise a group keeps its first tab.
const TABS_KEY = "recto-tabs";

function storedTabs() {
  try {
    return JSON.parse(localStorage.getItem(TABS_KEY)) ?? {};
  } catch {
    return {};
  }
}

function tabsOf(group) {
  return [...group.querySelectorAll(":scope > [role='tablist'] > [role='tab']")];
}

function showTab(group, choice) {
  const tabs = tabsOf(group);
  if (!tabs.some((tab) => tab.dataset.choice === choice)) return;
  for (const tab of tabs) {
    const selected = tab.dataset.choice === choice;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  }
}

function pickTab(tab) {
  const key = tab.closest(".tabs").dataset.group;
  for (const group of document.querySelectorAll(`.tabs[data-group="${CSS.escape(key)}"]`)) {
    showTab(group, tab.dataset.choice);
  }
  try {
    localStorage.setItem(TABS_KEY, JSON.stringify({ ...storedTabs(), [key]: tab.dataset.choice }));
  } catch {}
}

const chosenTabs = storedTabs();
for (const group of document.querySelectorAll(".tabs")) {
  const choice = chosenTabs[group.dataset.group];
  if (choice) showTab(group, choice);
  const list = group.querySelector(":scope > [role='tablist']");
  list.addEventListener("click", (event) => {
    const tab = event.target.closest("[role='tab']");
    if (tab) pickTab(tab);
  });
  // The arrow keys move between the tabs and pick the one they reach, and Home and End go to the
  // first and the last, as the WAI-ARIA tabs pattern has it.
  list.addEventListener("keydown", (event) => {
    const tabs = tabsOf(group);
    const at = tabs.indexOf(event.target);
    const next = {
      ArrowLeft: at - 1,
      ArrowRight: at + 1,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (at < 0 || next === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const tab = tabs[(next + tabs.length) % tabs.length];
    tab.focus();
    pickTab(tab);
  });
}

// Links within the page glide to their target once the reader starts clicking; see
// `html[data-clicked]`. The capture phase sets it before the click's own scroll starts.
document.addEventListener(
  "click",
  () => {
    document.documentElement.dataset.clicked = "";
  },
  { capture: true, once: true },
);

// Mark each side of inline code that a selection runs across, so that side takes the selection's
// color, and code whose text is wholly selected; see `code[data-selected]`.
const inlineCode = [...document.querySelectorAll(".prose :not(pre) > code")].map((code) => {
  // At the end of a paragraph or cell the browser paints its own line-end mark where the code's
  // right side is, so that side is never marked there.
  const block = code.closest("p, li, td, th, dt, dd, h1, h2, h3, h4, h5, h6, blockquote");
  const rest = document.createRange();
  rest.setStartAfter(code);
  if (block) rest.setEnd(block, block.childNodes.length);
  return { code, endsBlock: block !== null && rest.toString().trim() === "" };
});
if (inlineCode.length > 0) {
  document.addEventListener("selectionchange", () => {
    const selection = getSelection();
    const range = selection && !selection.isCollapsed ? selection.getRangeAt(0) : null;
    for (const { code, endsBlock } of inlineCode) {
      // A side is selected when the selection reaches past it, beyond the code's own text.
      const left = range !== null && range.comparePoint(code, 0) === 0;
      const right = range !== null && !endsBlock && range.comparePoint(code, code.childNodes.length) === 0;
      const whole = range !== null && selection.containsNode(code, false);
      const marks = [left && "left", right && "right", whole && "whole"].filter(Boolean).join(" ");
      if (marks) code.dataset.selected = marks;
      else delete code.dataset.selected;
    }
  });
}

// "On this page": one marker spans the entries of every section in view, so it slides along as
// the page scrolls and no section is ever passed over.
// A section runs from its heading to the next one, and the last one to the end of the page text.
const tocNav = document.querySelector(".toc > nav");
const prose = document.querySelector(".prose");
if (tocNav && prose) {
  const entries = [...tocNav.querySelectorAll("a[href^='#']")]
    .map((link) => ({ link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1))) }))
    .filter(({ heading }) => heading);
  const marker = document.createElement("span");
  marker.className = "toc__marker";
  marker.setAttribute("aria-hidden", "true");
  tocNav.append(marker);

  const update = () => {
    // The window's visible part starts below the top bar, which the scroll padding accounts for.
    const viewTop = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const viewBottom = window.innerHeight;
    const textEnd = prose.getBoundingClientRect().bottom;
    const enough = 3 * parseFloat(getComputedStyle(prose).lineHeight);
    const inView = entries.filter(({ heading }, index) => {
      const start = heading.getBoundingClientRect().top;
      const end = entries[index + 1]?.heading.getBoundingClientRect().top ?? textEnd;
      // A section counts once a few lines of it show, or all of it when it is shorter than that;
      // a heading the browser scrolled to can sit a fraction of a pixel above the window's top.
      const shown = Math.min(end, viewBottom) - Math.max(start, viewTop);
      return shown > 0 && shown >= Math.min(enough, end - start) - 1;
    });
    // The section the address points at is marked as the current one while it is in view.
    const target = decodeURIComponent(location.hash.slice(1));
    for (const { link } of entries) link.removeAttribute("aria-current");
    inView.find(({ heading }) => heading.id === target)?.link.setAttribute("aria-current", "location");

    const first = inView[0]?.link;
    const last = inView[inView.length - 1]?.link;
    marker.classList.toggle("is-shown", Boolean(first));
    if (!first) return;
    // The marker is placed within the list, which scrolls on its own when it is taller than the
    // window.
    const origin = tocNav.getBoundingClientRect().top - tocNav.scrollTop;
    const top = first.getBoundingClientRect().top - origin;
    marker.style.transform = `translateY(${top}px)`;
    marker.style.height = `${last.getBoundingClientRect().bottom - origin - top}px`;

    // Keep the first marked entry in the list's view, with a few entries' room on either side so
    // it never sits against an edge.
    const box = tocNav.getBoundingClientRect();
    const firstBox = first.getBoundingClientRect();
    const room = 3 * firstBox.height;
    if (firstBox.top < box.top + room) tocNav.scrollTop -= box.top + room - firstBox.top;
    else if (firstBox.bottom > box.bottom - room) tocNav.scrollTop += firstBox.bottom - (box.bottom - room);
  };

  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  window.addEventListener("hashchange", schedule);
  // Fonts and images that load late move the headings.
  window.addEventListener("load", schedule);
  update();
}

// Close the menu drawer when one of its links is followed on the same page.
const menuToggle = document.getElementById("recto-menu");
document.querySelector(".sidebar")?.addEventListener("click", (event) => {
  if (event.target.closest("a") && menuToggle) menuToggle.checked = false;
});

// Search: the dialog matches the query against search.json, the index Hugo writes, and previews the
// selected result; `openSearch` opens it, optionally with a query to run.
let openSearch = null;
const dialog = document.getElementById("recto-search");
if (dialog) {
  const input = dialog.querySelector("input");
  const results = dialog.querySelector(".search__results");
  const preview = dialog.querySelector(".search__preview");
  const status = dialog.querySelector(".search__message");
  const RECENT_KEY = "recto-recent-searches";
  const LIMIT = 20;
  // A name documented with `def` shows braces and its kind, the first word of its id, such as
  // "flag" for `flag-config`.
  const GLYPHS = { page: "¶", heading: "#" };
  let hits = [];
  let selected = -1;

  // The index's pages become records in one pass over their HTML: a page's lead, the text before
  // its first section, each section, from a heading with an id at the top level of the page to the
  // next one, and each name documented with `def`, which belongs to the record it is written in.
  // Tabs and other nested content stay with the section that holds them.
  const records = (pages) => {
    const all = [];
    for (const page of pages) {
      const template = document.createElement("template");
      template.innerHTML = page.html;
      // Controls, line numbers and text for assistive technology are neither searched nor shown.
      template.content.querySelectorAll("button, .anchor, .code__lines, .visually-hidden, [role='tablist']").forEach((element) => element.remove());
      const trail = page.trail ? `${page.trail} › ${page.title}` : page.title;
      let section = { kind: "page", title: page.title, crumb: page.trail || "Page", url: page.url, blocks: [] };
      const sections = [section];
      let parent = null;
      for (const block of template.content.children) {
        const level = /^H[2-6]$/.test(block.tagName) && block.id ? Number(block.tagName[1]) : 0;
        if (level === 0) {
          if (block.tagName !== "H1") section.blocks.push(block);
          continue;
        }
        if (level === 2) parent = null;
        const title = block.textContent.trim();
        section = { kind: "heading", title, crumb: parent ? `${trail} › ${parent}` : trail, url: `${page.url}#${block.id}`, blocks: [block] };
        sections.push(section);
        if (level === 2) parent = title;
      }
      for (const record of sections) {
        record.text = record.blocks.map((block) => block.textContent).join(" ").replace(/\s+/g, " ").trim();
        all.push(record);
        const crumb = record.kind === "page" ? trail : `${trail} › ${record.title}`;
        for (const block of record.blocks) {
          for (const name of block.querySelectorAll(".def[id] > code")) {
            const id = name.parentElement.id;
            all.push({ kind: id.split("-")[0], title: name.textContent, crumb, url: `${page.url}#${id}`, section: record, text: "" });
          }
        }
      }
    }
    return all;
  };

  // The index loads once a page, on the first open or when the reader points at a search button,
  // and asks the server whether it changed; a failed load is tried again on the next open.
  let engine = null;
  const load = () => {
    engine ??= Promise.all([
      import(dialog.dataset.minisearch),
      fetch(dialog.dataset.index, { cache: "no-cache" }).then((response) => {
        if (!dialog.dataset.index || !response.ok) throw new Error("no search index");
        return response.json();
      }),
    ]).then(([{ default: MiniSearch }, pages]) => {
      const all = records(pages);
      const words = new MiniSearch({
        // Breadcrumbs only place a result, so a word in a section's name does not rank every page below it.
        fields: ["title", "text"],
        searchOptions: {
          prefix: true,
          // An edit per three letters, up to two, so a swapped pair such as `hlep` still finds
          // `help`, while short words must be spelled right.
          fuzzy: (term) => (term.length < 3 ? false : Math.min(2, Math.ceil(term.length / 3))),
          boost: { title: 3 },
        },
      });
      words.addAll(all.map(({ title, text }, id) => ({ id, title, text })));
      return { all, words };
    });
    engine.catch(() => {
      engine = null;
    });
    return engine;
  };

  const recent = () => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY)) ?? [];
    } catch {
      return [];
    }
  };

  const remember = (query) => {
    const queries = [query, ...recent().filter((other) => other !== query)].slice(0, 5);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(queries));
    } catch {}
  };

  // The name a title is looked up by: `--config <path>` is `config`.
  const bare = (title) => title.toLowerCase().replace(/^-+/, "").replace(/\s+<[^>]*>$/, "").trim();

  // Where the query's letters occur in order in `text`, as start and end offsets, when they lie
  // close enough together to mean something: `unkfld` in `unknown-fields`.
  // The first occurrence of each letter is taken, which is enough for names this short.
  const subsequence = (text, query) => {
    const lower = text.toLowerCase();
    const ranges = [];
    let at = 0;
    for (const letter of query.toLowerCase().replace(/\s+/g, "")) {
      at = lower.indexOf(letter, at);
      if (at < 0) return null;
      if (ranges.length > 0 && ranges[ranges.length - 1] === at) ranges[ranges.length - 1] = at + 1;
      else ranges.push(at, at + 1);
      at += 1;
    }
    const span = ranges[ranges.length - 1] - ranges[0];
    return span <= 3 * query.length ? { ranges, span } : null;
  };

  // The ranges of `text` that hold any of the words.
  const occurrences = (text, words) => {
    const pattern = wordPattern(words);
    return pattern ? [...text.matchAll(pattern)].flatMap((found) => [found.index, found.index + found[0].length]) : [];
  };

  const wordPattern = (words) => {
    const escaped = words.filter((word) => word.length > 1).map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    return escaped.length > 0 ? new RegExp(escaped.join("|"), "gi") : null;
  };

  // The results, best first: a name or heading the query spells exactly; then records holding
  // every word of the query, or the start of each; then names and headings holding its letters in
  // order; then records that only match with a typo.
  // `#` before a query searches headings alone.
  // Each destination is listed once, at its best place.
  const match = ({ all, words }, query) => {
    let needle = query.trim();
    const headingsOnly = needle.startsWith("#");
    if (headingsOnly) needle = needle.slice(1).trim();
    if (!needle) return headingsOnly ? all.filter((record) => record.kind === "heading").map((record) => ({ record, ranges: [], terms: [] })) : [];
    const allowed = (record) => !headingsOnly || record.kind === "heading";
    const queryWords = needle.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const tiers = [[], [], [], []];

    const exact = bare(needle);
    all.forEach((record) => {
      if (allowed(record) && bare(record.title) === exact) {
        tiers[0].push({ record, ranges: [0, record.title.length], terms: queryWords });
      }
    });
    for (const result of words.search(needle, headingsOnly ? { fields: ["title"] } : {})) {
      const record = all[result.id];
      if (!allowed(record)) continue;
      // A typo shows as a matched word that starts with none of the query's words.
      const lexical = queryWords.every((word) => result.terms.some((term) => term.startsWith(word)));
      tiers[lexical ? 1 : 3].push({ record, ranges: occurrences(record.title, result.terms), terms: result.terms });
    }
    const letters = [];
    all.forEach((record) => {
      if (!allowed(record)) return;
      const found = subsequence(record.title, needle);
      if (found) letters.push({ record, ranges: found.ranges, terms: queryWords, span: found.span });
    });
    letters.sort((a, b) => a.span - b.span || a.record.title.length - b.record.title.length);
    tiers[2] = letters;

    const seen = new Set();
    return tiers.flat().filter((hit) => !seen.has(hit.record.url) && seen.add(hit.record.url)).slice(0, LIMIT);
  };

  // Text with `<mark>` around the given ranges, flattened start and end offsets.
  const marked = (text, ranges) => {
    const fragment = document.createDocumentFragment();
    let at = 0;
    for (let i = 0; i < ranges.length; i += 2) {
      if (ranges[i] < at) continue;
      fragment.append(text.slice(at, ranges[i]), Object.assign(document.createElement("mark"), { textContent: text.slice(ranges[i], ranges[i + 1]) }));
      at = ranges[i + 1];
    }
    fragment.append(text.slice(at));
    return fragment;
  };

  // A result is a link, so a middle click or ⌘-click opens it as any link does; a recent search
  // has no address and runs again instead.
  const row = (index, glyph, title, crumb) => {
    const option = document.createElement("a");
    option.id = `recto-search-${index}`;
    option.className = "search__hit";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.tabIndex = -1;
    const name = Object.assign(document.createElement("span"), { className: "search__title" });
    name.append(title);
    const text = Object.assign(document.createElement("span"), { className: "search__text" });
    text.append(name, Object.assign(document.createElement("span"), { className: "search__crumb", textContent: crumb }));
    const mark = Object.assign(document.createElement("span"), { className: "search__glyph", textContent: glyph });
    mark.setAttribute("aria-hidden", "true");
    option.append(mark, text);
    return option;
  };

  const list = (options) => {
    status.textContent = "";
    results.replaceChildren(...options);
    input.setAttribute("aria-expanded", String(options.length > 0));
    select(options.length > 0 ? 0 : -1);
  };

  // A message, such as finding nothing, stands in for the results, and the status region it is
  // shown in announces it.
  const message = (text) => {
    hits = [];
    list([]);
    status.textContent = text;
  };

  const render = async () => {
    const query = input.value;
    if (query.trim() === "") {
      hits = recent().map((recentQuery) => ({ query: recentQuery }));
      list(hits.map((hit, index) => row(index, "↺", hit.query, "Recent search")));
      return;
    }
    // Until this query's results are in, Enter has nothing to open, rather than a result or a
    // recent search of an earlier query.
    hits = [];
    list([]);
    let loaded;
    try {
      loaded = await load();
    } catch {
      if (input.value === query) message("Search could not load its index.");
      return;
    }
    // A later keystroke has already searched.
    if (input.value !== query) return;
    hits = match(loaded, query);
    if (hits.length === 0) {
      message(`Nothing found for “${query.trim()}”.`);
      return;
    }
    list(
      hits.map((hit, index) => {
        const { kind, title, crumb, url } = hit.record;
        const option = row(index, GLYPHS[kind] ?? "{}", marked(title, hit.ranges), GLYPHS[kind] ? crumb : `${kind} · ${crumb}`);
        option.href = url;
        return option;
      }),
    );
  };

  const select = (index) => {
    const options = results.querySelectorAll("[role='option']");
    selected = options.length === 0 ? -1 : (index + options.length) % options.length;
    options.forEach((option, i) => option.setAttribute("aria-selected", String(i === selected)));
    if (selected < 0) {
      input.removeAttribute("aria-activedescendant");
      preview.replaceChildren();
      return;
    }
    input.setAttribute("aria-activedescendant", options[selected].id);
    options[selected].scrollIntoView({ block: "nearest" });
    showPreview(hits[selected]);
  };

  // Opens the selected result, in a new tab when asked, or runs a recent search again.
  const open = (newTab) => {
    const hit = hits[selected];
    if (!hit) return;
    if (hit.query !== undefined) {
      input.value = hit.query;
      render();
      return;
    }
    remember(input.value.trim());
    if (newTab) {
      window.open(hit.record.url, "_blank", "noopener");
    } else {
      dialog.close();
      location.href = hit.record.url;
    }
  };

  // The preview shows the section a result comes from, with the query's words marked, scrolled to
  // a documented name's own row or to the first mark.
  // Its code is plain; the page itself has it highlighted.
  const showPreview = (hit) => {
    const section = hit?.record?.section ?? hit?.record;
    if (!section?.blocks) {
      preview.replaceChildren();
      return;
    }
    const prose = document.createElement("div");
    prose.className = "prose";
    prose.append(...section.blocks.map((block) => block.cloneNode(true)));
    const id = decodeURIComponent(hit.record.url.split("#")[1] ?? "");
    if (hit.record.section) prose.querySelector(`[id="${CSS.escape(id)}"]`)?.closest("tr, li, p")?.classList.add("is-target");
    // Every tab and line shows, and the page's ids would repeat the page's own.
    prose.querySelectorAll("[hidden]").forEach((element) => element.removeAttribute("hidden"));
    prose.querySelectorAll(".code--collapsed").forEach((element) => element.classList.remove("code--collapsed"));
    prose.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    // Links point where they do on their own page, `#decoding` included, not on the page open now.
    const source = new URL(hit.record.url.split("#")[0], location.href);
    // A malformed link stays as written rather than blanking the whole preview.
    prose.querySelectorAll("a[href]").forEach((link) => {
      const href = link.getAttribute("href");
      if (URL.canParse(href, source)) link.href = new URL(href, source).href;
    });
    const pattern = wordPattern(hit.terms);
    if (pattern) {
      const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const ranges = [...node.data.matchAll(pattern)].flatMap((found) => [found.index, found.index + found[0].length]);
        if (ranges.length > 0) node.replaceWith(marked(node.data, ranges));
      }
    }
    preview.replaceChildren(prose);
    // A documented name's own row comes before any earlier mention of it.
    const first = prose.querySelector(".is-target") ?? prose.querySelector("mark");
    preview.scrollTop = first ? first.getBoundingClientRect().top - preview.getBoundingClientRect().top - 32 : 0;
  };

  openSearch = (query) => {
    if (!dialog.open) {
      if (menuToggle) menuToggle.checked = false;
      dialog.showModal();
    }
    if (query !== undefined) input.value = query;
    input.select();
    render();
  };

  input.addEventListener("input", render);
  input.addEventListener("keydown", (event) => {
    // Keys that compose text, such as Enter choosing a candidate, belong to the input method.
    if (event.isComposing || event.keyCode === 229) return;
    const control = event.ctrlKey && !event.metaKey && !event.altKey;
    if (event.key === "ArrowDown" || event.key === "ArrowUp" || (control && (event.key === "n" || event.key === "p"))) {
      event.preventDefault();
      select(selected + (event.key === "ArrowDown" || event.key === "n" ? 1 : -1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      open(event.ctrlKey || event.metaKey);
    } else if (control && (event.key === "u" || event.key === "d")) {
      event.preventDefault();
      preview.scrollBy({ top: ((event.key === "d" ? 1 : -1) * preview.clientHeight) / 2 });
    }
  });
  // The first Esc clears the query, and the next one closes the dialog.
  dialog.addEventListener("cancel", (event) => {
    if (input.value === "") return;
    event.preventDefault();
    input.value = "";
    input.focus();
    render();
  });
  preview.addEventListener("click", (event) => {
    if (event.target.closest("a[href]") && !(event.ctrlKey || event.metaKey || event.shiftKey)) dialog.close();
  });
  results.addEventListener("pointermove", (event) => {
    const option = event.target.closest("[role='option']");
    const index = [...results.children].indexOf(option);
    if (option && index !== selected) select(index);
  });
  results.addEventListener("click", (event) => {
    const option = event.target.closest("[role='option']");
    if (!option) return;
    // A click that opens a new tab leaves the dialog as it is.
    if (option.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0)) return;
    event.preventDefault();
    select([...results.children].indexOf(option));
    open(false);
  });

  for (const trigger of document.querySelectorAll("[data-search-open]")) {
    trigger.addEventListener("click", () => openSearch());
    trigger.addEventListener("pointerenter", () => load().catch(() => {}), { once: true });
    trigger.addEventListener("focus", () => load().catch(() => {}), { once: true });
  }

  // The 404 page offers to search for what the missing address names, such as "generate code" for
  // /docs/generate-code/index.html.
  const missing = document.querySelector("[data-search-missing]");
  if (missing) {
    const path = location.pathname.startsWith(dialog.dataset.baseUrl)
      ? location.pathname.slice(dialog.dataset.baseUrl.length)
      : location.pathname;
    const words = path
      .split("/")
      .map((segment) => {
        try {
          return decodeURIComponent(segment);
        } catch {
          return segment;
        }
      })
      .map((segment) => segment.replace(/\.[a-z0-9]+$/i, ""))
      .filter((segment) => segment.trim() !== "" && segment !== "index");
    const term = (words.at(-1) ?? "").replace(/[-_\s]+/g, " ").trim();
    if (term) {
      missing.textContent = `Search for “${term}”`;
      missing.hidden = false;
      missing.addEventListener("click", () => openSearch(term));
    }
  }
}

// A click on a dialog's backdrop lands on the dialog element itself, and closes it.
for (const modal of document.querySelectorAll("dialog")) {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
}

const shortcuts = document.getElementById("recto-shortcuts");
for (const trigger of document.querySelectorAll("[data-shortcuts-open]")) {
  trigger.addEventListener("click", () => shortcuts?.showModal());
}

// Keyboard shortcuts: `/` and Ctrl-K or ⌘K search, `?` lists the shortcuts, and the left and right
// arrows follow the links to the previous and next page.
// None applies while a dialog is open, which keeps its own keys, such as Esc, or to keys that
// compose text, which belong to the input method.
// The single keys apply only while the page itself has the keyboard: not while the reader types or
// a widget such as a tab list or a scrolling code block uses the keys.
document.addEventListener("keydown", (event) => {
  if (event.isComposing || event.keyCode === 229) return;
  if (event.defaultPrevented || document.querySelector("dialog[open]")) return;
  if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    openSearch?.();
    return;
  }
  const target = event.target;
  const typing = target.isContentEditable || target.closest?.("input, textarea, select");
  const widget =
    target !== document.body && (target.closest?.("[role='tablist']") || target.scrollWidth > target.clientWidth);
  if (typing || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "/") {
    event.preventDefault();
    openSearch?.();
  } else if (event.key === "?") {
    event.preventDefault();
    shortcuts?.showModal();
  } else if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && !event.shiftKey && !widget) {
    // The arrows may be extending or moving through a selection.
    const selection = getSelection();
    if (selection && !selection.isCollapsed) return;
    const link = document.querySelector(`.pager a[rel='${event.key === "ArrowLeft" ? "prev" : "next"}']`);
    if (link) {
      event.preventDefault();
      link.click();
    }
  }
});
