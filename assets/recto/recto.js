"use strict";

const root = document.documentElement;

// The id an address's fragment names; a fragment that is not valid percent-encoding, such as one
// for the id `rate-%`, names the id as written.
const idOf = (fragment) => {
  try {
    return decodeURIComponent(fragment);
  } catch {
    return fragment;
  }
};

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

// The commands of a shell session, without their `$ ` prompts: each line that starts with one, and
// each line after a command line that ends in an unescaped `\`, as illumine reads them; empty when
// there are none.
function sessionCommands(session) {
  const commands = [];
  let continued = false;
  for (const line of session.split("\n")) {
    if (!continued && !line.startsWith("$ ")) continue;
    commands.push(continued ? line : line.slice(2));
    continued = line.match(/\\*$/)[0].length % 2 === 1;
  }
  return commands.join("\n");
}

// Copy buttons: a code block copies its code, all of it even while collapsed, a shell session only
// its commands, unless it has none, and any other button copies its `data-copy` text.
for (const button of document.querySelectorAll(".code__copy, [data-copy]")) {
  button.addEventListener("click", async () => {
    const block = button.closest(".code");
    const code = block?.querySelector(".code__body")?.textContent ?? "";
    const text =
      button.dataset.copy ?? ((block?.dataset.lang === "console" && sessionCommands(code)) || code);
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

// Shows the panel's tab, without changing the reader's remembered choice.
function showPanel(panel) {
  const tab = document.getElementById(panel.getAttribute("aria-labelledby"));
  showTab(panel.parentElement, tab.dataset.choice);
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

// An address of something inside a tab, such as a documented name, shows that tab.
function revealTarget() {
  const target = location.hash ? document.getElementById(idOf(location.hash.slice(1))) : null;
  let panel = target?.closest(".tabs__panel[hidden]");
  if (!panel) return;
  for (; panel; panel = panel.parentElement.closest(".tabs__panel[hidden]")) showPanel(panel);
  target.scrollIntoView();
}
window.addEventListener("hashchange", revealTarget);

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
// Only code that runs inside a line is marked. A site may lay code out as a box of its own, such as
// a command row that scrolls sideways, and a strip reaching past such a box would make it scroll.
const inlineCode = [...document.querySelectorAll(".prose :not(pre) > code")]
  .filter((code) => getComputedStyle(code).display === "inline")
  .map((code) => {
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
    .map((link) => ({ link, heading: document.getElementById(idOf(link.hash.slice(1))) }))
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
    const target = idOf(location.hash.slice(1));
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

// Marking the query's words, shared by the search's rows and preview and the page a result opens.
// A pattern matches any of the words at the start of a word, and takes the whole word, so `show`
// marks all of `ShowPetById`.
// The index and the query are split into the same words: they end at spaces, punctuation and
// symbols, so `--format=json|yaml` holds "format", "json" and "yaml".
const WORD = "[^\\s\\p{Z}\\p{P}\\p{S}]";
const wordsOf = (text) => text.match(new RegExp(`${WORD}+`, "gu")) ?? [];
const wordPattern = (words) => {
  const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return escaped.length > 0 ? new RegExp(`(?<!${WORD})(?:${escaped.join("|")})${WORD}*`, "giu") : null;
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

// Controls, line numbers, text for assistive technology and "On this page" are left out of what
// the search matches, shows and marks.
const CONTROLS = "button, .anchor, .code__lines, .visually-hidden, [role='tablist'], .toc-inline";

// Marks the words of `pattern` wherever they occur in the text under `root`.
// Only text is wrapped, so the elements that color code stay as they are; the marks are returned.
const markIn = (root, pattern) => {
  const marks = [];
  if (!pattern) return marks;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (!walker.currentNode.parentElement.closest(CONTROLS)) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const ranges = [...node.data.matchAll(pattern)].flatMap((found) => [found.index, found.index + found[0].length]);
    if (ranges.length === 0) continue;
    const fragment = marked(node.data, ranges);
    marks.push(...fragment.querySelectorAll("mark"));
    node.replaceWith(fragment);
  }
  return marks;
};

// A result opens its page with the query's words in a `highlight` parameter, and the page marks
// them in the section it opens at, or in all its text without a section, then drops the parameter
// from the address so a copied link stays clean.
// Esc takes the marks away again.
let highlights = [];
const highlighted = new URL(location.href);
const highlightWords = highlighted.searchParams.get("highlight");
if (highlightWords !== null) {
  const text = document.querySelector(".prose");
  let blocks = text ? [...text.children].filter((block) => !block.matches(".toc-inline")) : [];
  const target = location.hash && document.getElementById(idOf(location.hash.slice(1)));
  // The section runs from the heading at or above the target to the next heading of its level or
  // a higher one.
  const isHeading = (block) => /^H[2-6]$/.test(block.tagName);
  let heading = blocks.find((block) => target && block.contains(target));
  while (heading && !isHeading(heading)) heading = heading.previousElementSibling;
  if (heading) {
    const start = blocks.indexOf(heading);
    const end = blocks.findIndex((block, index) => index > start && isHeading(block) && block.tagName <= heading.tagName);
    blocks = blocks.slice(start, end < 0 ? undefined : end);
  }
  const words = wordsOf(highlightWords);
  const pattern = wordPattern(words);
  highlights = blocks.flatMap((block) => markIn(block, pattern));
  // Each tab group shows the tab that holds the most of the words the text outside the tabs lacks,
  // then the most of all words, and stays as it is when no other tab holds more.
  const wordsIn = (marks) => {
    const text = marks.map((mark) => mark.textContent).join(" ");
    return words.filter((word) => wordPattern([word]).test(text));
  };
  const outside = wordsIn(highlights.filter((mark) => !mark.closest(".tabs")));
  const held = (panel) => {
    const found = wordsIn([...panel.querySelectorAll("mark")]);
    // A word that is missing outside outweighs all that are not.
    return found.length + words.length * found.filter((word) => !outside.includes(word)).length;
  };
  for (const group of document.querySelectorAll(".tabs")) {
    const panels = [...group.querySelectorAll(":scope > .tabs__panel")];
    const shown = panels.find((panel) => !panel.hidden);
    const best = panels.reduce((best, panel) => (held(panel) > held(best) ? panel : best), shown);
    if (best !== shown) showPanel(best);
  }
  highlighted.searchParams.delete("highlight");
  history.replaceState(history.state, "", highlighted);
}
// After the words, because the address alone says which tab a documented name is in.
revealTarget();

// Search: the dialog matches the query against search.json, the index Hugo writes, and previews the
// selected result; `openSearch` opens it, optionally with a query to run.
let openSearch = null;
const dialog = document.getElementById("recto-search");
if (dialog) {
  const input = dialog.querySelector("input");
  const results = dialog.querySelector(".search__results");
  const preview = dialog.querySelector(".search__preview");
  const status = dialog.querySelector(".search__message");
  const count = dialog.querySelector(".search__count");
  const RECENT_KEY = "recto-recent-searches";
  const LIMIT = 20;
  // Queries are kept short, so a pasted page cannot make matching slow; the 404 page's search,
  // which sets the query itself, shares the limit.
  const QUERY_LIMIT = 100;
  input.maxLength = QUERY_LIMIT;
  const GLYPHS = { page: "¶", heading: "#", name: "{}" };
  let hits = [];
  let previewed = null;
  let selected = -1;

  // Splits a page's text into its lead, the text before its first heading, and its sections, each
  // from a heading with an id at the top level of the text to the next one; nested content, such as
  // tabs, stays with the section that holds it.
  // The arrow of a link that leaves the site is left out as well: its word joiner would count as a
  // letter and make the link's last word another word.
  const split = (root) => {
    root.querySelectorAll(`${CONTROLS}, .external__arrow`).forEach((element) => element.remove());
    let part = { id: "", level: 1, heading: null, blocks: [] };
    const parts = [part];
    for (const block of [...root.children]) {
      const level = /^H[2-6]$/.test(block.tagName) && block.id ? Number(block.tagName[1]) : 0;
      if (level === 0) {
        if (block.tagName !== "H1") part.blocks.push(block);
        continue;
      }
      part = { id: block.id, level, heading: block, blocks: [block] };
      parts.push(part);
    }
    return parts;
  };

  // A record is a place the search finds: a page, which its lead stands for; a section of it; or a
  // name, which is either a section whose heading is all code, such as a configuration key, or a
  // name documented with `def`, found by the name alone.
  // Every section is marked as a heading, a code heading included, for the search of headings.
  const records = (pages) => {
    const all = [];
    for (const page of pages) {
      const template = document.createElement("template");
      template.innerHTML = page.html;
      const trail = page.trail ? `${page.trail} › ${page.title}` : page.title;
      let parent = null;
      for (const { id, level, heading, blocks } of split(template.content)) {
        let record;
        if (heading) {
          if (level === 2) parent = null;
          const title = heading.textContent.trim().normalize("NFC");
          const code = heading.children.length === 1 && heading.firstElementChild.tagName === "CODE" && heading.firstElementChild.textContent.trim() === title;
          record = { kind: code ? "name" : "heading", heading: true, title, trail: parent ? `${trail} › ${parent}` : trail, url: `${page.url}#${id}` };
          if (level === 2) parent = title;
        } else {
          record = { kind: "page", title: page.title.normalize("NFC"), trail: page.trail, url: page.url };
        }
        record.text = blocks.map((block) => block.textContent).join(" ").replace(/\s+/g, " ").trim().normalize("NFC");
        all.push(record);
        const where = heading ? `${record.trail} › ${record.title}` : trail;
        for (const block of blocks) {
          for (const name of block.querySelectorAll(".def[id] > code")) {
            all.push({ kind: "name", title: name.textContent.normalize("NFC"), trail: where, url: `${page.url}#${name.parentElement.id}`, text: "" });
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
      import(dialog.dataset.fzf),
      fetch(dialog.dataset.index, { cache: "no-cache" }).then((response) => {
        if (!dialog.dataset.index || !response.ok) throw new Error("no search index");
        return response.json();
      }),
    ]).then(([{ default: MiniSearch }, { Fzf }, pages]) => {
      const all = records(pages);
      const words = new MiniSearch({
        // Breadcrumbs only place a result, so a word in a section's name does not rank every page below it.
        fields: ["title", "text"],
        tokenize: wordsOf,
        searchOptions: { prefix: true, boost: { title: 3 } },
      });
      words.addAll(all.map(({ title, text }, id) => ({ id, title, text })));
      const names = new Fzf(all, { selector: (record) => record.title, casing: "smart-case" });
      return { all, words, names };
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

  // How many slips turn one word into the other, where a slip is a letter added, dropped, changed,
  // or swapped with its neighbour: `hlep` is one slip from `help`.
  const slips = (a, b) => {
    const rows = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j += 1) rows[0][j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      for (let j = 1; j <= b.length; j += 1) {
        const change = a[i - 1] === b[j - 1] ? 0 : 1;
        rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + change);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1);
        }
      }
    }
    return rows[a.length][b.length];
  };

  // A name without its argument: `--config <path>` is `--config`.
  const withoutArgument = (title) => title.replace(/\s+<[^>]*>$/, "");

  // The name a title is looked up by: `--config <path>` is `config`.
  const bare = (title) => withoutArgument(title).toLowerCase().replace(/^-+/, "").trim();

  // The words of a title, split at separators, case humps and digits: `ShowPetById` is "Show",
  // "Pet", "By", "Id", and `unknown-fields` is "unknown", "fields".
  const titleWords = (text) =>
    [...text.matchAll(/\p{Lu}+(?=\p{Lu}\p{Ll})|\p{Lu}?\p{Ll}+|\p{Lu}+|\p{N}+|\p{L}+/gu)].map((found) => ({
      at: found.index,
      text: found[0].toLowerCase(),
    }));

  // Whether fzf's match of a title is a real abbreviation: it enters every word it touches at the
  // word's first letter, as `unkfld` does "unknown-fields", and skips no more letters inside those
  // words than it matches.
  // Letters picked from the middle of words, as `test` from "What exists today", or spread thin
  // across them, as `test` from "TypeScript", make a weak match that is left out.
  const abbreviates = (title, positions) => {
    let skipped = 0;
    for (const { at, text } of titleWords(title)) {
      const inside = [...positions].filter((position) => position >= at && position < at + text.length);
      if (inside.length === 0) continue;
      if (Math.min(...inside) !== at) return false;
      skipped += Math.max(...inside) - at + 1 - inside.length;
    }
    return skipped <= positions.size;
  };

  // Positions of matched letters as start and end offsets of each run.
  const runs = (positions) =>
    [...positions]
      .sort((a, b) => a - b)
      .reduce((ranges, position) => {
        if (ranges[ranges.length - 1] === position) ranges[ranges.length - 1] += 1;
        else ranges.push(position, position + 1);
        return ranges;
      }, []);

  // The ranges of `text` that hold any of the words.
  const occurrences = (text, words) => {
    const pattern = wordPattern(words);
    return pattern ? [...text.matchAll(pattern)].flatMap((found) => [found.index, found.index + found[0].length]) : [];
  };

  // The results, best first: a name or heading the query spells exactly; then records holding
  // every word of the query, or the start of each; then names and headings fzf matches, in fzf's
  // order, unless the match is weak.
  // Only when nothing matched comes the last try: records holding the words with a typo, whose
  // corrected words are marked.
  // `#` before a query searches headings alone.
  // Each destination is listed once, at its best place.
  const match = ({ all, words, names }, query) => {
    // The index's titles and text are composed (NFC) when it is read, so the query is too.
    let needle = query.slice(0, QUERY_LIMIT).trim().normalize("NFC");
    const headingsOnly = needle.startsWith("#");
    if (headingsOnly) needle = needle.slice(1).trim();
    const allowed = (record) => !headingsOnly || record.heading;
    if (!needle) return all.filter(allowed).map((record) => ({ type: "result", record, ranges: [], terms: [] }));
    const queryWords = [...new Set(wordsOf(needle.toLowerCase()))];

    const exact = bare(needle);
    const spelled = all
      .filter((record) => allowed(record) && bare(record.title) === exact)
      .map((record) => ({ type: "result", record, ranges: [0, withoutArgument(record.title).length], terms: queryWords }));
    const settings = { combineWith: "AND", fields: headingsOnly ? ["title"] : undefined, filter: (result) => allowed(all[result.id]) };
    const found = ({ id }, terms) => ({ type: "result", record: all[id], ranges: occurrences(all[id].title, terms), terms });
    // Words as typed match whole or by their start.
    // A result keeps them as typed, since its page shows the tab that holds the most of them, and
    // one typed word may start several words of a record.
    const worded = words.search(needle, { ...settings, prefix: true }).map((result) => found(result, queryWords));
    const abbreviated = names
      .find(needle.replace(/\s+/g, ""))
      .filter(({ item, positions }) => allowed(item) && abbreviates(item.title, positions))
      .map(({ item, positions }) => ({ type: "result", record: item, ranges: runs(positions), terms: queryWords }));
    // A word with a typo is a word of the index one slip away, or two for a word of eight letters or
    // more; words under three letters must be spelled right.
    // A record must hold such a word for every typed word, and fewer slips in all rank higher, so a
    // correctly typed word beats a correction of it.
    // MiniSearch finds the candidates, counting a swap as two changes, and admits a record's word
    // only when `slips` allows it; a word is judged in each record, never across the whole index,
    // so a nearer word elsewhere cannot crowd out the one a record holds.
    const misspelled = () => {
      if (queryWords.length === 0) return [];
      const distances = new Map();
      const distance = (word, term) => {
        const key = `${word} ${term}`;
        if (!distances.has(key)) distances.set(key, slips(word, term));
        return distances.get(key);
      };
      const queries = queryWords.map((word) => {
        const allowance = word.length < 3 ? 0 : word.length < 8 ? 1 : 2;
        return { queries: [word], fuzzy: allowance * 2 || false, boostDocument: (_, term) => (distance(word, term) <= allowance ? 1 : 0) };
      });
      const results = words.search({ combineWith: "AND", queries }, { ...settings, prefix: false, tokenize: (word) => [word], processTerm: (word) => word });
      const cost = (result) => queryWords.reduce((sum, word) => sum + Math.min(...result.terms.map((term) => distance(word, term))), 0);
      // The sort is stable, so records of equal cost keep MiniSearch's order.
      return results.map((result) => ({ result, cost: cost(result) })).sort((a, b) => a.cost - b.cost).map(({ result }) => found(result, result.terms));
    };
    const typos = spelled.length + worded.length + abbreviated.length === 0 ? misspelled() : [];

    const seen = new Set();
    return [...spelled, ...worded, ...abbreviated, ...typos].filter((hit) => !seen.has(hit.record.url) && seen.add(hit.record.url));
  };

  // The text around the first of the words, which says why a result found by its text is there:
  // from the start of the sentence when that is near, otherwise from a couple of words before, so
  // the words show at the start of the row, which cuts what does not fit.
  const snippet = (text, words) => {
    const found = wordPattern(words)?.exec(text);
    if (!found) return null;
    const stop = text.lastIndexOf(". ", found.index);
    const sentence = stop < 0 ? 0 : stop + 2;
    const start = found.index - sentence <= 20 ? sentence : text.lastIndexOf(" ", found.index - 12) + 1;
    return (start > 0 && text[start - 2] !== "." ? "…" : "") + text.slice(start, start + 160);
  };

  // A result is a link, so a middle click or ⌘-click opens it as any link does; a recent search
  // has no address and runs again instead.
  const row = (index, glyph, title, crumb, suffix) => {
    const option = document.createElement("a");
    option.id = `recto-search-${index}`;
    option.className = "search__hit";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.tabIndex = -1;
    const name = Object.assign(document.createElement("span"), { className: "search__title" });
    name.append(title);
    const first = Object.assign(document.createElement("span"), { className: "search__line" });
    first.append(name);
    if (suffix) first.append(Object.assign(document.createElement("span"), { className: "search__suffix", textContent: suffix }));
    const text = Object.assign(document.createElement("span"), { className: "search__text" });
    text.append(first);
    if (crumb) {
      const line = Object.assign(document.createElement("span"), { className: "search__crumb" });
      line.append(crumb);
      text.append(line);
    }
    const mark = Object.assign(document.createElement("span"), { className: "search__glyph", textContent: glyph });
    mark.setAttribute("aria-hidden", "true");
    option.append(mark, text);
    return option;
  };

  // Lists the options, under a label for each run of them that has one, such as "Recent", and
  // selects the first unless told not to.
  const list = (options, { labels = [], selectFirst = true } = {}) => {
    status.replaceChildren();
    const children = [];
    let group = null;
    options.forEach((option, index) => {
      const label = labels[index];
      if (!label) {
        children.push(option);
        return;
      }
      if (label !== labels[index - 1]) {
        group = document.createElement("div");
        group.setAttribute("role", "group");
        const heading = Object.assign(document.createElement("div"), { className: "search__group", id: `recto-search-group-${index}`, textContent: label });
        group.setAttribute("aria-labelledby", heading.id);
        group.append(heading);
        children.push(group);
      }
      group.append(option);
    });
    results.replaceChildren(...children);
    input.setAttribute("aria-expanded", String(options.length > 0));
    select(options.length > 0 && selectFirst ? 0 : null);
  };

  const options = () => [...results.querySelectorAll("[role='option']")];

  // The recent searches, none selected until the reader moves to one.
  const listRecent = () => {
    hits = recent().map((query) => ({ type: "recent", query }));
    const rows = hits.map((hit, index) => {
      const option = row(index, "", hit.query);
      option.firstChild.classList.add("search__glyph--recent");
      return option;
    });
    list(rows, { labels: hits.map(() => "Recent searches"), selectFirst: false });
  };

  // How many results there are, ahead of the selected one's place, which `select` fills in.
  const showCount = (total) => {
    count.replaceChildren(
      Object.assign(document.createElement("span"), { className: "search__place" }),
      String(total),
      Object.assign(document.createElement("span"), { className: "search__unit", textContent: total === 1 ? " result" : " results" }),
    );
  };

  // A message, such as finding nothing, stands above the list, and the status region it is shown in
  // announces it; when nothing was found, recent searches follow, though none is selected until the
  // reader moves to one.
  const message = (text, hint) => {
    if (hint) {
      showCount(0);
      listRecent();
    } else {
      hits = [];
      list([]);
    }
    status.replaceChildren(text);
    if (hint) status.append(Object.assign(document.createElement("span"), { className: "search__hint", textContent: hint }));
  };

  const render = async () => {
    const query = input.value;
    count.replaceChildren();
    if (query.trim() === "") {
      listRecent();
      // The index loads while the reader types the first letters.
      load().catch(() => {});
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
    const found = match(loaded, query);
    if (found.length === 0) {
      message(`Nothing found for “${query.trim()}”.`, "Try fewer or different words.");
      return;
    }
    hits = found.slice(0, LIMIT);
    showCount(found.length);
    list(hits.map(resultRow));
  };

  // A result's address, with the words it was found by for its page to mark.
  const destination = (hit) => {
    const url = new URL(hit.record.url, location.href);
    if (hit.terms.length > 0) url.searchParams.set("highlight", hit.terms.join(" "));
    return url.href;
  };

  // The row of a result.
  // Its first line names it, and when its second line quotes its text, where it is follows the
  // name; the second line otherwise says where it is in full.
  // A name, such as a flag or a heading that is all code, is set as code.
  const resultRow = (hit, index) => {
    const { kind, title, trail, text } = hit.record;
    const quote = hit.ranges.length === 0 ? snippet(text, hit.terms) : null;
    const option = quote
      ? row(index, GLYPHS[kind], marked(title, hit.ranges), marked(quote, occurrences(quote, hit.terms)), trail?.split(" › ").at(-1))
      : row(index, GLYPHS[kind], marked(title, hit.ranges), trail || "Page");
    if (kind === "name") option.querySelector(".search__title").classList.add("search__title--name");
    option.href = destination(hit);
    return option;
  };

  const select = (index) => {
    const rows = options();
    selected = rows.length === 0 || index === null ? -1 : (index + rows.length) % rows.length;
    rows.forEach((option, i) => option.setAttribute("aria-selected", String(i === selected)));
    // The count, as Telescope shows it: the selected result's place among the results, or, where
    // nothing is selected, such as on a touch screen, how many there are.
    const place = count.querySelector(".search__place");
    if (place) {
      place.textContent = hits[selected]?.type === "result" ? `${selected + 1} / ` : "";
      count.toggleAttribute("data-place", place.textContent !== "");
    }
    if (selected < 0) {
      input.removeAttribute("aria-activedescendant");
      clearPreview();
      return;
    }
    input.setAttribute("aria-activedescendant", rows[selected].id);
    rows[selected].scrollIntoView({ block: "nearest" });
    // A narrow screen hides the preview, so it fetches nothing there.
    // Moving onto the result already shown, as the only result does, keeps where its preview is.
    if (!preview.checkVisibility()) {
      clearPreview();
    } else if (hits[selected] !== previewed) {
      previewed = hits[selected];
      showPreview(previewed);
    }
  };

  // Opens the selected result, in a new tab when asked, or runs a recent search again.
  const open = (newTab) => {
    const hit = hits[selected];
    if (!hit) return;
    if (hit.type === "recent") {
      input.value = hit.query;
      // A click may have moved focus to the row, which the new results replace.
      input.focus();
      render();
      return;
    }
    remember(input.value.trim());
    if (newTab) {
      window.open(destination(hit), "_blank", "noopener");
    } else {
      dialog.close();
      location.href = destination(hit);
    }
  };

  // The preview shows the result's page as it is built, with its highlighted code, so it fetches
  // the page and keeps its text without the controls the preview cannot use.
  // Links and images point where they do on that page, `#decoding` included, not on the page open
  // now; a malformed address stays as written rather than blanking the preview.
  // The last few pages stay at hand, so moving between results on them does not fetch again.
  const PAGES_KEPT = 8;
  const pages = new Map();
  const pageOf = (url) => {
    const path = url.split("#")[0];
    if (!pages.has(path)) {
      const page = fetch(path)
        .then((response) => (response.ok ? response.text().then((html) => [html, response.url]) : Promise.reject(new Error(response.statusText))))
        .then(([html, address]) => {
          const prose = new DOMParser().parseFromString(html, "text/html").querySelector(".prose");
          if (!prose) throw new Error("the page has no text");
          prose.querySelectorAll(CONTROLS).forEach((element) => element.remove());
          for (const [selector, attribute] of [["[href]", "href"], ["[src]", "src"]]) {
            for (const element of prose.querySelectorAll(selector)) {
              const value = element.getAttribute(attribute);
              if (URL.canParse(value, address)) element.setAttribute(attribute, new URL(value, address).href);
            }
          }
          return prose;
        });
      page.catch(() => pages.get(path) === page && pages.delete(path));
      if (pages.size >= PAGES_KEPT) pages.delete(pages.keys().next().value);
      pages.set(path, page);
    }
    return pages.get(path);
  };

  // Where the result is, over the preview: its trail, then its title, set as code for a name, as in
  // its row.
  const where = (record) => {
    const header = Object.assign(document.createElement("p"), { className: "search__where" });
    if (record.trail) header.append(`${record.trail} › `);
    const title = Object.assign(document.createElement("span"), { textContent: record.title });
    title.classList.toggle("search__where-name", record.kind === "name");
    header.append(title);
    return header;
  };

  // The preview shows the result's page once it is in, if the result is still the one selected;
  // until then the previous preview stays.
  // Only the latest request paints, so a slow answer for an earlier selection, or an earlier
  // request for this one, never replaces what is shown, and clearing the preview cancels a paint
  // still to come.
  let request = 0;
  const clearPreview = () => {
    request += 1;
    previewed = null;
    preview.replaceChildren();
  };
  const showPreview = (hit) => {
    const asked = ++request;
    if (hit.type !== "result") {
      preview.replaceChildren();
      return;
    }
    pageOf(hit.record.url).then(
      (page) => {
        if (asked === request) paint(hit, page);
      },
      () => {
        if (asked === request) preview.replaceChildren(where(hit.record), Object.assign(document.createElement("p"), { className: "search__unavailable", textContent: "Couldn’t load this page. ↵ opens it." }));
      },
    );
  };

  // The page is shown whole, with the query's words marked, under a header that keeps where the
  // result is in sight, and scrolled to the result: a documented name's own row, the first mark
  // after the result's address when its text found it, or else its address.
  const paint = (hit, page) => {
    const prose = page.cloneNode(true);
    const id = idOf(hit.record.url.split("#")[1] ?? "");
    const anchor = id ? prose.querySelector(`[id="${CSS.escape(id)}"]`) : null;
    const target = hit.record.kind === "name" ? anchor?.closest("tr, li, p") : null;
    target?.classList.add("is-target");
    // Every tab and line shows, and the page's ids would repeat the page's own.
    prose.querySelectorAll("[hidden]").forEach((element) => element.removeAttribute("hidden"));
    prose.querySelectorAll(".code--collapsed").forEach((element) => element.classList.remove("code--collapsed"));
    prose.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));
    markIn(prose, wordPattern(hit.terms));
    preview.replaceChildren(where(hit.record), prose);
    const mark = [...prose.querySelectorAll("mark")].find((element) => !anchor || anchor.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
    const place = target ?? (hit.ranges.length === 0 ? mark : null) ?? anchor;
    if (place) place.scrollIntoView({ block: "start" });
    else preview.scrollTop = 0;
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
      const down = event.key === "ArrowDown" || event.key === "n";
      // With nothing selected, down starts at the first row and up at the last.
      select(selected < 0 ? (down ? 0 : -1) : selected + (down ? 1 : -1));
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
  dialog.querySelector("[data-search-close]")?.addEventListener("click", () => dialog.close());
  // Apple keyboards open a link in a new tab with ⌘ rather than Ctrl.
  if (/Mac|iPhone|iPad/.test(navigator.platform)) {
    for (const key of dialog.querySelectorAll("[data-modifier]")) key.textContent = "⌘";
  }
  preview.addEventListener("click", (event) => {
    if (event.target.closest("a[href]") && !(event.ctrlKey || event.metaKey || event.shiftKey)) dialog.close();
  });
  // The keyboard alone moves the selection; the mouse and the wheel scroll the list, and a click
  // opens a result.
  results.addEventListener("click", (event) => {
    const option = event.target.closest("[role='option']");
    if (!option) return;
    // A click that opens a new tab leaves the dialog as it is.
    if (option.href && (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0)) return;
    event.preventDefault();
    select(options().indexOf(option));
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
  if (event.key === "Escape") {
    // The drawer's links hide with it, so the focus returns to the control that opened it.
    if (menuToggle?.checked) {
      menuToggle.checked = false;
      menuToggle.focus({ preventScroll: true });
      return;
    }
    highlights.forEach((mark) => mark.replaceWith(mark.textContent));
    highlights = [];
    return;
  }
  if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    openSearch?.();
    return;
  }
  const target = event.target;
  const typing = target.isContentEditable || target.closest?.("input:not([type='checkbox']), textarea, select");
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
