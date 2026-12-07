const search = document.getElementById("catalog-search");
const result = document.getElementById("catalog-results");
const filters = [...document.querySelectorAll(".recipe-filter [data-group]")];
const cards = [...document.querySelectorAll("#recipe-grid > li")];
let group = "";

function filterRecipes() {
  const terms = search.value.toLowerCase().trim().split(/\s+/u).filter(Boolean);
  let count = 0;
  for (const card of cards) {
    const groups = card.dataset.group.split(" ");
    const text = `${card.dataset.keywords} ${card.textContent}`.toLowerCase();
    card.hidden =
      (group !== "" && !groups.includes(group)) || !terms.every((term) => text.includes(term));
    if (!card.hidden) count++;
  }
  result.textContent = `${count} of ${cards.length} recipes`;
}

for (const filter of filters) {
  filter.disabled = false;
  filter.addEventListener("click", () => {
    group = filter.dataset.group;
    for (const button of filters) button.setAttribute("aria-pressed", String(button === filter));
    filterRecipes();
  });
}

search.disabled = false;
search.addEventListener("input", filterRecipes);
filterRecipes();
