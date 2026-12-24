import { readingFragment, readReadingLink, shareLinkLimit } from "./fixtures.js";
import { mountReader } from "./live-reader.js";
import { askForStar } from "./star.js";
import { inferEntry } from "./workspace-entry.js";

const root = document.documentElement;
const site = new URL("../../", import.meta.url);

const themeToggle = document.getElementById("theme-toggle");
const nameTheme = () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  themeToggle?.setAttribute("aria-label", `Switch to ${next} theme`);
};
nameTheme();
themeToggle?.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  nameTheme();
  try {
    localStorage.setItem("regex-for-humans-theme", root.dataset.theme);
  } catch {
    // The theme still changes for this visit.
  }
});

/** Say on the button what happened, then give it its name back. @param {HTMLButtonElement} button @param {string} text */
async function copy(button, text) {
  const name = button.dataset.name ?? button.textContent ?? "";
  button.dataset.name = name;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = "Copied";
  } catch {
    button.textContent = "Copying was blocked";
  }
  setTimeout(() => {
    button.textContent = name;
  }, 1600);
}
for (const button of document.querySelectorAll("button[data-copy]")) {
  if (!(button instanceof HTMLButtonElement)) continue;
  button.disabled = false;
  button.addEventListener("click", () =>
    copy(button, document.getElementById(button.dataset.copy ?? "")?.textContent ?? ""),
  );
}

const section = document.querySelector(".reader");
if (section instanceof HTMLElement) startReader(section);

/** @param {HTMLElement} section */
function startReader(section) {
  const copyLink = /** @type {HTMLButtonElement} */ (section.querySelector(".copy-link"));
  const openWorkshop = /** @type {HTMLAnchorElement} */ (section.querySelector(".open-workshop"));
  const [input, sample] = /** @type {NodeListOf<HTMLTextAreaElement>} */ (
    section.querySelectorAll("textarea")
  );
  const flavor = /** @type {HTMLSelectElement} */ (section.querySelector(".reader-flavor"));
  const first = input.value;
  const link = () => {
    const fragment = readingFragment(input.value, sample.value.slice(0, 2048), flavor.value);
    return input.value.trim() && fragment.length <= shareLinkLimit ? fragment : "";
  };
  const isRegex = (/** @type {string} */ text) => inferEntry(text, "u") === "regex";

  const reader = mountReader(section, {
    isRegex,
    onRead(opened, text) {
      copyLink.disabled = !opened;
      if (!opened && text.trim() && !isRegex(text)) {
        // Rules and recipe names have their own place.
        const sentence = /** @type {HTMLElement} */ (section.querySelector(".sentence"));
        const go = document.createElement("a");
        go.href = new URL(`workshop/${link()}`, site).href;
        go.textContent = "Open it in the workshop";
        sentence.dataset.size = "m";
        sentence.replaceChildren(
          "This is not a regex. English rules and recipe names work in the workshop. ",
          go,
        );
      }
      if (opened && text !== first) askForStar(section);
    },
  });
  openWorkshop.addEventListener("click", () => {
    openWorkshop.href = new URL(`workshop/${link()}`, site).href;
  });
  copyLink.addEventListener("click", () => copy(copyLink, new URL(link(), site).href));

  // Pasting should replace the example, not land in the middle of it.
  let untouched = true;
  input.addEventListener("focus", () => {
    if (untouched) input.select();
    untouched = false;
  });

  /** @param {string} hash */
  const openLink = (hash) => {
    try {
      const found = readReadingLink(hash);
      if (!found) return false;
      untouched = false;
      reader.show(found.pattern, found.text, found.flavor);
      section.scrollIntoView({ block: "start" });
      input.focus({ preventScroll: true });
    } catch (error) {
      const sentence = /** @type {HTMLElement} */ (section.querySelector(".sentence"));
      sentence.textContent = error instanceof Error ? error.message : String(error);
    }
    return true;
  };
  addEventListener("hashchange", () => openLink(location.hash));
  openLink(location.hash);
  // Examples open in this page's reader. Without scripts their links go to the homepage.
  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element && event.target.closest('a[href*="#read="]');
    if (!(target instanceof HTMLAnchorElement) || event.metaKey || event.ctrlKey) return;
    if (openLink(target.hash)) event.preventDefault();
  });
}

const search = document.getElementById("catalog-search");
if (search instanceof HTMLInputElement) {
  const result = document.getElementById("catalog-results");
  const filters = /** @type {NodeListOf<HTMLButtonElement>} */ (
    document.querySelectorAll(".recipe-filter [data-group]")
  );
  const cards = /** @type {NodeListOf<HTMLElement>} */ (
    document.querySelectorAll("#recipe-list > li")
  );
  let group = "";
  const filterRecipes = () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/u).filter(Boolean);
    let count = 0;
    for (const card of cards) {
      const text = `${card.dataset.keywords} ${card.textContent}`.toLowerCase();
      card.hidden =
        (group !== "" && !card.dataset.group?.split(" ").includes(group)) ||
        !terms.every((term) => text.includes(term));
      if (!card.hidden) count++;
    }
    if (result) result.textContent = `${count} of ${cards.length} recipes`;
  };
  for (const filter of filters) {
    filter.disabled = false;
    filter.addEventListener("click", () => {
      group = filter.dataset.group ?? "";
      for (const button of filters) button.setAttribute("aria-pressed", String(button === filter));
      filterRecipes();
    });
  }
  search.disabled = false;
  search.addEventListener("input", filterRecipes);
  filterRecipes();
}
