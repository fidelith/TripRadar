function initTripRadar() {
  "use strict";
  const $ = id => document.getElementById(id);
  const {cities, resolveCity, search, formatDistance, distance, walkingMinutes, formatWalk} = TripRadar;
  const categories = {"All places": "all", Restaurants: "food", Attractions: "sight", Stays: "stay"};
  const widerRadiusKm = 10;
  const selected = new Set();
  const modal = $("modal");
  let activeCity;
  let budget = 0;
  let chosenId = null;
  let returnToComparison = false;

  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const byId = id => activeCity.places.find(place => place.id === id);
  const metres = place => `${distance(place).toLocaleString("en-GB")} m`;
  const walk = place => formatWalk(walkingMinutes(place));
  const walkNote = "Estimate: straight-line distance × 1.3 at 5 km/h. It is not a route.";
  const filters = () => ({
    category: document.querySelector('input[name="category"]:checked').value,
    radius: Number($("radius").value),
    rating: Number($("rating").value),
    minutes: budget || undefined
  });

  $("city-options").replaceChildren(...cities.map(city => new Option(city.country, city.name)));
  $("categories").innerHTML = Object.entries(categories).map(([name, symbol], i) =>
    `<label class="category"><input type="radio" name="category" value="${name}" ${i === 0 ? "checked" : ""}>
     ${icon(symbol)}<span>${name}</span></label>`).join("");
  $("presets").innerHTML = [5, 10, 15, 20].map(km =>
    `<button type="button" data-km="${km}">${km} km</button>`).join("");
  $("time-presets").innerHTML = [0, 10, 15, 20, 30, 45].map(min =>
    `<button type="button" data-min="${min}">${min ? min + " min" : "Any time"}</button>`).join("");

  function card(place) {
    return `<article class="card" data-place="${place.id}">
      <button type="button" class="card-photo" data-detail="${place.id}" aria-label="View ${place.name}">
        <img src="assets/${place.image}.jpg" alt=""><span class="badge">${icon(categories[place.category])}${place.category}</span>
      </button>
      <div class="card-info">
        <h3 class="place-name"><button type="button" data-detail="${place.id}">${place.name}</button></h3>
        <p class="kind">${place.kind} · ${place.price}</p>
        <div class="metrics"><span class="score" aria-label="${place.rating} stars, ${place.reviews} reviews"><b aria-hidden="true">★</b> ${place.rating.toFixed(1)} <small>(${place.reviews})</small></span>
        <span class="distance" title="Straight-line distance from ${activeCity.origin}">${icon("pin")}${formatDistance(place)}</span>
        <span class="walk" title="${walkNote}">${icon("walk")}<span class="walk-text">${walk(place)}</span></span></div>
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
    document.querySelectorAll("[data-min]").forEach(button =>
      button.setAttribute("aria-pressed", String(Number(button.dataset.min) === budget)));
    const matches = activeCity ? search(options, activeCity.places) : [];
    $("sort-note").hidden = !matches.length;
    $("results-heading").textContent = activeCity ? "Places to explore" : "City search";
    $("result-count").textContent = activeCity
      ? `${matches.length} ${matches.length === 1 ? "place" : "places"} within ${options.radius} km${budget ? ` and ${budget} min on foot` : ""}`
      : "No matching destination";
    if (matches.length) {
      $("cards").innerHTML = matches.map(card).join("");
    } else if (activeCity) {
      const canWiden = options.radius < widerRadiusKm &&
        search({...options, radius: widerRadiusKm}, activeCity.places).length > 0;
      const widenButton = canWiden
        ? `<button type="button" class="primary" data-action="widen">Widen to ${widerRadiusKm} km</button>`
        : "";
      const canDropTime = budget > 0 &&
        search({...options, minutes: undefined}, activeCity.places).length > 0;
      const dropTimeButton = canDropTime
        ? `<button type="button" class="primary" data-action="drop-time">Remove time limit</button>`
        : "";
      $("cards").innerHTML = `<div class="empty"><h3>No places match these filters</h3>
        <p>${budget ? "Try a longer walking time, a wider radius or a lower minimum rating." : "Try a wider radius or a lower minimum rating."}</p>
        ${widenButton}${dropTimeButton}
        <button type="button" class="secondary" data-action="reset">Reset filters</button></div>`;
    } else {
      $("cards").innerHTML = `<div class="empty"><h3>Choose an available city guide</h3>
        <div class="city-choices">${cities.map(city =>
          `<button type="button" class="secondary" data-city="${city.id}">${city.name}</button>`).join("")}</div></div>`;
    }
    $("chosen").hidden = !chosenId;
    $("chosen").textContent = chosenId ? `Your choice: ${byId(chosenId).name}` : "";
    updateSelection();
  }

  function setBudget(minutes) {
    budget = Number(minutes);
    render();
  }

  function setRadius(km) {
    $("radius").value = km;
    render();
  }

  function resetFilters() {
    document.querySelector('input[value="All places"]').checked = true;
    $("radius").value = 10;
    $("rating").value = 0;
    budget = 0;
    render();
  }
  function showCity(city) {
    if (activeCity !== city) {
      selected.clear();
      chosenId = null;
      $("announce").textContent = "";
    }
    activeCity = city;
    const hero = document.querySelector(".hero");
    hero.hidden = !city;
    $("nav-compare").disabled = !city;
    document.title = city ? `TripRadar | Explore ${city.name}` : "TripRadar | City search";
    if (city) {
      $("city").value = city.name;
      $("destination").textContent = city.name;
      $("region").textContent = [city.region, city.country].filter(Boolean).join(", ");
      $("origin").textContent = `Exploring from ${city.origin}`;
      hero.style.setProperty("--city-image", city.hero
        ? `url("assets/${city.hero}.jpg")`
        : "linear-gradient(135deg, #184d43, #5f8f7a)");
    }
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
        <dl class="detail-data"><div><dt>From ${activeCity.origin}</dt><dd>${metres(place)}</dd></div>
        <div><dt>On foot</dt><dd id="detail-walk">${walk(place)}</dd></div>
        <div><dt>Guest rating</dt><dd>★ ${place.rating.toFixed(1)}</dd></div><div><dt>Reviews</dt><dd>${place.reviews}</dd></div></dl>
        <p class="walk-note">${walkNote}</p>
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
      <tbody>${values("Type", p => p.kind)}${values("Distance", metres)}${values("Walking", walk)}${values("Rating", p => "★ " + p.rating.toFixed(1))}
      ${values("Reviews", p => p.reviews)}${values("Price", p => p.price)}
      ${values("Explore", p => `<button class="text-btn" data-detail="${p.id}">View details</button>`)}
      ${values("Selection", p => `<button class="text-btn" data-remove="${p.id}" aria-label="Remove ${p.name}">Remove</button>`)}</tbody></table></div>` :
      (picks.length ? `<p>${picks[0].name} <button class="text-btn" data-remove="${picks[0].id}">Remove</button></p>` : "");
    $("dialog-body").innerHTML = `<div class="dialog-content"><p class="region">Your selection</p>
      <h2 id="dialog-title" class="dialog-heading" tabindex="-1">Compare places</h2>
      <p class="intro">${picks.length >= 2 ? `Distances are measured from ${activeCity.origin}.` : "Select Compare on two or three place cards to see them side by side."}</p>${rows}
      <button class="secondary" data-action="close">Back to results</button></div>`;
    openModal(picks.length >= 2);
  }

  $("city-form").addEventListener("submit", event => {
    event.preventDefault();
    showCity(resolveCity($("city").value));
  });
  $("categories").addEventListener("change", render);
  $("radius").addEventListener("input", render);
  $("rating").addEventListener("change", render);
  $("presets").addEventListener("click", event => {
    const button = event.target.closest("[data-km]");
    if (button) setRadius(button.dataset.km);
  });
  $("time-presets").addEventListener("click", event => {
    const button = event.target.closest("[data-min]");
    if (button) setBudget(button.dataset.min);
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
    if (action === "widen") {
      setRadius(widerRadiusKm);
      $("radius").focus();
    }
    if (action === "drop-time") {
      setBudget(0);
      $("time-presets").querySelector('[data-min="0"]').focus();
    }
    if (action === "reset") { resetFilters(); $("reset").focus(); }
    if (button.dataset.city) {
      showCity(cities.find(city => city.id === button.dataset.city));
      $("city").focus();
    }
  });
  showCity(cities[0]);
}

initTripRadar();
