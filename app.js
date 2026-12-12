function initTripRadar() {
  "use strict";
  const $ = id => document.getElementById(id);
  const {cities, resolveCity, search, formatDistance, distance, walkingMinutes, formatWalk,
    formatClock, formatHours, placeStatus, formatStatus, compareVerdict, formatVerdict,
    placePosition, detectPlatform, mapsUrl, mapsLabel,
    shortlistLimit, addSaved, removeSaved, restoreSaved, parseSaved, describeFilters, hiddenFilterCount} = TripRadar;
  const Guides = TripRadarGuides;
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
  let moreOpen = false;
  let chosenId = null;
  let returnTo = null;
  const storageKey = "tripradar.saved.v1";
  let storageWorks = true;
  let lastRemoved = null;
  let toastTimer;
  const readStorage = () => {
    try { return window.localStorage.getItem(storageKey); } catch (error) { storageWorks = false; return null; }
  };
  /* The stored shortlist may hold generated guides, so those guides are looked up before the list is read. */
  const storedText = readStorage();
  const storedGuides = () => {
    try {
      const data = JSON.parse(storedText);
      return data && typeof data === "object" ? Object.keys(data).map(Guides.guideById).filter(Boolean) : [];
    } catch (error) { return []; }
  };
  let saved = parseSaved(storedText, [...new Set([...cities, ...storedGuides()])]);
  const persist = () => {
    try { window.localStorage.setItem(storageKey, JSON.stringify(saved)); } catch (error) { storageWorks = false; }
  };
  const savedList = () => activeCity ? saved[activeCity.id] || [] : [];

  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const byId = id => activeCity.places.find(place => place.id === id);
  const metres = place => `${distance(place).toLocaleString("en-GB")} m`;
  const platform = detectPlatform(navigator.userAgent, navigator.maxTouchPoints);
  const escapeAttribute = text => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  const mapLink = (place, attributes = "") =>
    `<a ${attributes} href="${escapeAttribute(mapsUrl(platform, placePosition(activeCity, place), place.name))}" target="_blank" rel="noopener">${mapsLabel(platform)}</a>`;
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

  $("categories").innerHTML = Object.entries(categories).map(([name, symbol], i) =>
    `<label class="category"><input type="radio" name="category" value="${name}" ${i === 0 ? "checked" : ""}>
     ${icon(symbol)}<span>${name}</span></label>`).join("");
  $("presets").innerHTML = [5, 10, 15, 20].map(km =>
    `<button type="button" data-km="${km}">${km} km</button>`).join("");
  $("leave-select").innerHTML = [["any", "Any time"], ["now", "Now"], ["480", "08:00"], ["720", "12:00"], ["900", "15:00"], ["1140", "19:00"], ["custom", "Other time…"]].map(([value, label]) =>
    `<option value="${value}">${label}</option>`).join("");
  $("price-presets").innerHTML = [["any", "Any price"], ["0", "Free"], ["1", "Up to €"], ["2", "Up to €€"]].map(([level, label]) =>
    `<button type="button" data-price="${level}">${label}</button>`).join("");
  $("time-presets").innerHTML = [0, 10, 15, 20, 30, 45].map(min =>
    `<button type="button" data-min="${min}">${min ? min + " min" : "Any"}</button>`).join("");

  function hoursLine(place) {
    if (leave === null) return "";
    const status = placeStatus(place, leave);
    return `<p class="hours" data-state="${status.state}"><span class="hours-dot" aria-hidden="true"></span><span class="hours-text">${formatStatus(status)}</span></p>`;
  }
  function card(place) {
    return `<article class="card" data-place="${place.id}"${leave === null ? "" : ` data-hours="${placeStatus(place, leave).state}"`}>
      <button type="button" class="save" data-save="${place.id}" aria-pressed="${savedList().includes(place.id)}" aria-label="Save ${place.name}">${icon("heart")}</button>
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
    document.querySelectorAll("[data-price]").forEach(button =>
      button.setAttribute("aria-pressed", String(button.dataset.price === (maxPrice === null ? "any" : String(maxPrice)))));
    $("sort").value = sortKey;
    $("leave-select").value = leaveMode;
    $("leave-custom").hidden = leaveMode !== "custom";
    $("open-only-row").hidden = leave === null;
    $("open-only").checked = openOnly;
    $("leave-time").value = leave === null ? "" : formatClock(leave);
    const chips = describeFilters(options);
    $("active-filters").hidden = !chips.length;
    $("active-filters").innerHTML = chips.map(chip =>
      `<li><button type="button" class="chip" data-clear="${chip.key}" aria-label="Remove filter: ${chip.label}">${chip.label}${icon("close")}</button></li>`).join("");
    const hiddenActive = hiddenFilterCount(options);
    $("no-filters").hidden = chips.length > 0;
    $("reset").disabled = !chips.length && sortKey === "rating";
    $("more-filters-toggle").querySelector(".toggle-text").textContent = moreOpen ? "Fewer filters" : "More filters";
    $("more-filters-count").hidden = !hiddenActive;
    $("more-filters-count").textContent = hiddenActive;
    $("more-filters-body").hidden = !moreOpen;
    $("more-filters-toggle").setAttribute("aria-expanded", String(moreOpen));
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
    $("chosen").hidden = !chosenId;
    $("chosen").textContent = chosenId ? `Your choice: ${byId(chosenId).name}` : "";
    updateSelection();
    updateSaved();
  }

  /* Focus only controls that are on screen: the filters behind "More filters" may be hidden. */
  const focusIfShown = element => { if (element && element.offsetParent !== null) element.focus(); };
  function clearFilter(key) {
    if (key === "category") document.querySelector('input[value="All places"]').checked = true;
    if (key === "radius") $("radius").value = 10;
    if (key === "rating") $("rating").value = 0;
    if (key === "minutes") budget = 0;
    if (key === "leave") { leave = null; leaveMode = "any"; }
    if (key === "price") maxPrice = null;
    render();
    $("results-heading").focus();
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
    $("nav-saved").disabled = !city;
    $("sample-note").hidden = !city || !city.generated;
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
  function updateSaved() {
    const list = savedList();
    $("saved-count").textContent = list.length;
    document.querySelectorAll("[data-save]").forEach(button =>
      button.setAttribute("aria-pressed", String(list.includes(button.dataset.save))));
  }
  function hideToast() {
    clearTimeout(toastTimer);
    const toast = $("toast");
    if (toast.hidePopover && toast.matches(":popover-open")) toast.hidePopover();
    toast.hidden = true;
  }
  /* An open modal dialog makes everything outside it inert, so the message lives inside the dialog while it is open. */
  function placeToast() {
    const toast = $("toast");
    const host = modal.open ? modal : document.body;
    if (toast.parentNode === host) return;
    const visible = !toast.hidden;
    if (toast.hidePopover && toast.matches(":popover-open")) toast.hidePopover();
    host.appendChild(toast);
    if (visible && toast.showPopover) toast.showPopover();
  }
  function showToast(text, withUndo) {
    const toast = $("toast");
    placeToast();
    $("toast-text").textContent = text;
    $("toast-undo").hidden = !withUndo;
    toast.hidden = false;
    if (toast.showPopover && !toast.matches(":popover-open")) toast.showPopover();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 8000);
  }
  function toggleSave(id) {
    const list = savedList();
    if (list.includes(id)) return unsave(id);
    const result = addSaved(list, id);
    if (result.full) return showToast(`Your shortlist is full (${shortlistLimit} places). Remove one to save another.`, false);
    saved[activeCity.id] = result.list;
    persist();
    updateSaved();
    $("announce").textContent = `${byId(id).name} saved to your shortlist`;
  }
  function unsave(id) {
    const list = savedList();
    lastRemoved = {cityId: activeCity.id, id, index: list.indexOf(id)};
    saved[activeCity.id] = removeSaved(list, id);
    persist();
    updateSaved();
    showToast(`Removed ${byId(id).name} from your shortlist.`, true);
    if (modal.dataset.view === "saved") openShortlist();
  }
  function undoRemove() {
    if (!lastRemoved) return;
    const {cityId, id, index} = lastRemoved;
    saved[cityId] = restoreSaved(saved[cityId], id, index);
    lastRemoved = null;
    persist();
    hideToast();
    updateSaved();
    if (modal.dataset.view === "saved") openShortlist();
  }
  function openShortlist() {
    modal.dataset.view = "saved";
    returnTo = null;
    const list = savedList();
    const rows = list.map(id => {
      const place = byId(id);
      const status = leave === null ? "" : ` · ${formatStatus(placeStatus(place, leave))}`;
      return `<li data-saved-item="${id}"><img src="assets/${place.image}.jpg" alt="">
        <div class="saved-info"><strong class="saved-name">${place.name}</strong><span>${place.kind} · ${place.price}</span><span>${walk(place)} on foot${status}</span></div>
        <div class="saved-actions"><button type="button" class="text-btn" data-detail="${id}" aria-label="Show details of ${place.name}">Details</button>
        <button type="button" class="text-btn" data-unsave="${id}" aria-label="Remove ${place.name} from your shortlist">Remove</button></div></li>`;
    }).join("");
    $("dialog-body").innerHTML = `<div class="dialog-content"><p class="region">${activeCity.name}</p>
      <h2 id="dialog-title" class="dialog-heading" tabindex="-1">Your shortlist</h2>
      <p class="saved-intro">Up to ${shortlistLimit} places per guide, kept in this browser.</p>
      ${storageWorks ? "" : `<p class="saved-note">This browser does not allow saving. Your list is kept until you close the page.</p>`}
      ${list.length ? `<ul class="saved-list">${rows}</ul>` : `<p class="saved-empty">Nothing saved yet. Select the heart on a place to keep it here.</p>`}
      <div class="detail-actions"><button class="secondary" data-action="close">Back to results</button>
      ${list.length >= 2 ? `<button class="primary" data-action="compare-saved">Compare saved places</button>` : ""}</div>
      ${list.length > 3 ? `<p class="saved-note">The comparison takes the first three.</p>` : ""}</div>`;
    openModal();
  }
  function openModal(wide = false) {
    modal.classList.toggle("wide", wide);
    if (!modal.open) modal.showModal();
    placeToast();
    $("dialog-title").focus({preventScroll: true});
    modal.scrollTop = 0;
  }
  function openDetail(id, from = null) {
    const place = byId(id);
    returnTo = from;
    modal.dataset.view = "detail";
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
        <p class="maps-note" id="maps-note">Fictional place: the map shows its position only, not a real business.</p>
        <div class="detail-actions"><button class="secondary" data-action="${from || "close"}">${from === "compare" ? "Back to comparison" : from === "saved" ? "Back to shortlist" : "Back to results"}</button>
        <button type="button" class="secondary save-detail" data-save="${id}" aria-pressed="${savedList().includes(id)}" aria-label="Save ${place.name}">${icon("heart")}Save</button>
        ${mapLink(place, 'id="detail-maps" class="secondary"')}
        <button class="primary" data-choose="${id}">${icon("check")}Choose this place</button></div></div>`;
    openModal();
  }
  function openComparison() {
    returnTo = null;
    modal.dataset.view = "compare";
    const picks = [...selected].map(byId);
    const verdict = picks.length >= 2 ? compareVerdict(picks, leave === null ? undefined : leave) : null;
    const values = (label, fn, row) =>
      `<tr><th scope="row">${label}</th>${picks.map(p => {
        const isBest = Boolean(row) && verdict.best[row].includes(p.id);
        return `<td${row ? ` data-row="${row}" data-place="${p.id}" data-best="${isBest}"` : ""}>${fn(p)}${isBest ? `<span class="best">Best</span>` : ""}</td>`;
      }).join("")}</tr>`;
    const rows = picks.length >= 2 ? `<div class="table-scroll"><table class="comparison" aria-label="Selected places">
      <thead><tr><td></td>${picks.map(p => `<th scope="col"><img src="assets/${p.image}.jpg" alt=""><div class="compare-title">${p.name}</div></th>`).join("")}</tr></thead>
      <tbody>${values("Type", p => p.kind)}${values("Distance", metres, "distance")}${values("Walking", walk, "walking")}${values("Rating", p => "★ " + p.rating.toFixed(1), "rating")}
      ${values("Reviews", p => p.reviews, "reviews")}${values("Price", p => p.price, "price")}
      ${values("Opening hours", p => formatHours(p.hours))}${leave === null ? "" : values("On arrival", p => formatStatus(placeStatus(p, leave)))}
      ${values("Map", p => mapLink(p, `class="text-btn" data-maps="${p.id}"`))}
      ${values("Explore", p => `<button class="text-btn" data-detail="${p.id}">View details</button>`)}
      ${values("Selection", p => `<button class="text-btn" data-remove="${p.id}" aria-label="Remove ${p.name}">Remove</button>`)}</tbody></table></div>` :
      (picks.length ? `<p>${picks[0].name} <button class="text-btn" data-remove="${picks[0].id}">Remove</button></p>` : "");
    $("dialog-body").innerHTML = `<div class="dialog-content"><p class="region">Your selection</p>
      <h2 id="dialog-title" class="dialog-heading" tabindex="-1">Compare places</h2>
      <p class="intro">${picks.length >= 2 ? `Distances are measured from ${activeCity.origin}.` : "Select Compare on two or three place cards to see them side by side."}</p>${verdict ? `
      <p class="verdict" id="verdict"><strong>Our pick:</strong> ${formatVerdict(verdict).slice("Our pick: ".length)}</p>
      <p class="verdict-note" id="verdict-note">A simple rule with equal weights for walking time, rating and price, and for the opening status when you chose a time. It is not a review.</p>` : ""}${rows}
      ${picks.length >= 2 ? `<p class="maps-note" id="maps-note">Fictional places: the maps show positions only, not real businesses.</p>` : ""}
      <button class="secondary" data-action="close">Back to results</button></div>`;
    openModal(picks.length >= 2);
  }

  /* The search bar is a combobox with a list of its own (the list of the browser cannot be styled and is hard to read). */
  const cityInput = $("city");
  const cityList = $("city-list");
  let suggestions = [];
  let activeSuggestion = -1;
  const escapeHtml = text => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  function closeSuggestions() {
    cityList.hidden = true;
    cityInput.setAttribute("aria-expanded", "false");
    cityInput.removeAttribute("aria-activedescendant");
    activeSuggestion = -1;
  }
  function setActiveSuggestion(index) {
    activeSuggestion = index;
    cityList.querySelectorAll('[role="option"]').forEach((option, i) => option.setAttribute("aria-selected", String(i === index)));
    if (index >= 0) {
      const option = $(`city-option-${index}`);
      cityInput.setAttribute("aria-activedescendant", option.id);
      option.scrollIntoView({block: "nearest"});
    } else cityInput.removeAttribute("aria-activedescendant");
  }
  /* While the field still holds the name of the open city the list offers the standard choice and not only that city. */
  const unchangedCity = () => Boolean(activeCity) && cityInput.value === activeCity.name;
  function showSuggestions() {
    suggestions = Guides.suggestCities(unchangedCity() ? "" : cityInput.value, 8);
    activeSuggestion = -1;
    cityList.innerHTML = suggestions.length
      ? suggestions.map((item, i) => `<li role="option" id="city-option-${i}" data-guide="${item.id}" aria-selected="false">
          <span class="sg-main"><span class="sg-name">${item.highlight ? `<mark>${escapeHtml(item.name.slice(0, item.highlight))}</mark>` : ""}${escapeHtml(item.name.slice(item.highlight))}</span>
          <span class="sg-country">${escapeHtml(item.country)}</span></span>${item.featured ? `<span class="sg-tag">Curated</span>` : ""}</li>`).join("")
      : `<li role="option" aria-disabled="true">No city found. Try another spelling.</li>`;
    cityList.hidden = false;
    cityInput.setAttribute("aria-expanded", "true");
    cityInput.removeAttribute("aria-activedescendant");
    $("announce").textContent = suggestions.length ? `${suggestions.length} suggestions` : "No city found";
  }
  function chooseSuggestion(index) {
    const item = suggestions[index];
    if (!item) return;
    closeSuggestions();
    showCity(Guides.guideById(item.id));
  }
  cityInput.addEventListener("input", showSuggestions);
  cityInput.addEventListener("focus", () => { cityInput.select(); showSuggestions(); });
  cityInput.addEventListener("click", () => { if (cityList.hidden) showSuggestions(); });
  cityInput.addEventListener("keydown", event => {
    const open = !cityList.hidden;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) return showSuggestions();
      setActiveSuggestion(suggestions.length ? (activeSuggestion + 1) % suggestions.length : -1);
    } else if (event.key === "ArrowUp" && open) {
      event.preventDefault();
      setActiveSuggestion(suggestions.length ? (activeSuggestion - 1 + suggestions.length) % suggestions.length : -1);
    } else if (event.key === "Enter" && open && activeSuggestion >= 0) {
      event.preventDefault();
      chooseSuggestion(activeSuggestion);
    } else if (event.key === "Escape" && open) {
      event.preventDefault();
      closeSuggestions();
    } else if (event.key === "Tab") closeSuggestions();
  });
  cityList.addEventListener("mousedown", event => event.preventDefault());
  cityList.addEventListener("click", event => {
    const option = event.target.closest('[role="option"]');
    if (option && !option.hasAttribute("aria-disabled")) chooseSuggestion([...cityList.children].indexOf(option));
  });
  $("city-form").addEventListener("focusout", event => {
    if (!$("city-form").contains(event.relatedTarget)) closeSuggestions();
  });
  $("city-form").addEventListener("submit", event => {
    event.preventDefault();
    closeSuggestions();
    showCity(Guides.lookupCity(cityInput.value));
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
  $("leave-select").addEventListener("change", event => {
    if (event.target.value === "custom") {
      leaveMode = "custom";
      render();
      $("leave-time").focus();
    } else setLeave(event.target.value);
  });
  $("more-filters-toggle").addEventListener("click", () => {
    moreOpen = !moreOpen;
    render();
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
  $("nav-saved").addEventListener("click", openShortlist);
  $("toast-undo").addEventListener("click", undoRemove);
  $("open-compare").addEventListener("click", openComparison);
  $("dismiss").addEventListener("click", () => modal.close());
  modal.addEventListener("close", () => { returnTo = null; modal.dataset.view = ""; placeToast(); });
  modal.addEventListener("cancel", event => {
    if (returnTo === "compare" || returnTo === "saved") {
      event.preventDefault();
      if (returnTo === "compare") openComparison(); else openShortlist();
    }
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    const {detail, toggle, action, remove, choose, save, unsave: unsaveId, clear} = button.dataset;
    if (clear) clearFilter(clear);
    if (detail) openDetail(detail, ["compare", "saved"].includes(modal.dataset.view) ? modal.dataset.view : null);
    if (save) toggleSave(save);
    if (unsaveId) unsave(unsaveId);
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
    if (action === "saved") openShortlist();
    if (action === "compare-saved") {
      selected.clear();
      savedList().slice(0, 3).forEach(id => selected.add(id));
      updateSelection();
      openComparison();
    }
    if (action === "close") modal.close();
    if (action === "widen") {
      setRadius(widerRadiusKm);
      focusIfShown($("radius"));
    }
    if (action === "drop-price") {
      maxPrice = null;
      render();
      focusIfShown($("price-presets").querySelector('[data-price="any"]'));
    }
    if (action === "show-closed") {
      openOnly = false;
      render();
      focusIfShown($("open-only"));
    }
    if (action === "drop-time") {
      setBudget(0);
      $("time-presets").querySelector('[data-min="0"]').focus();
    }
    if (action === "reset") { resetFilters(); $("reset").focus(); }
    if (button.dataset.city) {
      showCity(Guides.guideById(button.dataset.city));
      $("city").focus();
    }
  });
  showCity(cities[0]);
  return {showCity};
}

window.TripRadarExplore = initTripRadar();
