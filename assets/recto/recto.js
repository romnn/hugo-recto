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

// Search dialog backed by the Pagefind index; `openSearch` opens it, optionally with a query to run.
let openSearch = null;
const dialog = document.getElementById("recto-search");
if (dialog) {
  const input = dialog.querySelector("input");
  const results = dialog.querySelector(".search__results");
  let pagefind = null;
  let selected = -1;

  const loadPagefind = async () => {
    if (pagefind) return pagefind;
    pagefind = await import(dialog.dataset.pagefindUrl);
    await pagefind.options({ baseUrl: dialog.dataset.baseUrl, excerptLength: 18 });
    pagefind.init();
    return pagefind;
  };

  const message = (text) => {
    results.replaceChildren(Object.assign(document.createElement("p"), { className: "search__message", textContent: text }));
    selected = -1;
  };

  const select = (index) => {
    const items = results.querySelectorAll("a");
    if (items.length === 0) return;
    selected = (index + items.length) % items.length;
    items.forEach((item, i) => item.setAttribute("aria-selected", String(i === selected)));
    items[selected].scrollIntoView({ block: "nearest" });
  };

  const result = (url, title, excerpt, nested) => {
    const link = document.createElement("a");
    link.href = url;
    link.className = nested ? "search__hit search__hit--section" : "search__hit";
    const heading = Object.assign(document.createElement("span"), { className: "search__title", textContent: title });
    // Pagefind escapes the page text and only adds <mark> around the matches.
    const body = Object.assign(document.createElement("span"), { className: "search__excerpt", innerHTML: excerpt });
    link.append(heading, body);
    return link;
  };

  const search = async (query) => {
    if (query.trim() === "") {
      results.replaceChildren();
      selected = -1;
      return;
    }
    let api;
    try {
      api = await loadPagefind();
    } catch {
      message("Search needs the index that Pagefind builds. Run `pagefind --site public` after `hugo` and open the built site.");
      return;
    }
    const response = await api.debouncedSearch(query, {}, 120);
    // A later keystroke superseded this search.
    if (response === null) return;
    const pages = await Promise.all(response.results.slice(0, 8).map((hit) => hit.data()));
    if (input.value !== query) return;
    if (pages.length === 0) {
      message(`Nothing found for “${query}”.`);
      return;
    }
    const list = document.createDocumentFragment();
    for (const page of pages) {
      const group = Object.assign(document.createElement("div"), { className: "search__group" });
      group.append(result(page.url, page.meta.title || page.url, page.excerpt, false));
      for (const section of (page.sub_results || []).filter((s) => s.url !== page.url).slice(0, 3)) {
        group.append(result(section.url, section.title, section.excerpt, true));
      }
      list.append(group);
    }
    results.replaceChildren(list);
    select(0);
  };

  openSearch = (query) => {
    if (!dialog.open) {
      if (menuToggle) menuToggle.checked = false;
      dialog.showModal();
    }
    if (query === undefined) {
      input.select();
      loadPagefind().catch(() => {});
    } else {
      // Setting the value raises no input event, so the query runs here.
      input.value = query;
      search(query);
    }
  };

  input.addEventListener("input", () => search(input.value));
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      select(selected + (event.key === "ArrowDown" ? 1 : -1));
    } else if (event.key === "Enter") {
      const hit = results.querySelectorAll("a")[selected];
      if (hit) {
        event.preventDefault();
        hit.click();
      }
    }
  });
  results.addEventListener("click", (event) => {
    if (event.target.closest("a")) dialog.close();
  });

  for (const trigger of document.querySelectorAll("[data-search-open]")) {
    trigger.addEventListener("click", () => openSearch());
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
// None applies while a dialog is open, which keeps its own keys, such as Esc.
// The single keys apply only while the page itself has the keyboard: not while the reader types or
// a widget such as a tab list or a scrolling code block uses the keys.
document.addEventListener("keydown", (event) => {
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
