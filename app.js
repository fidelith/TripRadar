function initTripRadar() {
  "use strict";
  const $ = id => document.getElementById(id);
  const {places, search, formatDistance, distance} = TripRadar;
  const categories = {"All places": "all", Restaurants: "food", Attractions: "sight", Stays: "stay"};
  const selected = new Set();
  const modal = $("modal");
  let inBarcelona = true;
  let chosenId = null;
  let returnToComparison = false;

  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const byId = id => places.find(place => place.id === id);
  const metres = place => `${distance(place).toLocaleString("en-GB")} m`;
  const filters = () => ({
    category: document.querySelector('input[name="category"]:checked').value,
    radius: Number($("radius").value),
    rating: Number($("rating").value)
  });

  $("categories").innerHTML = Object.entries(categories).map(([name, symbol], i) =>
    `<label class="category"><input type="radio" name="category" value="${name}" ${i === 0 ? "checked" : ""}>
     ${icon(symbol)}<span>${name}</span></label>`).join("");
  $("presets").innerHTML = [5, 10, 15, 20].map(km =>
    `<button type="button" data-km="${km}">${km} km</button>`).join("");

  function card(place) {
    return `<article class="card" data-place="${place.id}">
      <button type="button" class="card-photo" data-detail="${place.id}" aria-label="View ${place.name}">
        <img src="assets/${place.image}.jpg" alt=""><span class="badge">${icon(categories[place.category])}${place.category}</span>
      </button>
      <div class="card-info">
        <h3 class="place-name"><button type="button" data-detail="${place.id}">${place.name}</button></h3>
        <p class="kind">${place.kind} · ${place.price}</p>
        <div class="metrics"><span class="score" aria-label="${place.rating} stars, ${place.reviews} reviews"><b aria-hidden="true">★</b> ${place.rating.toFixed(1)} <small>(${place.reviews})</small></span>
        <span class="distance" title="Straight-line distance from Plaça de Catalunya">${icon("pin")}${formatDistance(place)}</span></div>
      </div>
      <div class="card-foot"><button type="button" data-toggle="${place.id}" aria-label="Compare ${place.name}"></button>
        <button type="button" data-detail="${place.id}" aria-label="Details for ${place.name}">Details ${icon("arrow")}</button></div>
    </article>`;
  }

  function updateSelection() {
    document.querySelectorAll("[data-toggle]").forEach(button => {
      const active = selected.has(button.dataset.toggle);
      button.setAttribute("aria-pressed", String(active));
      button.disabled = !active && selected.size >= 3;
      button.title = button.disabled ? "Remove a selected place to add another" : "";
      button.innerHTML = icon(active ? "check" : "plus") + (active ? "Selected" : "Compare");
    });
    $("nav-count").textContent = selected.size;
    $("tray").hidden = selected.size === 0;
    $("tray-count").textContent = `${selected.size} of 3 selected`;
    $("tray-help").textContent = selected.size < 2 ? "Add one more to compare" : "Ready to compare";
    $("open-compare").disabled = selected.size < 2;
  }

  function render() {
    const options = filters();
    $("radius-value").textContent = `${options.radius} km`;
    $("radius").setAttribute("aria-valuetext", `${options.radius} kilometres`);
    document.querySelectorAll("[data-km]").forEach(button =>
      button.setAttribute("aria-pressed", String(Number(button.dataset.km) === options.radius)));
    const matches = inBarcelona ? search(options) : [];
    document.querySelector(".hero").hidden = !inBarcelona;
    $("sort-note").hidden = !matches.length;
    $("results-heading").textContent = inBarcelona ? "Places to explore" : "City search";
    $("result-count").textContent = inBarcelona
      ? `${matches.length} ${matches.length === 1 ? "place" : "places"} within ${options.radius} km`
      : "No matching destination";
    if (matches.length) {
      $("cards").innerHTML = matches.map(card).join("");
    } else if (inBarcelona) {
      $("cards").innerHTML = `<div class="empty"><h3>No places match these filters</h3>
        <p>Try a wider radius or a lower minimum rating.</p><button class="secondary" data-action="reset">Reset filters</button></div>`;
    } else {
      $("cards").innerHTML = `<div class="empty"><h3>Barcelona is available in this demo</h3>
        <p>Explore its restaurants, attractions and stays from Plaça de Catalunya.</p>
        <button class="primary" data-action="barcelona">Explore Barcelona ${icon("arrow")}</button></div>`;
    }
    $("chosen").hidden = !chosenId || !inBarcelona;
    if (chosenId) $("chosen").textContent = `Your choice: ${byId(chosenId).name}`;
    updateSelection();
  }

  function resetFilters() {
    document.querySelector('input[value="All places"]').checked = true;
    $("radius").value = 10;
    $("rating").value = 0;
    render();
  }
  function showBarcelona() {
    $("city").value = "Barcelona";
    inBarcelona = true;
    render();
  }
  function openModal(wide = false) {
    modal.classList.toggle("wide", wide);
    if (!modal.open) modal.showModal();
    $("dialog-title").focus({preventScroll: true});
    modal.scrollTop = 0;
  }
  function openDetail(id, fromComparison = false) {
    const place = byId(id);
    returnToComparison = fromComparison;
    $("dialog-body").innerHTML = `<img class="detail-photo" src="assets/${place.image}.jpg" alt="">
      <div class="dialog-content"><p class="region">${place.category}</p>
        <h2 id="dialog-title" class="dialog-heading" tabindex="-1">${place.name}</h2>
        <p class="kind">${place.kind}</p><p class="intro">${place.description}</p>
        <dl class="detail-data"><div><dt>From Plaça de Catalunya</dt><dd>${metres(place)}</dd></div>
        <div><dt>Guest rating</dt><dd>★ ${place.rating.toFixed(1)}</dd></div><div><dt>Reviews</dt><dd>${place.reviews}</dd></div></dl>
        <div class="detail-actions"><button class="secondary" data-action="${fromComparison ? "compare" : "close"}">${fromComparison ? "Back to comparison" : "Back to results"}</button>
        <button class="primary" data-choose="${id}">${icon("check")}Choose this place</button></div></div>`;
    openModal();
  }
  function openComparison() {
    returnToComparison = false;
    const picks = [...selected].map(byId);
    const values = (label, fn) =>
      `<tr><th scope="row">${label}</th>${picks.map(p => `<td>${fn(p)}</td>`).join("")}</tr>`;
    const rows = picks.length >= 2 ? `<div class="table-scroll"><table class="comparison" aria-label="Selected places">
      <thead><tr><td></td>${picks.map(p => `<th scope="col"><img src="assets/${p.image}.jpg" alt=""><div class="compare-title">${p.name}</div></th>`).join("")}</tr></thead>
      <tbody>${values("Type", p => p.kind)}${values("Distance", metres)}${values("Rating", p => "★ " + p.rating.toFixed(1))}
      ${values("Reviews", p => p.reviews)}${values("Price", p => p.price)}
      ${values("Explore", p => `<button class="text-btn" data-detail="${p.id}">View details</button>`)}
      ${values("Selection", p => `<button class="text-btn" data-remove="${p.id}" aria-label="Remove ${p.name}">Remove</button>`)}</tbody></table></div>` :
      (picks.length ? `<p>${picks[0].name} <button class="text-btn" data-remove="${picks[0].id}">Remove</button></p>` : "");
    $("dialog-body").innerHTML = `<div class="dialog-content"><p class="region">Your selection</p>
      <h2 id="dialog-title" class="dialog-heading" tabindex="-1">Compare places</h2>
      <p class="intro">${picks.length >= 2 ? "Distances are measured from Plaça de Catalunya." : "Select Compare on two or three place cards to see them side by side."}</p>${rows}
      <button class="secondary" data-action="close">Back to results</button></div>`;
    openModal(picks.length >= 2);
  }

  $("city-form").addEventListener("submit", event => {
    event.preventDefault();
    const query = $("city").value.trim().toLowerCase().replace(/\s+/g, " ");
    if (["barcelona", "barcelona, spain", "barcelona spain"].includes(query)) {
      showBarcelona();
    } else {
      inBarcelona = false;
      selected.clear();
      chosenId = null;
      render();
    }
  });
  $("categories").addEventListener("change", render);
  $("radius").addEventListener("input", render);
  $("rating").addEventListener("change", render);
  $("presets").addEventListener("click", event => {
    const button = event.target.closest("[data-km]");
    if (button) {
      $("radius").value = button.dataset.km;
      render();
    }
  });
  $("reset").addEventListener("click", resetFilters);
  $("nav-compare").addEventListener("click", openComparison);
  $("open-compare").addEventListener("click", openComparison);
  $("dismiss").addEventListener("click", () => modal.close());
  modal.addEventListener("close", () => { returnToComparison = false; });
  modal.addEventListener("cancel", event => {
    if (returnToComparison) {
      event.preventDefault();
      openComparison();
    }
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const {detail, toggle, action, remove, choose} = button.dataset;
    if (detail) openDetail(detail, modal.open);
    if (toggle) {
      if (selected.has(toggle)) selected.delete(toggle);
      else if (selected.size < 3) selected.add(toggle);
      updateSelection();
      $("announce").textContent = `${selected.size} places selected for comparison`;
    }
    if (remove) {
      selected.delete(remove);
      updateSelection();
      openComparison();
    }
    if (choose) {
      chosenId = choose;
      modal.close();
      $("chosen").hidden = false;
      $("chosen").textContent = `Your choice: ${byId(choose).name}`;
      $("announce").textContent = $("chosen").textContent;
    }
    if (action === "compare") openComparison();
    if (action === "close") modal.close();
    if (action === "reset") { resetFilters(); $("reset").focus(); }
    if (action === "barcelona") { showBarcelona(); $("city").focus(); }
  });
  render();
}

initTripRadar();
