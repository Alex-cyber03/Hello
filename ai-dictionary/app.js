(function () {
  try {
  const resultsEl = document.getElementById("results");
  const countEl = document.getElementById("count");
  const chipsEl = document.getElementById("chips");
  const searchEl = document.getElementById("search");
  const clearEl = document.getElementById("clear");
  const randomEl = document.getElementById("random");
  const eyebrowEl = document.getElementById("eyebrow");
  const toolbarEl = document.getElementById("toolbar");

  const terms = Array.isArray(window.TERMS) ? TERMS : (typeof TERMS !== "undefined" ? TERMS : null);
  const categoryOrder = Array.isArray(typeof CATEGORY_ORDER !== "undefined" ? CATEGORY_ORDER : null)
    ? CATEGORY_ORDER.slice()
    : [];

  if (!Array.isArray(terms)) {
    throw new Error("terms.js did not define TERMS");
  }

  const byId = new Map();
  terms.forEach((term, index) => {
    if (!term || typeof term.id !== "string") {
      console.warn("A term is missing an id.", term);
      return;
    }
    term._i = index;
    if (byId.has(term.id)) console.warn(`Duplicate term id "${term.id}".`);
    byId.set(term.id, term);
    for (const field of ["term", "category", "definition", "explanation", "example"]) {
      if (!term[field]) console.warn(`Term "${term.id}" is missing ${field}.`);
    }
    for (const rel of term.related || []) {
      if (!terms.some((other) => other.id === rel)) {
        console.warn(`Term "${term.id}" links to unknown id "${rel}".`);
      }
    }
    if (term.category && !categoryOrder.includes(term.category)) categoryOrder.push(term.category);
  });

  const state = {
    query: "",
    category: "All",
    openId: null,
    focusId: null,
    scrollId: null,
  };

  eyebrowEl.textContent = `${terms.length} terms · plain English`;
  searchEl.placeholder = "Search terms";

  function normalise(value) {
    return String(value || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  function matchesQuery(term, query) {
    if (!query) return true;
    const aliases = Array.isArray(term.aliases) ? term.aliases : [];
    const narrow = [term.term, ...aliases];
    const wide = query.length < 3
      ? narrow
      : [...narrow, term.category, term.definition, term.explanation, term.example];
    return wide.some((field) => normalise(field).includes(query));
  }

  function score(term, query) {
    if (!query) return 0;
    const name = normalise(term.term);
    if (name.startsWith(query)) return 0;
    if ((term.aliases || []).some((alias) => normalise(alias).startsWith(query))) return 1;
    if (name.includes(query)) return 2;
    if ((term.aliases || []).some((alias) => normalise(alias).includes(query))) return 3;
    return 4;
  }

  function filtered() {
    const query = normalise(state.query);
    return terms
      .filter((term) => (state.category === "All" || term.category === state.category) && matchesQuery(term, query))
      .sort((a, b) => {
        if (!query) return a._i - b._i;
        return score(a, query) - score(b, query) || a._i - b._i;
      });
  }

  function renderChips() {
    chipsEl.replaceChildren();
    for (const name of ["All", ...categoryOrder]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.dataset.cat = name;
      button.setAttribute("aria-pressed", String(state.category === name));
      const dot = document.createElement("span");
      dot.className = "dot";
      dot.setAttribute("aria-hidden", "true");
      button.append(dot, document.createTextNode(name));
      button.addEventListener("click", () => {
        state.category = name;
        render();
      });
      chipsEl.append(button);
    }
  }

  function syncChips() {
    for (const button of chipsEl.querySelectorAll(".chip")) {
      button.setAttribute("aria-pressed", String(button.dataset.cat === state.category));
    }
  }

  function countText(shown) {
    const noun = shown.length === 1 ? "term" : "terms";
    let text = `${shown.length} ${noun}`;
    if (shown.length !== terms.length) text += ` of ${terms.length}`;
    if (state.category !== "All") text += ` in ${state.category}`;
    const query = state.query.trim();
    if (query) text += ` for “${query}”`;
    return text;
  }

  function makeToggle(term, open, showCategory) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "card-toggle";
    button.dataset.toggle = term.id;
    button.setAttribute("aria-expanded", String(open));
    if (open) button.setAttribute("aria-controls", `body-${term.id}`);

    const row = document.createElement("span");
    row.className = "term-row";
    const heading = document.createElement("span");
    heading.className = "term";
    heading.textContent = term.term;
    const chevron = document.createElement("span");
    chevron.className = "chevron";
    chevron.setAttribute("aria-hidden", "true");
    row.append(heading, chevron);

    const definition = document.createElement("span");
    definition.className = "definition";
    definition.textContent = term.definition || "";
    if (showCategory) {
      const cat = document.createElement("span");
      cat.className = "cat";
      cat.textContent = term.category || "Uncategorised";
      button.append(cat);
    }
    button.append(row, definition);
    return button;
  }

  function makeBody(term) {
    const body = document.createElement("div");
    body.className = "card-body";
    body.id = `body-${term.id}`;

    const explainLabel = document.createElement("h3");
    explainLabel.textContent = "In plain English";
    const explain = document.createElement("p");
    explain.textContent = term.explanation || "";

    const exampleLabel = document.createElement("h3");
    exampleLabel.className = "example-label";
    exampleLabel.textContent = "Example";
    const example = document.createElement("p");
    example.className = "example";
    example.textContent = term.example || "";

    const relatedLabel = document.createElement("h3");
    relatedLabel.textContent = "Related";
    const related = document.createElement("div");
    related.className = "related";
    const links = Array.isArray(term.related) ? term.related : [];
    if (links.length === 0) {
      const none = document.createElement("span");
      none.className = "related-missing";
      none.textContent = "None yet";
      related.append(none);
    }
    for (const id of links) {
      const target = byId.get(id);
      if (!target) {
        const missing = document.createElement("span");
        missing.className = "related-missing";
        missing.textContent = id;
        missing.title = "No term with this id";
        related.append(missing);
        continue;
      }
      const link = document.createElement("button");
      link.type = "button";
      link.className = "related-link";
      link.dataset.related = id;
      link.textContent = target.term;
      related.append(link);
    }

    body.append(explainLabel, explain, exampleLabel, example, relatedLabel, related);
    return body;
  }

  function renderCard(term, showCategory) {
    const open = state.openId === term.id;
    const card = document.createElement("article");
    card.className = open ? "card is-open" : "card";
    card.id = `term-${term.id}`;
    card.dataset.cat = term.category || "";
    card.append(makeToggle(term, open, showCategory));
    if (open) card.append(makeBody(term));
    return card;
  }

  function renderEmpty() {
    const box = document.createElement("div");
    box.className = "empty";
    const message = document.createElement("p");
    message.textContent = "Nothing matches. Try a shorter word, or show the full list.";
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "text-btn";
    reset.textContent = "Show all terms";
    reset.addEventListener("click", () => {
      state.query = "";
      state.category = "All";
      searchEl.value = "";
      render();
    });
    box.append(message, reset);
    return box;
  }

  function renderGroups(shown, query) {
    const fragment = document.createDocumentFragment();
    const grouped = !query && state.category === "All";
    if (!grouped) {
      const list = document.createElement("div");
      list.className = "list";
      for (const term of shown) list.append(renderCard(term, true));
      fragment.append(list);
      return fragment;
    }

    for (const category of categoryOrder) {
      const items = shown.filter((term) => term.category === category);
      if (items.length === 0) continue;
      const section = document.createElement("section");
      section.className = "group";
      section.dataset.cat = category;
      const title = document.createElement("h2");
      title.className = "group-title";
      title.textContent = category;
      const list = document.createElement("div");
      list.className = "list";
      for (const term of items) list.append(renderCard(term, false));
      section.append(title, list);
      fragment.append(section);
    }
    return fragment;
  }

  function syncHash() {
    try {
      const next = state.openId ? `#${state.openId}` : "";
      if (next === location.hash) return;
      history.replaceState(null, "", `${location.pathname}${location.search}${next}`);
    } catch (err) {
      /* Opening the file directly can refuse history updates. The page still works. */
    }
  }

  function render() {
    const query = normalise(state.query);
    clearEl.hidden = state.query.length === 0;
    searchEl.parentElement.classList.toggle("has-query", state.query.length > 0);
    const shown = filtered();
    if (state.openId && !shown.some((term) => term.id === state.openId)) state.openId = null;

    syncChips();
    countEl.textContent = countText(shown);
    resultsEl.replaceChildren(shown.length ? renderGroups(shown, query) : renderEmpty());
    syncHash();

    document.documentElement.style.setProperty("--sticky", `${toolbarEl.offsetHeight}px`);

    if (state.focusId) {
      const button = resultsEl.querySelector(`[data-toggle="${CSS.escape(state.focusId)}"]`);
      button?.focus({ preventScroll: true });
      state.focusId = null;
    }
    if (state.scrollId) {
      const card = document.getElementById(`term-${state.scrollId}`);
      state.scrollId = null;
      if (card) {
        card.scrollIntoView({ behavior: "auto", block: "start" });
      }
    }
    scrollActiveChip();
  }

  function scrollActiveChip() {
    const active = chipsEl.querySelector('.chip[aria-pressed="true"]');
    if (!active) return;
    const row = chipsEl.getBoundingClientRect();
    const box = active.getBoundingClientRect();
    const fullyVisible = box.left >= row.left - 1 && box.right <= row.right + 1;
    if (fullyVisible) return;
    const delta = box.left - row.left - 8;
    chipsEl.scrollTo({ left: Math.max(0, chipsEl.scrollLeft + delta), behavior: "auto" });
  }

  function reveal(id) {
    if (!byId.has(id)) return;
    const query = normalise(state.query);
    const visible = terms.some((term) => {
      return term.id === id
        && (state.category === "All" || term.category === state.category)
        && matchesQuery(term, query);
    });
    if (!visible) {
      state.query = "";
      state.category = "All";
      searchEl.value = "";
    }
    state.openId = id;
    state.focusId = id;
    state.scrollId = id;
    render();
  }

  searchEl.addEventListener("input", () => {
    state.query = searchEl.value;
    render();
  });

  clearEl.addEventListener("click", () => {
    state.query = "";
    searchEl.value = "";
    render();
    searchEl.focus();
  });

  randomEl.addEventListener("click", () => {
    if (terms.length === 0) return;
    let pick = terms[Math.floor(Math.random() * terms.length)];
    let guard = 0;
    while (terms.length > 1 && pick.id === state.openId && guard < 8) {
      pick = terms[Math.floor(Math.random() * terms.length)];
      guard += 1;
    }
    state.query = "";
    state.category = "All";
    searchEl.value = "";
    state.openId = pick.id;
    state.focusId = pick.id;
    state.scrollId = pick.id;
    render();
  });

  resultsEl.addEventListener("click", (event) => {
    const related = event.target.closest("[data-related]");
    if (related) {
      reveal(related.dataset.related);
      return;
    }
    const toggle = event.target.closest("[data-toggle]");
    if (!toggle) return;
    const id = toggle.dataset.toggle;
    const willOpen = state.openId !== id;
    state.openId = willOpen ? id : null;
    state.focusId = id;
    if (willOpen) state.scrollId = id;
    render();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && document.activeElement !== searchEl && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      searchEl.focus();
    }
    if (event.key === "Escape" && document.activeElement !== searchEl && state.openId) {
      const id = state.openId;
      state.openId = null;
      state.focusId = id;
      render();
    }
  });

  const hash = decodeURIComponent(location.hash.replace(/^#/, ""));
  if (byId.has(hash)) {
    state.openId = hash;
    state.scrollId = hash;
  }

  renderChips();
  render();

  const sentinel = document.createElement("div");
  sentinel.setAttribute("aria-hidden", "true");
  sentinel.className = "sticky-sentinel";
  toolbarEl.before(sentinel);
  const observer = new IntersectionObserver(
    ([entry]) => toolbarEl.classList.toggle("is-stuck", !entry.isIntersecting),
    { threshold: [0, 1] }
  );
  observer.observe(sentinel);
  } catch (err) {
    console.error(err);
    const results = document.getElementById("results");
    if (results) {
      results.replaceChildren();
      const message = document.createElement("p");
      message.className = "empty";
      message.textContent = "The dictionary could not start. Check terms.js for a syntax error, then reload.";
      results.append(message);
    }
  }
})();
