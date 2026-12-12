/*
 * The interface of the social layer: login, reels, friends, trips with the group podium, and the profile.
 * The rules live in social.js. This file only draws them and connects the controls.
 */
(() => {
  "use strict";
  const S = TripRadarSocial;
  const Places = TripRadar;
  const $ = id => document.getElementById(id);
  const KEY_STATE = "tripradar.social.v1";
  const KEY_SESSION = "tripradar.session.v1";
  const root = document.documentElement;

  /* ---------- storage ---------- */
  const read = key => { try { return window.localStorage.getItem(key); } catch (error) { return null; } };
  const write = (key, value) => { try { window.localStorage.setItem(key, value); } catch (error) { /* the page still works without storage */ } };
  const remove = key => { try { window.localStorage.removeItem(key); } catch (error) { /* ignore */ } };
  let state = S.parseState(read(KEY_STATE));
  const save = () => write(KEY_STATE, JSON.stringify(state));
  let me = null;
  const user = () => S.userData(state, me);

  /* ---------- small helpers ---------- */
  const esc = text => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  const person = id => S.personById(state, id);
  const avatar = (id, size = "") => {
    const entry = person(id);
    return entry ? `<span class="avatar ${size}" style="--h:${entry.hue}" title="${esc(entry.name)}">${esc(S.initials(entry.name))}</span>` : "";
  };
  const firstName = id => (person(id) ? person(id).name.split(" ")[0] : "Someone");
  const stars = count => `<span class="stars" aria-label="${count} of 5 stars">${"★".repeat(count)}<span>${"★".repeat(5 - count)}</span></span>`;
  const cityName = id => (Places.cities.find(city => city.id === id) || {name: id}).name;
  let toastTimer;
  function toast(text) {
    const box = $("shell-toast");
    box.textContent = text;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, 3800);
  }
  const announce = text => { $("announce").textContent = text; };

  /* ---------- sign in and sign up ---------- */
  let authMode = "login";
  function setAuthMode(mode) {
    authMode = mode;
    const register = mode === "register";
    $("auth-title").textContent = register ? "Create your account" : "Welcome back";
    $("auth-sub").textContent = register ? "Start swiping and plan trips with friends." : "Log in to see your reels, friends and trips.";
    $("auth-name-row").hidden = !register;
    $("auth-submit").textContent = register ? "Create account" : "Log in";
    $("auth-switch-text").textContent = register ? "Already have an account?" : "New to TripRadar?";
    $("auth-switch").textContent = register ? "Log in" : "Create an account";
    $("auth-password").autocomplete = register ? "new-password" : "current-password";
    $("auth-email").value = register ? "" : "tom@tripradar.app";
    $("auth-error").hidden = true;
  }
  $("auth-switch").addEventListener("click", () => setAuthMode(authMode === "login" ? "register" : "login"));
  $("auth-form").addEventListener("submit", event => {
    event.preventDefault();
    const data = {name: $("auth-name").value, email: $("auth-email").value, password: $("auth-password").value};
    let result;
    if (authMode === "register") {
      result = S.registerAccount(state, data);
      if (result.ok) save();
    } else {
      result = S.loginAccount(state, data.email, data.password);
    }
    if (!result.ok) {
      $("auth-error").textContent = result.error;
      $("auth-error").hidden = false;
      return;
    }
    $("auth-password").value = "";
    signIn(result.userId);
  });
  function signIn(id) {
    me = id;
    S.setCurrent(id);
    write(KEY_SESSION, id);
    root.dataset.auth = "in";
    const entry = person(id);
    const button = $("account-btn");
    button.textContent = S.initials(entry.name);
    button.style.setProperty("--h", entry.hue);
    button.setAttribute("aria-label", `Account menu for ${entry.name}`);
    reelConfig = null;
    tripView = null;
    showView("explore");
    refreshBadges();
  }
  function signOut() {
    remove(KEY_SESSION);
    delete root.dataset.auth;
    me = null;
    closeAccountMenu();
    $("auth-email").focus();
  }

  /* ---------- account menu ---------- */
  function closeAccountMenu() {
    $("account-menu").hidden = true;
    $("account-btn").setAttribute("aria-expanded", "false");
  }
  $("account-btn").addEventListener("click", () => {
    const open = $("account-menu").hidden;
    $("account-menu").hidden = !open;
    $("account-btn").setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", event => { if (!event.target.closest(".account")) closeAccountMenu(); });
  $("logout").addEventListener("click", signOut);

  /* ---------- views ---------- */
  const VIEWS = ["explore", "reels", "trips", "friends", "profile"];
  let currentView = "explore";
  function showView(name) {
    currentView = name;
    closeAccountMenu();
    pauseAll();
    for (const view of VIEWS) $(`view-${view}`).hidden = view !== name;
    document.body.dataset.view = name;
    for (const tab of document.querySelectorAll(".nav-tab")) {
      const active = tab.dataset.view === name;
      tab.classList.toggle("current", active);
      if (active) tab.setAttribute("aria-current", "page"); else tab.removeAttribute("aria-current");
    }
    const titles = {explore: "Explore", reels: "Reels", trips: "Trips", friends: "Friends", profile: "Profile"};
    if (name !== "explore") document.title = `TripRadar | ${titles[name]}`;
    if (name === "reels") renderReels();
    if (name === "trips") renderTrips();
    if (name === "friends") renderFriends();
    if (name === "profile") renderProfile();
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", event => {
    const target = event.target.closest("button[data-view]");
    if (!target || !VIEWS.includes(target.dataset.view)) return;
    if (target.dataset.view === "trips" && target.closest("#main-nav")) tripView = null;
    showView(target.dataset.view);
  });
  function refreshBadges() {
    const pending = Object.keys(user().requests).length;
    $("nav-requests").textContent = pending;
    $("nav-requests").hidden = pending === 0;
  }

  /* ---------- segmented choices share one builder ---------- */
  function segmented(name, options, selected) {
    return `<div class="segmented" role="radiogroup">${options.map(([value, label]) =>
      `<label><input type="radio" name="${name}" value="${esc(value)}" ${String(value) === String(selected) ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div>`;
  }
  const RANGES = [["5", "5 km"], ["10", "10 km"], ["20", "20 km"], ["none", "No limit"]];
  const rangeValue = km => (km === null || km === undefined ? "none" : String(km));
  const rangeFrom = value => (value === "none" ? null : Number(value));
  const rangeLabel = km => (km === null ? "No limit" : `${km} km`);

  /* ============================== REELS ============================== */
  let reelConfig = null;
  let activeKey = null;
  let commentsOpen = false;
  let observer = null;

  function renderReels() {
    pauseAll();
    if (observer) { observer.disconnect(); observer = null; }
    if (reelConfig) renderStage(); else renderSetup();
  }

  function renderSetup() {
    const settings = user().settings;
    const cities = S.reelCities();
    const chosen = settings.cityId && cities.some(city => city.id === settings.cityId) ? settings.cityId : null;
    $("view-reels").innerHTML = `
      <section class="setup" aria-labelledby="setup-title">
        <h1 id="setup-title">Reels</h1>
        <p class="lead">Choose where you want to look. Every reel is a short video of a place, and your likes count for every trip with that city.</p>
        <form id="setup-form" class="setup-card glass">
          <fieldset><legend>City</legend>
            <div class="city-tiles" role="radiogroup" aria-label="City">${cities.map(city => `
              <label class="tile" style="--img:${city.hero ? `url('assets/${city.hero}.jpg')` : "linear-gradient(135deg,#184d43,#5f8f7a)"}">
                <input type="radio" name="reel-city" value="${city.id}" ${city.id === chosen ? "checked" : ""}>
                <span class="tile-name">${esc(city.name)}</span><span class="tile-sub">${esc(city.country)} · ${S.catalog.filter(item => item.cityId === city.id).length} reels</span>
              </label>`).join("")}
            </div>
          </fieldset>
          <fieldset><legend>Range from the centre</legend>${segmented("reel-range", RANGES, rangeValue(settings.radiusKm))}</fieldset>
          <fieldset><legend>Show me</legend>${segmented("reel-category", S.CATEGORIES, settings.category)}</fieldset>
          <div class="setup-foot"><p id="setup-count" role="status"></p><button id="setup-start" class="primary" type="submit">Start watching ${icon("arrow")}</button></div>
        </form>
      </section>`;
    updateSetupCount();
  }
  function setupValues() {
    const form = $("setup-form");
    const city = form.querySelector('input[name="reel-city"]:checked');
    return {
      cityId: city ? city.value : null,
      radiusKm: rangeFrom(form.querySelector('input[name="reel-range"]:checked').value),
      category: form.querySelector('input[name="reel-category"]:checked').value
    };
  }
  function updateSetupCount() {
    const values = setupValues();
    const count = values.cityId ? S.reelFeed({cityIds: [values.cityId], radiusKm: values.radiusKm, category: values.category}).length : 0;
    $("setup-count").textContent = !values.cityId ? "Pick a city to start." : count === 0 ? "No reels match. Try a larger range." : `${count} ${count === 1 ? "reel matches" : "reels match"}`;
    $("setup-start").disabled = count === 0;
    return count;
  }
  document.addEventListener("change", event => {
    if (event.target.closest("#setup-form")) updateSetupCount();
  });
  document.addEventListener("submit", event => {
    if (event.target.id !== "setup-form") return;
    event.preventDefault();
    const values = setupValues();
    if (!values.cityId || !updateSetupCount()) return;
    Object.assign(user().settings, values);
    save();
    reelConfig = {cityIds: [values.cityId], radiusKm: values.radiusKm, category: values.category, tripId: null, focusKey: null};
    renderReels();
  });

  function openReels(config) {
    reelConfig = Object.assign({cityIds: [], radiusKm: null, category: "all", tripId: null, focusKey: null}, config);
    showView("reels");
  }

  function reelLabel() {
    const cities = reelConfig.cityIds.map(cityName).join(", ");
    return `${cities} · ${reelConfig.cityIds.length === 1 ? rangeLabel(reelConfig.radiusKm) + " · " : ""}${S.categoryLabel(reelConfig.category)}`;
  }
  function reelArticle(item) {
    const {place} = item;
    const liked = S.hasLiked(state, me, item.key);
    const reviews = S.reviewsFor(state, item.key).length;
    const city = item.city;
    const mapsHref = Places.mapsUrl(Places.detectPlatform(navigator.userAgent, navigator.maxTouchPoints), Places.placePosition(city, place), place.name);
    return `
      <article class="reel" data-key="${item.key}" aria-label="${esc(place.name)}, ${esc(city.name)}">
        <div class="reel-frame">
          <video data-src="${item.video}" poster="${item.poster}" muted loop playsinline preload="none" aria-label="Video of ${esc(place.name)}"></video>
          <div class="reel-shade"></div>
          <div class="reel-top"><span class="reel-chip">${esc(city.name)} · ${esc(S.categoryLabel(place.category))}</span><span class="reel-state" aria-hidden="true">${icon("pause")}</span></div>
          <button class="reel-tap" type="button" data-act="toggle-play" aria-label="Play or pause the video of ${esc(place.name)}"></button>
          <span class="heart-burst" aria-hidden="true">${icon("heart")}</span>
          <div class="reel-info">
            <h2>${esc(place.name)}</h2>
            <p class="reel-meta">${esc(place.kind)} · ${esc(place.price)} · <b>★ ${place.rating.toFixed(1)}</b> (${place.reviews})</p>
            <p class="reel-meta">${icon("walk")} ${esc(Places.formatWalk(Places.walkingMinutes(place)))} · ${(Places.distance(place) / 1000).toFixed(1)} km from the centre</p>
            <p class="reel-desc">${esc(place.description)}</p>
          </div>
          <div class="reel-progress" aria-hidden="true"><i></i></div>
        </div>
        <div class="reel-rail">
          <button type="button" class="rail-btn like" data-act="like" data-key="${item.key}" aria-pressed="${liked}" aria-label="Like ${esc(place.name)}">${icon("heart")}</button>
          <span class="rail-count" data-like-count="${item.key}">${S.formatCount(S.likeCount(state, item.key))}</span>
          <button type="button" class="rail-btn" data-act="comments" data-key="${item.key}" aria-label="Reviews of ${esc(place.name)}">${icon("comment")}</button>
          <span class="rail-count" data-review-count="${item.key}">${reviews}</span>
          <a class="rail-btn" href="${esc(mapsHref)}" target="_blank" rel="noopener" aria-label="Open ${esc(place.name)} in maps">${icon("pin")}</a>
        </div>
      </article>`;
  }

  function renderStage() {
    const config = reelConfig;
    let feed = S.reelFeed({cityIds: config.cityIds, radiusKm: config.radiusKm, category: config.category, viewer: me});
    if (config.focusKey) {
      const index = feed.findIndex(item => item.key === config.focusKey);
      if (index > 0) feed = [feed[index], ...feed.slice(0, index), ...feed.slice(index + 1)];
    }
    const trip = config.tripId ? S.tripById(state, config.tripId) : null;
    $("view-reels").innerHTML = `
      <section class="stage" aria-label="Reels"><h1 class="sr">Reels: ${esc(reelLabel())}</h1>
        <div class="stage-bar">
          <div class="pills"><span class="pill">${icon("pin")} ${esc(reelLabel())}</span>${trip ? `<span class="pill accent">${icon("suitcase")} ${esc(trip.name)}</span>` : ""}</div>
          <div class="stage-actions">
            ${trip ? `<button type="button" class="secondary" data-act="back-to-trip" data-trip="${trip.id}">Back to the trip</button>` : ""}
            <button type="button" class="secondary" data-act="change-reels">Change filters</button>
          </div>
        </div>
        ${feed.length ? `
        <div class="stage-body">
          <div class="reel-col">
            <div id="reel-feed" class="reel-feed" tabindex="0" aria-label="Reel feed. Scroll or use the arrow keys.">${feed.map(reelArticle).join("")}</div>
            <div class="reel-arrows"><button type="button" class="round" data-act="prev" aria-label="Previous reel">${icon("up")}</button><button type="button" class="round" data-act="next" aria-label="Next reel"><svg class="icon down" aria-hidden="true"><use href="#i-up"></use></svg></button></div>
          </div>
          <section id="comments" class="comments glass" aria-label="Reviews" hidden></section>
        </div>
        <p class="stage-hint">Scroll, use ↑ ↓, double-click to like · L like · C reviews</p>` : `
        <div class="empty glass"><h2>No reels match</h2><p>There is no video for this combination yet.</p><button class="primary" type="button" data-act="change-reels">Change filters</button></div>`}
      </section>`;
    commentsOpen = false;
    activeKey = null;
    if (feed.length) setupObserver();
  }

  function setupObserver() {
    const feed = $("reel-feed");
    const load = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target.querySelector("video");
        if (entry.isIntersecting && !video.src) video.src = video.dataset.src;
      }
    }, {root: feed, rootMargin: "100% 0px"});
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target.querySelector("video");
        if (entry.isIntersecting) {
          if (!video.src) video.src = video.dataset.src;
          activate(entry.target);
        } else {
          video.pause();
        }
      }
    }, {root: feed, threshold: 0.65});
    const origDisconnect = observer.disconnect.bind(observer);
    observer.disconnect = () => { origDisconnect(); load.disconnect(); };
    for (const reel of feed.querySelectorAll(".reel")) { load.observe(reel); observer.observe(reel); }
    for (const video of feed.querySelectorAll("video")) {
      video.addEventListener("timeupdate", () => {
        const bar = video.closest(".reel-frame").querySelector(".reel-progress i");
        if (video.duration) bar.style.width = `${(video.currentTime / video.duration) * 100}%`;
      });
    }
  }
  function setPaused(reel, paused) {
    reel.classList.toggle("paused", paused);
    reel.querySelector(".reel-state use").setAttribute("href", paused ? "#i-play" : "#i-pause");
  }
  function activate(reel) {
    activeKey = reel.dataset.key;
    const video = reel.querySelector("video");
    setPaused(reel, false);
    const attempt = video.play();
    if (attempt && attempt.catch) attempt.catch(() => setPaused(reel, true));
    if (commentsOpen) renderComments(activeKey);
  }
  function pauseAll() {
    for (const video of document.querySelectorAll(".reel video")) video.pause();
  }
  const currentReel = () => (activeKey ? document.querySelector(`.reel[data-key="${activeKey}"]`) : null);

  function scrollReel(direction) {
    const feed = $("reel-feed");
    if (feed) feed.scrollBy({top: direction * feed.clientHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
  }
  function togglePlay(reel) {
    const video = reel.querySelector("video");
    if (video.paused) { video.play().catch(() => {}); setPaused(reel, false); } else { video.pause(); setPaused(reel, true); }
  }
  function refreshLike(key) {
    const liked = S.hasLiked(state, me, key);
    for (const button of document.querySelectorAll(`.like[data-key="${key}"]`)) button.setAttribute("aria-pressed", String(liked));
    for (const count of document.querySelectorAll(`[data-like-count="${key}"]`)) count.textContent = S.formatCount(S.likeCount(state, key));
  }
  function like(key, forceOn = false) {
    if (forceOn && S.hasLiked(state, me, key)) return;
    const on = S.toggleLike(state, me, key);
    save();
    refreshLike(key);
    const item = S.itemFor(key);
    announce(on ? `Liked ${item.place.name}` : `Removed like from ${item.place.name}`);
  }
  function burst(reel) {
    const heart = reel.querySelector(".heart-burst");
    heart.classList.remove("go");
    void heart.offsetWidth;
    heart.classList.add("go");
  }
  document.addEventListener("dblclick", event => {
    const tap = event.target.closest(".reel-tap");
    if (!tap) return;
    const reel = tap.closest(".reel");
    like(reel.dataset.key, true);
    burst(reel);
  });

  /* ---- reviews panel ---- */
  function renderComments(key) {
    const panel = $("comments");
    if (!panel) return;
    const item = S.itemFor(key);
    const reviews = S.reviewsFor(state, key);
    const average = reviews.length ? reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length : 0;
    panel.hidden = false;
    panel.innerHTML = `
      <header class="comments-head"><div><h2>Reviews</h2><p>${esc(item.place.name)} · <b>★ ${average.toFixed(1)}</b> (${reviews.length})</p></div>
        <button type="button" class="round" data-act="close-comments" aria-label="Close reviews">${icon("close")}</button></header>
      <ul class="review-list" tabindex="0" aria-label="Reviews of ${esc(item.place.name)}">${reviews.map(review => {
        const author = person(review.userId);
        return `<li class="review">${avatar(review.userId)}<div><p class="review-head"><b>${esc(author ? author.name : "Traveller")}</b> ${stars(review.stars)}
          ${review.verified ? `<span class="verified" title="Visit verified">${icon("verified")} Verified visit</span>` : ""}</p>
          <p>${esc(review.text)}</p><p class="review-time">${esc(S.timeAgo(review))}</p></div></li>`;
      }).join("")}</ul>
      <div id="composer" class="composer">${composerHtml(key)}</div>`;
    document.querySelector(`[data-review-count="${key}"]`).textContent = reviews.length;
  }
  function composerHtml(key) {
    if (S.verifiedAt(state, me, key)) {
      return `<form class="review-form" data-key="${key}">
        <p class="verified">${icon("verified")} Your visit is verified</p>
        <div class="star-input" role="radiogroup" aria-label="Your rating">${[1, 2, 3, 4, 5].map(n =>
          `<label><input type="radio" name="stars" value="${n}" ${n === 5 ? "checked" : ""}><span aria-label="${n} stars">★</span></label>`).join("")}</div>
        <label class="sr" for="review-text">Your review</label>
        <textarea id="review-text" name="text" rows="3" maxlength="280" placeholder="What was it like?"></textarea>
        <p class="form-error" role="alert" hidden></p>
        <button class="primary" type="submit">Post review</button></form>`;
    }
    return `<div class="locked">
      <p class="lock-title">${icon("lock")} Reviews are for people who were there</p>
      <p class="lock-text">Confirm your visit to write a review. Share your location while you are at the place, or upload the receipt of your visit.</p>
      <div class="lock-actions"><button type="button" class="secondary" data-act="verify" data-how="location" data-key="${key}">${icon("pin")} Confirm my location</button>
      <button type="button" class="secondary" data-act="verify" data-how="receipt" data-key="${key}">${icon("comment")} Upload a receipt</button></div></div>`;
  }
  document.addEventListener("submit", event => {
    const form = event.target.closest(".review-form");
    if (!form) return;
    event.preventDefault();
    const key = form.dataset.key;
    const result = S.addReview(state, me, key, Number(form.querySelector('input[name="stars"]:checked').value), form.elements.text.value);
    if (!result.ok) {
      const message = form.querySelector(".form-error");
      message.textContent = result.error;
      message.hidden = false;
      return;
    }
    save();
    renderComments(key);
    toast("Review posted");
  });

  /* ---- clicks inside the reels ---- */
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const act = button.dataset.act;
    if (act === "toggle-play") togglePlay(button.closest(".reel"));
    if (act === "like") { like(button.dataset.key); if (S.hasLiked(state, me, button.dataset.key)) burst(button.closest(".reel")); }
    if (act === "comments") { commentsOpen = true; renderComments(button.dataset.key); }
    if (act === "close-comments") { commentsOpen = false; $("comments").hidden = true; const key = activeKey; const opener = document.querySelector(`[data-act="comments"][data-key="${key}"]`); if (opener) opener.focus(); }
    if (act === "prev") scrollReel(-1);
    if (act === "next") scrollReel(1);
    if (act === "change-reels") { reelConfig = null; renderReels(); }
    if (act === "back-to-trip") { tripView = button.dataset.trip; showView("trips"); }
    if (act === "verify") {
      const key = button.dataset.key;
      const row = button.closest(".lock-actions");
      for (const each of row.querySelectorAll("button")) each.disabled = true;
      button.textContent = button.dataset.how === "location" ? "Checking your location…" : "Checking the receipt…";
      setTimeout(() => {
        S.markVerified(state, me, key);
        save();
        if (commentsOpen && activeKey === key) renderComments(key);
        toast("Visit verified");
      }, 1600);
    }
  });
  document.addEventListener("keydown", event => {
    if (currentView !== "reels" || !$("reel-feed") || event.target.closest("input, textarea, select, dialog")) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const reel = currentReel();
    if (event.key === "ArrowDown" || event.key === "j") { event.preventDefault(); scrollReel(1); }
    else if (event.key === "ArrowUp" || event.key === "k") { event.preventDefault(); scrollReel(-1); }
    else if ((event.key === "l" || event.key === "L") && reel) { like(reel.dataset.key); if (S.hasLiked(state, me, reel.dataset.key)) burst(reel); }
    else if ((event.key === "c" || event.key === "C") && reel) { commentsOpen = true; renderComments(reel.dataset.key); }
    else if (event.key === " " && reel && event.target.closest("#reel-feed, body")) { event.preventDefault(); togglePlay(reel); }
  });

  /* ============================== FRIENDS ============================== */
  let friendQuery = "";
  function personRow(id, action) {
    const entry = person(id);
    const likes = S.likesOf(state, id).length;
    return `<li class="person">${avatar(id, "md")}<div class="person-text"><b>${esc(entry.name)}</b><span>@${esc(entry.handle)} · ${likes} likes</span></div>${action}</li>`;
  }
  function friendAction(id) {
    if (S.isFriend(state, id)) return `<span class="status ok">${icon("check")} Friends</span>`;
    if (user().requests[id]) return `<span class="status wait">Requested</span>`;
    return `<button type="button" class="secondary" data-act="add-friend" data-id="${id}" aria-label="Add ${esc(person(id).name)} as a friend">${icon("plus")} Add friend</button>`;
  }
  function renderFriends() {
    const results = friendQuery.trim()
      ? S.findPeople(state, friendQuery)
      : S.directory.filter(entry => entry.id !== me && !S.isFriend(state, entry.id)).slice(0, 4);
    const pending = Object.keys(user().requests);
    $("view-friends").innerHTML = `
      <section class="two-col" aria-labelledby="friends-title">
        <div>
          <h1 id="friends-title">Friends</h1>
          <p class="lead">Friendships go both ways: the other person has to accept your request.</p>
          ${pending.length ? `<h2 class="sub">Requests you sent</h2><ul class="people glass">${pending.map(id => personRow(id, friendAction(id))).join("")}</ul>` : ""}
          <h2 class="sub">Your friends <span class="muted">${user().friends.length}</span></h2>
          ${user().friends.length ? `<ul class="people glass">${user().friends.map(id => personRow(id, `<span class="status ok">${icon("check")} Friends</span>`)).join("")}</ul>`
            : `<div class="empty glass"><p>No friends yet. Search for people and send a request.</p></div>`}
        </div>
        <div>
          <h2 class="sub first">Find people</h2>
          <form id="friend-search-form" class="search-field glass" role="search">${icon("search")}<label class="sr" for="friend-search">Search people by name or username</label>
            <input id="friend-search" type="search" value="${esc(friendQuery)}" placeholder="Search by name or @username" autocomplete="off" maxlength="40"></form>
          <p class="muted small" id="friend-hint" role="status">${friendQuery.trim() ? `${results.length} ${results.length === 1 ? "person" : "people"} found` : "People you may know"}</p>
          <ul class="people glass" id="friend-results">${results.length ? results.map(entry => personRow(entry.id, friendAction(entry.id))).join("") : `<li class="person empty-row">Nobody found. Try another name.</li>`}</ul>
        </div>
      </section>`;
    const input = $("friend-search");
    if (friendQuery) { input.focus(); input.setSelectionRange(friendQuery.length, friendQuery.length); }
  }
  document.addEventListener("input", event => {
    if (event.target.id !== "friend-search") return;
    friendQuery = event.target.value;
    renderFriends();
  });
  document.addEventListener("submit", event => { if (event.target.id === "friend-search-form") event.preventDefault(); });
  document.addEventListener("click", event => {
    const button = event.target.closest('[data-act="add-friend"]');
    if (!button) return;
    const result = S.requestFriend(state, button.dataset.id);
    if (result.ok) {
      save();
      toast(`Request sent to ${firstName(button.dataset.id)}`);
      refreshBadges();
      renderFriends();
      const next = document.querySelector("#friend-search");
      if (next) next.focus();
    }
  });
  /* Everyone accepts after ten seconds. */
  setInterval(() => {
    if (!me) return;
    const accepted = S.resolveRequests(state);
    if (!accepted.length) return;
    save();
    refreshBadges();
    toast(accepted.length === 1 ? `${firstName(accepted[0])} accepted your request` : `${accepted.length} people accepted your request`);
    if (currentView === "friends") renderFriends();
    if (currentView === "profile") renderProfile();
  }, 1000);

  /* ============================== TRIPS ============================== */
  let tripView = null;
  let tripCategory = "all";
  function renderTrips() {
    if (tripView && !S.tripById(state, tripView)) tripView = null;
    if (tripView) renderTripDetail(S.tripById(state, tripView)); else renderTripList();
  }
  function renderTripList() {
    const trips = user().trips;
    $("view-trips").innerHTML = `
      <section aria-labelledby="trips-title">
        <div class="page-head"><div><h1 id="trips-title">Trips</h1><p class="lead">Plan with friends. Every like in a trip's cities counts, so the best match rises by itself.</p></div>
          <button type="button" class="primary" data-act="new-trip">${icon("plus")} New trip</button></div>
        ${trips.length ? `<div class="trip-grid">${trips.map(trip => {
          const top = S.tripRanking(state, trip, "all").podium[0];
          return `<button type="button" class="trip-card glass" data-act="open-trip" data-trip="${trip.id}">
            <span class="trip-cities">${trip.cityIds.map(cityName).map(esc).join(" · ")}</span><span class="trip-name">${esc(trip.name)}</span>
            <span class="avatar-stack">${trip.memberIds.slice(0, 5).map(id => avatar(id, "sm")).join("")}</span>
            <span class="trip-top">${top ? `Top pick: <b>${esc(top.item.place.name)}</b> · ${top.count} of ${top.total}` : "No match yet"}</span></button>`;
        }).join("")}</div>` : `<div class="empty glass"><h2>No trips yet</h2><p>Create a trip with friends and choose the cities you are thinking of.</p><button type="button" class="primary" data-act="new-trip">${icon("plus")} New trip</button></div>`}
      </section>`;
  }

  function podiumHtml(rows, title, tripId) {
    const places = {1: rows[0], 2: rows[1], 3: rows[2]};
    const slot = rank => {
      const row = places[rank];
      if (!row) return `<div class="step step-${rank} empty-step" aria-hidden="true"><div class="step-block"><span>${rank}</span></div></div>`;
      const {place} = row.item;
      return `<div class="step step-${rank}">
        <article class="step-card" aria-label="Rank ${rank}: ${esc(place.name)}">
          <img src="${row.item.poster}" alt="" loading="lazy"><div class="step-text"><b>${esc(place.name)}</b><span>${esc(cityName(row.item.cityId))} · ★ ${place.rating.toFixed(1)} · ${esc(place.price)}</span>
          <span class="agree">${row.count === row.total ? `Everyone likes this` : `${row.count} of ${row.total} like this`}</span>
          <span class="avatar-stack">${row.likedBy.map(id => avatar(id, "xs")).join("")}</span></div>
          <button type="button" class="veto" data-act="veto" data-trip="${tripId}" data-key="${row.item.key}" aria-label="Veto ${esc(place.name)}">${icon("veto")} Veto</button>
        </article>
        <div class="step-block"><span>${rank}</span></div></div>`;
    };
    return `<section class="podium-section" aria-label="${esc(title)} podium"><h2>${esc(title)}</h2>
      ${rows.length ? `<div class="podium">${slot(2)}${slot(1)}${slot(3)}</div>` : `<p class="muted">No match yet. Like places in these cities to fill the podium.</p>`}</section>`;
  }
  function renderTripDetail(trip) {
    const categories = tripCategory === "all" ? ["Restaurants", "Attractions", "Stays"] : [tripCategory];
    const sections = categories.map(category => {
      const ranking = S.tripRanking(state, trip, category);
      const more = ranking.more.length ? `<ul class="more-list">${ranking.more.map(row => `<li>${avatar(row.likedBy[0], "xs")}<span><b>${esc(row.item.place.name)}</b> · ${esc(cityName(row.item.cityId))}</span><span class="muted">${row.count} of ${row.total}</span>
        <button type="button" class="text-btn" data-act="veto" data-trip="${trip.id}" data-key="${row.item.key}" aria-label="Veto ${esc(row.item.place.name)}">Veto</button></li>`).join("")}</ul>` : "";
      const vetoed = ranking.vetoed.length ? `<div class="vetoed"><h3>Vetoed</h3><ul class="more-list">${ranking.vetoed.map(row => `<li><span>${icon("veto")}</span><span><b>${esc(row.item.place.name)}</b> · vetoed by ${row.vetoedBy === me ? "you" : esc(firstName(row.vetoedBy))}</span>
        <button type="button" class="text-btn" data-act="veto" data-trip="${trip.id}" data-key="${row.item.key}" aria-label="Undo veto of ${esc(row.item.place.name)}">Undo</button></li>`).join("")}</ul></div>` : "";
      return podiumHtml(ranking.podium, S.categoryLabel(category), trip.id) + more + vetoed;
    }).join("");
    $("view-trips").innerHTML = `
      <section aria-labelledby="trip-title">
        <button type="button" class="text-btn back" data-act="trips-back">← All trips</button>
        <div class="page-head"><div><p class="eyebrow">${trip.cityIds.map(cityName).map(esc).join(" · ")}</p><h1 id="trip-title">${esc(trip.name)}</h1></div>
          <button type="button" class="primary" data-act="swipe-trip" data-trip="${trip.id}">${icon("reel")} Swipe for this trip</button></div>
        <ul class="members glass" aria-label="People on this trip">${trip.memberIds.map(id => {
          const progress = S.tripProgress(state, trip, id);
          return `<li>${avatar(id, "md")}<div><b>${esc(id === me ? "You" : firstName(id))}</b><span class="muted small">${progress.liked} of ${progress.total} liked</span>
            <span class="bar" aria-hidden="true"><i style="width:${progress.total ? Math.round(progress.liked / progress.total * 100) : 0}%"></i></span></div></li>`;
        }).join("")}</ul>
        <div class="trip-tools">${segmented("trip-category", S.CATEGORIES, tripCategory)}</div>
        <div id="podiums">${sections}</div>
      </section>`;
  }
  document.addEventListener("change", event => {
    if (event.target.name === "trip-category") {
      tripCategory = event.target.value;
      renderTripDetail(S.tripById(state, tripView));
      const radio = document.querySelector(`input[name="trip-category"][value="${tripCategory}"]`);
      if (radio) radio.focus();
    }
  });
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const act = button.dataset.act;
    if (act === "open-trip") { tripView = button.dataset.trip; tripCategory = "all"; renderTrips(); window.scrollTo(0, 0); }
    if (act === "trips-back") { tripView = null; renderTrips(); }
    if (act === "swipe-trip") {
      const trip = S.tripById(state, button.dataset.trip);
      openReels({cityIds: trip.cityIds, radiusKm: null, category: tripCategory, tripId: trip.id});
    }
    if (act === "veto") {
      const key = button.dataset.key;
      const on = S.toggleVeto(state, button.dataset.trip, key);
      save();
      renderTripDetail(S.tripById(state, button.dataset.trip));
      toast(on ? `Vetoed ${S.itemFor(key).place.name}` : `Veto removed for ${S.itemFor(key).place.name}`);
    }
    if (act === "new-trip") openTripSheet();
  });

  function openTripSheet() {
    const friends = user().friends;
    const cities = S.reelCities();
    $("sheet-body").innerHTML = `
      <h2 id="sheet-title" class="sheet-title">New trip</h2>
      <form id="trip-form" class="trip-form" novalidate>
        <label class="field"><span>Trip name</span><input id="trip-name" name="name" type="text" maxlength="${S.TRIP_NAME_MAX}" placeholder="Weekend in Barcelona" autocomplete="off"></label>
        <fieldset><legend>Cities</legend><div class="check-grid">${cities.map(city => `<label class="check-chip"><input type="checkbox" name="city" value="${city.id}"><span>${esc(city.name)}</span></label>`).join("")}</div></fieldset>
        <fieldset><legend>Friends</legend>${friends.length ? `<div class="check-grid">${friends.map(id => `<label class="check-chip person-chip"><input type="checkbox" name="member" value="${id}">${avatar(id, "xs")}<span>${esc(person(id).name)}</span></label>`).join("")}</div>`
          : `<p class="muted">You need at least one friend. Add friends first.</p>`}</fieldset>
        <p id="trip-error" class="form-error" role="alert" hidden></p>
        <div class="sheet-actions"><button type="button" class="secondary" data-act="sheet-cancel">Cancel</button><button type="submit" class="primary">Create trip</button></div>
      </form>`;
    $("sheet").showModal();
    $("trip-name").focus();
  }
  $("sheet-close").addEventListener("click", () => $("sheet").close());
  document.addEventListener("click", event => { if (event.target.closest('[data-act="sheet-cancel"]')) $("sheet").close(); });
  document.addEventListener("submit", event => {
    if (event.target.id !== "trip-form") return;
    event.preventDefault();
    const form = event.target;
    const result = S.createTrip(state, {
      name: form.elements.name.value,
      cityIds: [...form.querySelectorAll('input[name="city"]:checked')].map(input => input.value),
      memberIds: [...form.querySelectorAll('input[name="member"]:checked')].map(input => input.value)
    });
    if (!result.ok) {
      $("trip-error").textContent = result.error;
      $("trip-error").hidden = false;
      return;
    }
    save();
    $("sheet").close();
    tripView = result.trip.id;
    tripCategory = "all";
    renderTrips();
    toast(`Trip "${result.trip.name}" created`);
  });

  /* ============================== PROFILE ============================== */
  function renderProfile() {
    const entry = person(me);
    const likes = S.likesOf(state, me).map(S.itemFor).filter(Boolean);
    $("view-profile").innerHTML = `
      <section aria-labelledby="profile-title">
        <div class="profile-head glass">${avatar(me, "xl")}
          <div><h1 id="profile-title">${esc(entry.name)}</h1><p class="muted">@${esc(entry.handle)}${entry.bio ? ` · ${esc(entry.bio)}` : ""}</p></div>
          <dl class="stats"><div><dt>Likes</dt><dd>${likes.length}</dd></div><div><dt>Friends</dt><dd>${user().friends.length}</dd></div><div><dt>Trips</dt><dd>${user().trips.length}</dd></div></dl>
        </div>
        <form class="pref glass" id="pref-form"><div><h2 class="sub first">Reels show</h2><p class="muted small">The category you see first when you start swiping.</p></div>${segmented("pref-category", S.CATEGORIES, user().settings.category)}</form>
        <h2 class="sub">Your likes</h2>
        ${likes.length ? `<ul class="like-grid">${likes.map(item => `<li><button type="button" data-act="open-like" data-key="${item.key}" aria-label="Watch ${esc(item.place.name)} in ${esc(item.city.name)}">
          <img src="${item.poster}" alt="" loading="lazy"><span><b>${esc(item.place.name)}</b>${esc(item.city.name)}</span></button></li>`).join("")}</ul>`
          : `<div class="empty glass"><p>Nothing liked yet. Open Reels and tap the heart.</p></div>`}
      </section>`;
  }
  document.addEventListener("change", event => {
    if (event.target.name === "pref-category") {
      user().settings.category = event.target.value;
      save();
      toast(`Reels now start with ${S.categoryLabel(event.target.value)}`);
    }
  });
  document.addEventListener("click", event => {
    const button = event.target.closest('[data-act="open-like"]');
    if (!button) return;
    const item = S.itemFor(button.dataset.key);
    openReels({cityIds: [item.cityId], radiusKm: null, category: "all", focusKey: item.key});
  });

  /* ---------- the sheet is a dialog: close it with a click on the backdrop ---------- */
  $("sheet").addEventListener("click", event => { if (event.target === $("sheet")) $("sheet").close(); });

  /* ---------- start ---------- */
  setAuthMode("login");
  const stored = read(KEY_SESSION);
  if (stored && (S.directory.some(entry => entry.id === stored) || state.accounts[stored])) signIn(stored);
  else { remove(KEY_SESSION); delete root.dataset.auth; }
})();
