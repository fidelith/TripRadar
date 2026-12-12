function initTripRadar() {
  "use strict";
  const $ = id => document.getElementById(id);
  const {cities, resolveCity, search, formatDistance, distance, walkingMinutes, metresForMinutes, formatWalk, radarScale, radarPoint,
    formatClock, formatHours, placeStatus, formatStatus} = TripRadar;
  const categories = {"All places": "all", Restaurants: "food", Attractions: "sight", Stays: "stay"};
  const widerRadiusKm = 10;
  const selected = new Set();
  const modal = $("modal");
  let activeCity;
  let budget = 0;
  let leave = null;
  let maxPrice = null;
  let sortKey = "rating";
  let leaveMode = "any";
  let openOnly = true;
  let radarSelected = null;
  let radarOpen = false;
  const radarShape = {Restaurants: "circle", Attractions: "diamond", Stays: "square"};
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
    minutes: budget || undefined,
    leave: leave === null ? undefined : leave,
    openOnly,
    sort: sortKey,
    maxPrice: maxPrice === null ? undefined : maxPrice
  });

  $("city-options").replaceChildren(...cities.map(city => new Option(city.country, city.name)));
  $("categories").innerHTML = Object.entries(categories).map(([name, symbol], i) =>
    `<label class="category"><input type="radio" name="category" value="${name}" ${i === 0 ? "checked" : ""}>
     ${icon(symbol)}<span>${name}</span></label>`).join("");
  $("presets").innerHTML = [5, 10, 15, 20].map(km =>
    `<button type="button" data-km="${km}">${km} km</button>`).join("");
  $("leave-presets").innerHTML = [["any", "Any time"], ["now", "Now"], ["480", "08:00"], ["720", "12:00"], ["840", "14:00"], ["900", "15:00"], ["1140", "19:00"], ["1320", "22:00"]].map(([mode, label]) =>
    `<button type="button" data-leave="${mode}">${label}</button>`).join("");
  $("price-presets").innerHTML = [["any", "Any price"], ["0", "Free"], ["1", "Up to €"], ["2", "Up to €€"]].map(([level, label]) =>
    `<button type="button" data-price="${level}">${label}</button>`).join("");
  $("time-presets").innerHTML = [0, 10, 15, 20, 30, 45].map(min =>
    `<button type="button" data-min="${min}">${min ? min + " min" : "Any time"}</button>`).join("");

  function hoursLine(place) {
    if (leave === null) return "";
    const status = placeStatus(place, leave);
    return `<p class="hours" data-state="${status.state}"><span class="hours-dot" aria-hidden="true"></span><span class="hours-text">${formatStatus(status)}</span></p>`;
  }
  function card(place) {
    return `<article class="card" data-place="${place.id}"${leave === null ? "" : ` data-hours="${placeStatus(place, leave).state}"`}>
      <button type="button" class="card-photo" data-detail="${place.id}" aria-label="View ${place.name}">
        <img src="assets/${place.image}.jpg" alt=""><span class="badge">${icon(categories[place.category])}${place.category}</span>
      </button>
      <div class="card-info">
        <h3 class="place-name"><button type="button" data-detail="${place.id}">${place.name}</button></h3>
        <p class="kind">${place.kind} · ${place.price}</p>
        <div class="metrics"><span class="score" aria-label="${place.rating} stars, ${place.reviews} reviews"><b aria-hidden="true">★</b> ${place.rating.toFixed(1)} <small>(${place.reviews})</small></span>
        <span class="distance" title="Straight-line distance from ${activeCity.origin}">${icon("pin")}${formatDistance(place)}</span>
        <span class="walk" title="${walkNote}">${icon("walk")}<span class="walk-text">${walk(place)}</span></span></div>
        ${hoursLine(place)}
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
    document.querySelectorAll("[data-leave]").forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.leave === leaveMode)));
    document.querySelectorAll("[data-price]").forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.price === (maxPrice === null ? "any" : String(maxPrice)))));
    $("sort").value = sortKey;
    $("open-only").checked = openOnly;
    $("open-only").disabled = leave === null;
    $("leave-time").value = leave === null ? "" : formatClock(leave);
    const matches = activeCity ? search(options, activeCity.places) : [];
    $("sort-field").hidden = !matches.length;
    $("results-heading").textContent = activeCity ? "Places to explore" : "City search";
    $("result-count").textContent = activeCity
      ? `${matches.length} ${matches.length === 1 ? "place" : "places"} within ${options.radius} km${budget ? ` and ${budget} min on foot` : ""}${maxPrice === null ? "" : ` · ${["free only", "up to €", "up to €€"][maxPrice]}`}${leave === null ? "" : ` · leaving ${formatClock(leave)}${openOnly ? " · open on arrival" : ""}`}`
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
      const canDropPrice = maxPrice !== null &&
        search({...options, maxPrice: undefined}, activeCity.places).length > 0;
      const dropPriceButton = canDropPrice
        ? `<button type="button" class="primary" data-action="drop-price">Remove price limit</button>`
        : "";
      const canShowClosed = leave !== null && openOnly &&
        search({...options, openOnly: false}, activeCity.places).length > 0;
      const showClosedButton = canShowClosed
        ? `<button type="button" class="primary" data-action="show-closed">Show closed places</button>`
        : "";
      const dropTimeButton = canDropTime
        ? `<button type="button" class="primary" data-action="drop-time">Remove time limit</button>`
        : "";
      $("cards").innerHTML = `<div class="empty"><h3>No places match these filters</h3>
        <p>${budget || leave !== null || maxPrice !== null ? "Try a longer walking time, another time of day, a higher price limit, a wider radius or a lower minimum rating." : "Try a wider radius or a lower minimum rating."}</p>
        ${widenButton}${dropTimeButton}${showClosedButton}${dropPriceButton}
        <button type="button" class="secondary" data-action="reset">Reset filters</button></div>`;
    } else {
      $("cards").innerHTML = `<div class="empty"><h3>Choose an available city guide</h3>
        <div class="city-choices">${cities.map(city =>
          `<button type="button" class="secondary" data-city="${city.id}">${city.name}</button>`).join("")}</div></div>`;
    }
    renderRadar(matches);
    $("chosen").hidden = !chosenId;
    $("chosen").textContent = chosenId ? `Your choice: ${byId(chosenId).name}` : "";
    updateSelection();
  }

  function radarMark(shape) {
    return shape === "circle" ? `<circle class="radar-mark" r="6"/>`
      : `<rect class="radar-mark" x="-5" y="-5" width="10" height="10"${shape === "diamond" ? ` transform="rotate(45)"` : ""}/>`;
  }
  /* Maps are loaded as scripts (they also work from file:// and plain HTTP) when a guide with a map is opened. */
  const mapLoads = {};
  function loadMap(key) {
    const known = () => (window.TripRadarMaps || {})[key];
    if (known()) return Promise.resolve(known());
    mapLoads[key] = mapLoads[key] || new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = `maps/${key}.js`;
      script.onload = () => known() ? resolve(known()) : reject(new Error(`Map ${key} is empty`));
      script.onerror = () => { delete mapLoads[key]; reject(new Error(`Map ${key} not found`)); };
      document.head.appendChild(script);
    });
    return mapLoads[key];
  }
  /* The map shares the scale of the rings: the outer ring is the walking time in metres, drawn as 100 units. */
  function mapMarkup(map, scale) {
    const outerMetres = metresForMinutes(scale.outer);
    const factor = 100 / outerMetres;
    const {layers} = map;
    return `<defs><clipPath id="radar-clip"><circle r="100"/></clipPath></defs>
      <g clip-path="url(#radar-clip)"><circle class="radar-land" r="100"/>
        <g class="radar-map" data-outer-minutes="${scale.outer}" data-outer-metres="${Math.round(outerMetres)}"
           data-zoom="${scale.outer > 45 ? "far" : "near"}" transform="scale(${factor} ${-factor})">
          <path class="map-water" d="${layers.water}"/><path class="map-parks" d="${layers.parks}"/>
          ${map.rivers.map(river => `<path class="map-river" stroke-width="${river.width}" d="${river.d}"/>`).join("")}
          <path class="map-rail" d="${layers.rail}"/><path class="map-minor" d="${layers.minor}"/>
          <path class="map-main-casing" d="${layers.main}"/><path class="map-main" d="${layers.main}"/>
          <path class="map-major-casing" d="${layers.major}"/><path class="map-major" d="${layers.major}"/>
        </g></g>`;
  }
  function updateRadarSelection() {
    const place = radarSelected && activeCity ? byId(radarSelected) : null;
    document.querySelectorAll(".radar-point").forEach(point =>
      point.classList.toggle("is-selected", point.dataset.radar === radarSelected));
    const linked = radarOpen ? radarSelected : null;
    document.querySelectorAll("#cards .card").forEach(cardElement =>
      cardElement.setAttribute("data-linked", String(cardElement.dataset.place === linked)));
    $("radar-readout").innerHTML = place
      ? `<strong>${place.name}</strong> · ${place.kind}<br>${walk(place)} on foot · ${metres(place)} · ★ ${place.rating.toFixed(1)} (${place.reviews})
         <button type="button" class="text-btn" data-detail="${place.id}">Details</button>`
      : "No marker selected.";
  }
  function renderRadar(matches) {
    const toggle = $("radar-toggle");
    toggle.hidden = !matches.length;
    toggle.setAttribute("aria-expanded", String(radarOpen));
    toggle.querySelector(".radar-toggle-text").textContent = radarOpen ? "Hide radar" : "Show radar";
    $("radar").hidden = !radarOpen || !matches.length;
    if (!matches.length) radarSelected = null;
    if ($("radar").hidden) { updateRadarSelection(); return; }
    if (radarSelected && !matches.some(place => place.id === radarSelected)) radarSelected = null;
    const scale = radarScale(budget || Math.max(...matches.map(walkingMinutes)));
    const ring = minutes => (100 * minutes / scale.outer).toFixed(2);
    $("radar-origin").textContent = activeCity.origin;
    const key = activeCity.map;
    const map = key && (window.TripRadarMaps || {})[key];
    if (key && !map) {
      /* Redraw only the radar when the map arrives, so the cards are not replaced under the user's hands. */
      loadMap(key).then(() => {
        if (activeCity && activeCity.map === key && radarOpen) renderRadar(search(filters(), activeCity.places));
      }).catch(() => {});
    }
    $("radar-svg").classList.toggle("has-map", Boolean(map));
    $("radar-attribution").hidden = !map;
    $("radar-svg").innerHTML = `${map ? mapMarkup(map, scale) : ""}
      <line class="radar-axis" x1="-100" y1="0" x2="100" y2="0"/><line class="radar-axis" x1="0" y1="-100" x2="0" y2="100"/>
      ${scale.rings.slice().reverse().map(minutes =>
        `<circle class="radar-ring${minutes === scale.outer ? " outer" : ""}" r="${ring(minutes)}"/>`).join("")}
      ${scale.rings.map(minutes =>
        `<text class="radar-ring-label" data-minutes="${minutes}" x="0" y="${-ring(minutes) - 2.5}">${formatWalk(minutes)}</text>`).join("")}
      <text class="radar-north" x="0" y="-116">N</text>
      <circle class="radar-origin" r="3.5"><title>${activeCity.origin}</title></circle>
      ${matches.map(place => {
        const {x, y} = radarPoint(place, scale.outer);
        const shape = radarShape[place.category];
        return `<g class="radar-point shape-${shape}" data-radar="${place.id}" tabindex="0" role="button"
          aria-label="${place.name}, ${walk(place)} on foot, rating ${place.rating.toFixed(1)}"
          transform="translate(${(x * 100).toFixed(2)} ${(y * 100).toFixed(2)})"><title>${place.name} · ${walk(place)}</title>
          <circle class="hit" r="8"/>${radarMark(shape)}</g>`;
      }).join("")}`;
    updateRadarSelection();
  }
  function selectMarker(id) {
    radarSelected = radarSelected === id ? null : id;
    updateRadarSelection();
  }

  function setLeave(mode) {
    leaveMode = mode;
    if (mode === "any") leave = null;
    else if (mode === "now") {
      const now = new Date();
      leave = now.getHours() * 60 + now.getMinutes();
    } else leave = Number(mode);
    render();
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
    leave = null;
    leaveMode = "any";
    openOnly = true;
    maxPrice = null;
    sortKey = "rating";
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
        <p class="detail-hours"><strong>Opening hours</strong><span id="detail-hours">${formatHours(place.hours)}</span></p>
        ${leave === null ? "" : `<p class="detail-arrival" id="detail-arrival">${formatStatus(placeStatus(place, leave))}</p>`}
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
      ${values("Opening hours", p => formatHours(p.hours))}${leave === null ? "" : values("On arrival", p => formatStatus(placeStatus(p, leave)))}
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
  $("radar-svg").addEventListener("click", event => {
    const point = event.target.closest(".radar-point");
    if (point) selectMarker(point.dataset.radar);
  });
  $("radar-svg").addEventListener("keydown", event => {
    const point = event.target.closest(".radar-point");
    if (point && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      selectMarker(point.dataset.radar);
    }
  });
  function setRadarOpen(open) {
    radarOpen = open;
    render();
    $("announce").textContent = open ? "Radar shown" : "Radar hidden";
  }
  $("radar-toggle").addEventListener("click", () => setRadarOpen(!radarOpen));
  $("radar-close").addEventListener("click", () => {
    setRadarOpen(false);
    $("radar-toggle").focus();
  });
  $("leave-presets").addEventListener("click", event => {
    const button = event.target.closest("[data-leave]");
    if (button) setLeave(button.dataset.leave);
  });
  $("leave-time").addEventListener("change", event => {
    if (!event.target.value) return setLeave("any");
    const [hours, minutes] = event.target.value.split(":").map(Number);
    leave = hours * 60 + minutes;
    leaveMode = "custom";
    render();
  });
  $("open-only").addEventListener("change", event => {
    openOnly = event.target.checked;
    render();
  });
  $("price-presets").addEventListener("click", event => {
    const button = event.target.closest("[data-price]");
    if (!button) return;
    maxPrice = button.dataset.price === "any" ? null : Number(button.dataset.price);
    render();
  });
  $("sort").addEventListener("change", event => {
    sortKey = event.target.value;
    render();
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
    if (action === "drop-price") {
      maxPrice = null;
      render();
      $("price-presets").querySelector('[data-price="any"]').focus();
    }
    if (action === "show-closed") {
      openOnly = false;
      render();
      $("open-only").focus();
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
