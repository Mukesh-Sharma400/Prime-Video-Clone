const STORAGE_KEY = "prime-video-clone-watchlist";

const allTitles = rows.flatMap((row) => row.titles);
const findTitle = (id) => allTitles.find((title) => title.id === id);
const byId = (id) => document.getElementById(id);

const browse = byId("browse");
const search = byId("search");
const results = byId("results");
const details = byId("details");
const saveButton = byId("details-save");

/* Watchlist, kept in this browser */

function loadWatchlist() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved.filter(findTitle) : [];
  } catch {
    return [];
  }
}

function storeWatchlist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
  } catch {
    // Storage can be turned off: the list then lasts until the page is closed
  }
}

let watchlist = loadWatchlist();

/* Cards and rows */

function createCard(title) {
  const item = document.createElement("li");
  const button = document.createElement("button");
  const picture = document.createElement("img");

  button.type = "button";
  button.className = "card";
  button.dataset.id = title.id;
  picture.src = `assets/posters/${title.id}.jpg`;
  picture.alt = `${title.title} (${title.year})`;
  picture.loading = "lazy";
  picture.width = 560;
  picture.height = 336;

  button.append(picture);
  item.append(button);
  return item;
}

function createScrollButton(list, name, direction) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "scroll-button";
  button.textContent = direction < 0 ? "❮" : "❯";
  button.setAttribute(
    "aria-label",
    `Scroll ${name} ${direction < 0 ? "back" : "forward"}`
  );
  button.addEventListener("click", () => {
    list.scrollBy({ left: direction * list.clientWidth * 0.8 });
  });
  return button;
}

function createRow(name, titles) {
  const section = document.createElement("section");
  const heading = document.createElement("h2");
  const list = document.createElement("ul");

  section.className = "row";
  heading.textContent = name;
  list.className = "row-list";
  list.append(...titles.map(createCard));

  section.append(
    heading,
    createScrollButton(list, name, -1),
    createScrollButton(list, name, 1),
    list
  );
  return section;
}

const watchlistRow = createRow("Watchlist", []);
watchlistRow.id = "watchlist";

function showWatchlist() {
  const list = watchlistRow.querySelector("ul");
  if (watchlist.length > 0) {
    list.replaceChildren(...watchlist.map((id) => createCard(findTitle(id))));
    return;
  }
  const empty = document.createElement("li");
  empty.className = "empty";
  empty.textContent = "Open a title and choose “Add to Watchlist” to keep it here.";
  list.replaceChildren(empty);
}

showWatchlist();
byId("rows").append(
  watchlistRow,
  ...rows.map((row) => createRow(row.name, row.titles))
);

/* Search, and the Movies and TV Shows buttons */

const kinds = {
  movies: { name: "Movies", types: ["Film"] },
  series: { name: "TV Shows", types: ["Series", "Crossover event"] },
};
const kindButtons = document.querySelectorAll("button[data-kind]");
let kind = "";

// "Spider-Man" and "spiderman" should match, and so should "Protégé" and "protege"
const simplify = (text) =>
  text
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

function matches(title, words) {
  if (kind && !kinds[kind].types.includes(title.type)) return false;
  const fields = [title.title, title.genre, title.type, title.year].map(simplify);
  return words.every((word) => fields.some((field) => field.includes(word)));
}

function getResultsTitle(count, query) {
  const place = kind ? ` in ${kinds[kind].name}` : "";
  if (query === "") return `${kinds[kind].name} (${count})`;
  if (count === 0) return `No titles found for “${query}”${place}`;
  return `${count} ${count === 1 ? "title" : "titles"} for “${query}”${place}`;
}

function showResults() {
  const query = search.value.trim();
  const words = query.split(/\s+/).map(simplify).filter(Boolean);
  const isFiltering = query !== "" || kind !== "";

  browse.hidden = isFiltering;
  results.hidden = !isFiltering;
  kindButtons.forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.kind === kind));
  });
  if (!isFiltering) return;

  // Only symbols were typed, so there is nothing to look for
  const isEmptySearch = query !== "" && words.length === 0;
  const found = isEmptySearch
    ? []
    : allTitles.filter((title) => matches(title, words));
  byId("results-title").textContent = getResultsTitle(found.length, query);
  byId("results-list").replaceChildren(...found.map(createCard));
}

search.addEventListener("input", () => {
  showResults();
  window.scrollTo({ top: 0 });
});

kindButtons.forEach((button) => {
  button.addEventListener("click", () => {
    kind = button.dataset.kind;
    if (kind === "") search.value = "";
    showResults();
    window.scrollTo({ top: 0 });
  });
});

// The Watchlist is hidden while filtering, so go back to all the rows first
document.querySelector(".watchlist-link").addEventListener("click", () => {
  kind = "";
  search.value = "";
  showResults();
});

// Browsers can keep the search text when you come back to the page
window.addEventListener("pageshow", showResults);

/* Slideshow: swipe it, or use the buttons, which go round in a loop */

const slides = byId("slides");

document.querySelectorAll(".slide-button").forEach((button) => {
  button.addEventListener("click", () => {
    const count = slides.children.length;
    const current = Math.round(slides.scrollLeft / slides.clientWidth);
    const next = (current + Number(button.dataset.step) + count) % count;
    slides.scrollTo({ left: next * slides.clientWidth });
  });
});

/* Details */

let openTitle = null;

function showSaveButton() {
  saveButton.textContent = watchlist.includes(openTitle.id)
    ? "✓ Remove from Watchlist"
    : "+ Add to Watchlist";
}

function showDetails(title) {
  openTitle = title;
  byId("details-picture").src = `assets/posters/${title.id}.jpg`;
  byId("details-title").textContent = title.title;
  byId("details-facts").textContent = `${title.year} · ${title.type} · ${title.genre}`;
  byId("details-about").textContent = title.about;

  const query = encodeURIComponent(`${title.title} ${title.year} trailer`);
  byId("details-trailer").href =
    `https://www.youtube.com/results?search_query=${query}`;

  showSaveButton();
  details.showModal();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-id]");
  if (button) showDetails(findTitle(button.dataset.id));
});

saveButton.addEventListener("click", () => {
  const { id } = openTitle;
  watchlist = watchlist.includes(id)
    ? watchlist.filter((saved) => saved !== id)
    : [id, ...watchlist];
  storeWatchlist();
  showWatchlist();
  showSaveButton();
});

byId("details-close").addEventListener("click", () => details.close());

// A click on the dialog itself, not its contents, is a click outside the box
details.addEventListener("click", (event) => {
  if (event.target === details) details.close();
});

// The card that opened the box may be gone if Watchlist changed
details.addEventListener("close", () => {
  const focused = document.activeElement;
  if (focused !== document.body && !details.contains(focused)) return;
  const section = browse.hidden ? results : browse;
  const card = section.querySelector(`.card[data-id="${openTitle.id}"]`);
  (card ?? search).focus({ preventScroll: true });
});
