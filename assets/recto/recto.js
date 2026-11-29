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

// Copy buttons: a code block copies its code, and any other button copies its `data-copy` text.
for (const button of document.querySelectorAll(".code__copy, [data-copy]")) {
  button.addEventListener("click", async () => {
    const text = button.dataset.copy ?? button.closest(".code")?.querySelector(".code__body")?.textContent ?? "";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    button.classList.add("is-copied");
    setTimeout(() => button.classList.remove("is-copied"), 1600);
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

// Search dialog backed by the Pagefind index.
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

  const open = () => {
    if (dialog.open) return;
    if (menuToggle) menuToggle.checked = false;
    dialog.showModal();
    input.select();
    loadPagefind().catch(() => {});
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
  // A click on the backdrop lands on the dialog element itself.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  results.addEventListener("click", (event) => {
    if (event.target.closest("a")) dialog.close();
  });

  for (const trigger of document.querySelectorAll("[data-search-open]")) {
    trigger.addEventListener("click", open);
  }
  document.addEventListener("keydown", (event) => {
    const typing = event.target.closest("input, textarea, select, [contenteditable='true']");
    if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) {
      event.preventDefault();
      open();
    }
  });
}
