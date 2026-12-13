/*
 * The interface of the social layer: guest and login, reels, friends, trips with the group podium, and the profile.
 * The rules live in social.js. This file only draws them and connects the controls.
 *
 * Guests can use Explore and watch Reels. Everything that needs a person (likes, reviews, friends, trips, the
 * profile) opens the login first and then carries on with what the guest wanted to do.
 */
(() => {
  "use strict";
  const S = TripRadarSocial;
  const Places = TripRadar;
  const Guides = TripRadarGuides;
  const Explore = window.TripRadarExplore;
  const $ = id => document.getElementById(id);
  const KEY_STATE = "tripradar.social.v1";
  const KEY_SESSION = "tripradar.session.v1";
  const KEY_PREFS = "tripradar.prefs.v1";
  const root = document.documentElement;

  /* ---------- storage ---------- */
  const read = key => { try { return window.localStorage.getItem(key); } catch (error) { return null; } };
  const write = (key, value) => { try { window.localStorage.setItem(key, value); } catch (error) { /* the page still works without storage */ } };
  const remove = key => { try { window.localStorage.removeItem(key); } catch (error) { /* ignore */ } };
  let state = S.parseState(read(KEY_STATE));
  const save = () => write(KEY_STATE, JSON.stringify(state));
  /* What the reels show: kept for guests and for people alike. */
  const PREF_DEFAULTS = {category: "all", cityId: null, radiusKm: null, minutes: null, openOnly: false, tastes: [], theme: "light"};
  const prefs = (() => {
    try { const data = JSON.parse(read(KEY_PREFS)); if (data && typeof data === "object") return {...PREF_DEFAULTS, ...data}; } catch (error) { /* use the defaults */ }
    return {...PREF_DEFAULTS};
  })();
  const savePrefs = () => write(KEY_PREFS, JSON.stringify(prefs));
  let me = null;
  S.setCurrent(null);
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
  const cityName = id => { const guide = Guides.guideById(id); return guide ? guide.name : id; };
  let toastTimer;
  function toast(text) {
    const box = $("shell-toast");
    box.textContent = text;
    box.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.hidden = true; }, 3800);
  }
  const announce = text => { $("announce").textContent = text; };
  const isLiked = key => Boolean(me) && S.hasLiked(state, me, key);

  /* ---------- sign in, sign up, guest ---------- */
  let authMode = "login";
  let afterLogin = null;
  function setAuthMode(mode) {
    authMode = mode;
    const register = mode === "register";
    $("auth-title").textContent = register ? "Create your account" : "Welcome back";
    $("auth-sub").textContent = register ? "Start swiping and plan trips with friends." : "Log in to like places, add friends and plan trips.";
    $("auth-name-row").hidden = !register;
    $("auth-submit").textContent = register ? "Create account" : "Log in";
    $("auth-switch-text").textContent = register ? "Already have an account?" : "New to TripRadar?";
    $("auth-switch").textContent = register ? "Log in" : "Create an account";
    $("auth-password").autocomplete = register ? "new-password" : "current-password";
    $("auth-email").value = register ? "" : "tom@tripradar.app";
    $("auth-error").hidden = true;
  }
  function openAuth(next = null) {
    afterLogin = next;
    setAuthMode("login");
    if (!$("auth").open) $("auth").showModal();
    $("auth-password").focus();
  }
  const requireLogin = action => { if (me) action(); else openAuth(action); };
  $("auth-close").addEventListener("click", () => $("auth").close());
  $("auth").addEventListener("close", () => { if (!me) afterLogin = null; });
  $("login-btn").addEventListener("click", () => openAuth(null));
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
    const next = afterLogin;
    afterLogin = null;
    $("auth").close();
    signIn(result.userId);
    if (next) next();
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
    tripView = null;
    if (Explore) Explore.refresh();
    refreshBadges();
    closeBell();
    showView(currentView);
  }
  function signOut() {
    remove(KEY_SESSION);
    delete root.dataset.auth;
    me = null;
    S.setCurrent(null);
    closeAccountMenu();
    tripView = null;
    if (Explore) Explore.refresh();
    showView(GATED.includes(currentView) ? "explore" : currentView);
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
  const VIEWS = ["explore", "reels", "trips", "friends", "profile", "business"];
  const GATED = ["trips", "friends", "profile"];
  let currentView = "explore";
  function showView(name) {
    if (GATED.includes(name) && !me) { openAuth(() => showView(name)); return; }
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
    const titles = {explore: "Explore", reels: "Reels", trips: "Trips", friends: "Friends", profile: "Profile", business: "For restaurants"};
    if (name !== "explore") document.title = `TripRadar | ${titles[name]}`;
    else if (Explore) { Explore.refresh(); const id = Explore.cityId(); if (id) document.title = `TripRadar | Explore ${cityName(id)}`; }
    if (name === "reels") renderReels();
    if (name === "trips") renderTrips();
    if (name === "friends") renderFriends();
    if (name === "profile") renderProfile();
    if (name === "business") renderBusiness();
    window.scrollTo(0, 0);
  }
  document.addEventListener("click", event => {
    const target = event.target.closest("button[data-view]");
    if (!target || !VIEWS.includes(target.dataset.view)) return;
    if (target.dataset.view === "trips" && target.closest("#main-nav")) tripView = null;
    showView(target.dataset.view);
  });
  function refreshBadges() {
    const pending = me ? Object.keys(user().requests).length : 0;
    $("nav-requests").textContent = pending;
    $("nav-requests").hidden = pending === 0;
    const unread = me ? S.unreadCount(state) : 0;
    $("bell-count").textContent = unread;
    $("bell-count").hidden = unread === 0;
    $("bell-btn").setAttribute("aria-label", unread ? `Notifications, ${unread} new` : "Notifications");
  }

  /* ---------- dark mode ---------- */
  function applyTheme() {
    const dark = prefs.theme === "dark";
    if (dark) root.dataset.theme = "dark"; else delete root.dataset.theme;
    $("theme-btn").setAttribute("aria-pressed", String(dark));
    $("theme-btn").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    $("theme-btn").innerHTML = icon(dark ? "sun" : "moon");
  }
  $("theme-btn").addEventListener("click", () => { prefs.theme = prefs.theme === "dark" ? "light" : "dark"; savePrefs(); applyTheme(); });

  /* ---------- the bell: friend requests and changes on a trip's podium ---------- */
  function renderBell() {
    const incoming = S.incomingRequests(state);
    const notes = S.notesOf(state);
    $("bell-panel").innerHTML = `
      <h2 class="bell-title">Notifications</h2>
      ${incoming.length ? `<h3 class="bell-sub">Friend requests</h3><ul class="bell-list">${incoming.map(id => `<li>${avatar(id, "sm")}<div class="bell-text"><b>${esc(person(id).name)}</b><span>wants to be your friend</span></div>
        <div class="bell-actions"><button type="button" class="primary" data-act="accept-incoming" data-id="${id}">Accept</button><button type="button" class="text-btn" data-act="decline-incoming" data-id="${id}">Decline</button></div></li>`).join("")}</ul>` : ""}
      ${notes.length ? `<h3 class="bell-sub">Updates</h3><ul class="bell-list">${notes.slice(0, 8).map(note => `<li class="${note.read ? "" : "unread"}"><span class="dot" aria-hidden="true"></span><div class="bell-text"><span>${esc(note.text)}</span><small>${esc(S.timeAgo({at: note.at}))}</small></div></li>`).join("")}</ul>` : ""}
      ${!incoming.length && !notes.length ? `<p class="muted bell-empty">Nothing new. Requests and podium changes show up here.</p>` : ""}`;
  }
  function closeBell() { $("bell-panel").hidden = true; $("bell-btn").setAttribute("aria-expanded", "false"); }
  $("bell-btn").addEventListener("click", () => {
    const open = $("bell-panel").hidden;
    if (open) { renderBell(); S.markNotesRead(state); save(); refreshBadges(); }
    $("bell-panel").hidden = !open;
    $("bell-btn").setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", event => { if (!event.target.closest(".bell-wrap")) closeBell(); });
  document.addEventListener("click", event => {
    const button = event.target.closest('[data-act="accept-incoming"], [data-act="decline-incoming"]');
    if (!button) return;
    const accept = button.dataset.act === "accept-incoming";
    const id = button.dataset.id;
    if (S.answerIncoming(state, id, accept)) {
      save();
      toast(accept ? `You and ${firstName(id)} are friends now` : "Request declined");
      renderBell();
      refreshBadges();
      if (currentView === "friends") renderFriends();
      if (currentView === "profile") renderProfile();
    }
  });
  /* A like, a veto or an added place can change a podium. The bell tells the person what moved. */
  function withPodiumWatch(change) {
    const before = S.podiumSnapshot(state);
    change();
    for (const message of S.podiumChanges(before, S.podiumSnapshot(state))) S.notify(state, message);
    refreshBadges();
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

  /* ============================== LIKES (everywhere) ============================== */
  function refreshLike(key) {
    const liked = isLiked(key);
    for (const button of document.querySelectorAll(`[data-like="${key}"]`)) button.setAttribute("aria-pressed", String(liked));
    for (const count of document.querySelectorAll(`[data-like-count="${key}"]`)) count.textContent = S.formatCount(S.likeCount(state, key));
  }
  /* A guest who taps the heart wants the like, so after the login it is set and never toggled off. */
  function like(key, forceOn = false) {
    if (!me) { openAuth(() => like(key, true)); return; }
    if (forceOn && S.hasLiked(state, me, key)) return;
    let on;
    withPodiumWatch(() => { on = S.toggleLike(state, me, key); });
    save();
    refreshLike(key);
    announce(on ? `Liked ${S.itemFor(key).place.name}` : `Removed like from ${S.itemFor(key).place.name}`);
    if (on) { const reel = document.querySelector(`.reel[data-key="${key}"]`); if (reel) burst(reel); }
  }
  /* The comparison in Explore asks how many of the person's friends like a place. */
  function friendsText(key) {
    if (!me) return "Log in to see";
    const friends = user().friends;
    if (!friends.length) return "–";
    return `${S.friendsWhoLike(state, key).length} of ${friends.length} friends`;
  }
  window.TripRadarShell = {isLiked, toast, friendsText};

  /* ============================== REELS ============================== */
  let reelConfig = null;
  let activeKey = null;
  let commentsOpen = false;
  let observer = null;

  function defaultConfig() {
    const cityId = prefs.cityId && Guides.guideById(prefs.cityId) ? prefs.cityId : "barcelona";
    return {cityIds: [cityId], radiusKm: prefs.radiusKm, category: prefs.category, minutes: prefs.minutes, openOnly: prefs.openOnly, tastes: prefs.tastes, tripId: null, focusKey: null};
  }
  function renderReels() {
    pauseAll();
    if (observer) { observer.disconnect(); observer = null; }
    if (!reelConfig) reelConfig = defaultConfig();
    renderStage();
  }
  function openReels(config) {
    reelConfig = Object.assign({cityIds: [], radiusKm: null, category: "all", minutes: null, openOnly: false, tastes: prefs.tastes, tripId: null, focusKey: null}, config);
    showView("reels");
  }
  const reelCityLabel = () => reelConfig.cityIds.map(cityName).join(", ");
  const leaveNow = () => { const now = new Date(); return now.getHours() * 60 + now.getMinutes(); };
  function reelPills() {
    return `<span class="pill">${icon("pin")} ${esc(reelCityLabel())}</span>
      ${reelConfig.cityIds.length === 1 ? `<span class="pill">${esc(rangeLabel(reelConfig.radiusKm))}</span>` : ""}
      <span class="pill">${esc(S.categoryLabel(reelConfig.category))}</span>
      ${reelConfig.minutes ? `<span class="pill">${icon("walk")} ${reelConfig.minutes} min</span>` : ""}
      ${reelConfig.openOnly ? `<span class="pill">Open on arrival</span>` : ""}
      ${(reelConfig.tastes || []).length ? `<span class="pill">Your taste</span>` : ""}`;
  }

  function reelArticle(item) {
    const {place} = item;
    const liked = isLiked(item.key);
    const reviews = S.reviewsFor(state, item.key).length;
    const city = item.city;
    const mapsHref = Places.mapsUrl(Places.detectPlatform(navigator.userAgent, navigator.maxTouchPoints), Places.placePosition(city, place), place.name);
    const friends = me ? S.friendsWhoLike(state, item.key) : [];
    const status = Places.placeStatus(place, leaveNow());
    const matches = S.tasteMatches(item, reelConfig.tastes).map(tag => S.TASTES.find(([id]) => id === tag)[1]);
    const friendLine = friends.length ? `<p class="reel-friends"><span class="avatar-stack">${friends.slice(0, 3).map(id => avatar(id, "xs")).join("")}</span>
      <span>${esc(friends.slice(0, 2).map(firstName).join(", "))}${friends.length > 2 ? ` and ${friends.length - 2} more` : ""} liked this</span></p>` : "";
    return `
      <article class="reel" data-key="${item.key}" data-place="${place.id}" aria-label="${esc(place.name)}, ${esc(city.name)}">
        <div class="reel-frame">
          <video data-src="${item.video}" poster="${item.poster}" muted loop playsinline preload="none" aria-label="Video of ${esc(place.name)}"></video>
          <div class="reel-shade"></div>
          <div class="reel-top"><span class="reel-chip">${esc(city.name)} · ${esc(S.categoryLabel(place.category))}</span>${matches.length ? `<span class="reel-chip for-you">For you: ${esc(matches.slice(0, 2).join(", "))}</span>` : ""}<span class="reel-state" aria-hidden="true">${icon("pause")}</span></div>
          <button class="reel-tap" type="button" data-act="toggle-play" aria-label="Play or pause the video of ${esc(place.name)}"></button>
          <span class="heart-burst" aria-hidden="true">${icon("heart")}</span>
          <div class="reel-info">
            ${friendLine}
            <h2>${esc(place.name)}</h2>
            <p class="reel-meta">${esc(place.kind)} · ${esc(place.price)} · <b>★ ${place.rating.toFixed(1)}</b> (${place.reviews})</p>
            <p class="reel-meta">${icon("walk")} ${esc(Places.formatWalk(Places.walkingMinutes(place)))} · ${(Places.distance(place) / 1000).toFixed(1)} km from the centre</p>
            <p class="reel-meta reel-open" data-state="${status.state}"><span class="hours-dot" aria-hidden="true"></span>If you leave now: ${esc(Places.formatStatus(status).toLowerCase().replace(/^arrive/, "arrive"))}</p>
            <p class="reel-desc">${esc(place.description)}</p>
          </div>
          <div class="reel-progress" aria-hidden="true"><i></i></div>
        </div>
        <div class="reel-rail">
          <button type="button" class="rail-btn like like-btn" data-like="${item.key}" data-key="${item.key}" aria-pressed="${liked}" aria-label="Like ${esc(place.name)}">${icon("heart")}</button>
          <span class="rail-count" data-like-count="${item.key}">${S.formatCount(S.likeCount(state, item.key))}</span>
          <button type="button" class="rail-btn" data-act="comments" data-key="${item.key}" aria-label="Reviews of ${esc(place.name)}">${icon("comment")}</button>
          <span class="rail-count" data-review-count="${item.key}">${reviews}</span>
          <button type="button" class="rail-btn plus-btn compare-btn" data-compare="${place.id}" data-reel-city="${item.cityId}" aria-pressed="false" aria-label="Add ${esc(place.name)} to the comparison">${icon("plus")}</button>
          <span class="rail-count">Compare</span>
          <button type="button" class="rail-btn trip-btn" data-plus="${item.key}" aria-haspopup="dialog" aria-label="Add ${esc(place.name)} to a trip">${icon("suitcase")}</button>
          <span class="rail-count">Trip</span>
          <a class="rail-btn" href="${esc(mapsHref)}" target="_blank" rel="noopener" aria-label="Open ${esc(place.name)} in maps">${icon("pin")}</a>
        </div>
      </article>`;
  }

  function renderStage() {
    const config = reelConfig;
    const covered = config.cityIds.every(id => S.reelCities().some(city => city.id === id));
    let feed = covered ? S.reelFeed({cityIds: config.cityIds, radiusKm: config.radiusKm, category: config.category, viewer: me || "guest",
      minutes: config.minutes, openOnly: config.openOnly, leave: leaveNow(), tastes: config.tastes}) : [];
    if (config.focusKey) {
      const index = feed.findIndex(item => item.key === config.focusKey);
      if (index > 0) feed = [feed[index], ...feed.slice(0, index), ...feed.slice(index + 1)];
    }
    const trip = config.tripId && me ? S.tripById(state, config.tripId) : null;
    const emptyText = !covered ? `There are no reels in ${esc(reelCityLabel())} yet.` : "There is no video for this combination. Try a larger range or another category.";
    $("view-reels").innerHTML = `
      <section class="stage" aria-label="Reels"><h1 class="sr">Reels: ${esc(reelCityLabel())}</h1>
        <div class="stage-bar">
          <div class="pills">${reelPills()}<button type="button" class="secondary" data-act="change-reels">${icon("filter")} Change filters</button>
            ${trip ? `<span class="pill accent">${icon("suitcase")} ${esc(trip.name)}</span><button type="button" class="text-btn" data-act="back-to-trip" data-trip="${trip.id}">Back to the trip</button>` : ""}</div>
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
        <div class="empty glass" id="reel-empty"><h2>No reels here yet</h2><p>${emptyText}</p><button class="primary" type="button" data-act="change-reels">Change filters</button></div>`}
      </section>`;
    commentsOpen = false;
    activeKey = null;
    if (feed.length) { setupObserver(); syncCompareButtons(); }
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
    const changed = activeKey !== reel.dataset.key;
    activeKey = reel.dataset.key;
    const video = reel.querySelector("video");
    setPaused(reel, false);
    const attempt = video.play();
    if (attempt && attempt.catch) attempt.catch(() => setPaused(reel, true));
    /* Only a different reel redraws the panel, so a review that is being typed is never wiped. */
    if (commentsOpen && changed) renderComments(activeKey);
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
  function burst(reel) {
    const heart = reel.querySelector(".heart-burst");
    if (!heart) return;
    heart.classList.remove("go");
    void heart.offsetWidth;
    heart.classList.add("go");
  }
  document.addEventListener("dblclick", event => {
    const tap = event.target.closest(".reel-tap");
    if (!tap) return;
    like(tap.closest(".reel").dataset.key, true);
  });

  /* ---- compare: the same selection as in Explore, one city at a time ---- */
  function syncCompareButtons() {
    const city = Explore ? Explore.cityId() : null;
    for (const button of document.querySelectorAll(".compare-btn")) {
      const on = Boolean(Explore) && city === button.dataset.reelCity && Explore.isSelected(button.dataset.compare);
      button.setAttribute("aria-pressed", String(on));
      button.innerHTML = icon(on ? "check" : "plus");
    }
  }
  document.addEventListener("tripradar:selection", syncCompareButtons);
  function toggleCompare(button) {
    if (!Explore) return;
    if (Explore.cityId() !== button.dataset.reelCity) Explore.showCity(Guides.guideById(button.dataset.reelCity));
    const result = Explore.toggleCompare(button.dataset.compare);
    if (!result.ok) toast("You can compare up to 3 places. Remove one first.");
    else announce(result.on ? "Added to the comparison" : "Removed from the comparison");
    syncCompareButtons();
  }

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
    if (!me) {
      return `<div class="locked"><p class="lock-title">${icon("lock")} Log in to write a review</p>
        <p class="lock-text">Reviews are written by people who were there. Log in, then confirm your visit.</p>
        <button type="button" class="primary" data-act="login-review" data-key="${key}">Log in</button></div>`;
    }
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

  /* ---- the filters of the reels: a city search, a range and a category ---- */
  let sheetCity = null;
  const hasReels = id => S.reelCities().some(city => city.id === id);
  function openFilterSheet() {
    sheetCity = reelConfig.cityIds[0] || "barcelona";
    $("sheet-body").innerHTML = `
      <h2 id="sheet-title" class="sheet-title">Filters for the reels</h2>
      <form id="filter-form" class="trip-form" novalidate>
        <div class="field"><label for="fs-city">City</label>
          <div class="combo"><input id="fs-city" type="text" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="fs-list" autocomplete="off" placeholder="Search any city" maxlength="60" value="${esc(cityName(sheetCity))}">
            <ul id="fs-list" class="suggest combo-list" role="listbox" aria-label="Cities" hidden></ul></div>
          <p id="fs-note" class="muted small" role="status"></p></div>
        <fieldset><legend>Range from the centre</legend>${segmented("fs-range", RANGES, rangeValue(reelConfig.cityIds.length === 1 ? reelConfig.radiusKm : null))}</fieldset>
        <fieldset><legend>Show me</legend>${segmented("fs-category", S.CATEGORIES, reelConfig.category)}</fieldset>
        <fieldset><legend>Time on foot</legend>${segmented("fs-minutes", [["0", "Any"], ["10", "10 min"], ["15", "15 min"], ["20", "20 min"], ["30", "30 min"]], reelConfig.minutes || 0)}
          <label class="check"><input type="checkbox" id="fs-open" ${reelConfig.openOnly ? "checked" : ""}> Only places that are open when I arrive (leaving now)</label></fieldset>
        <fieldset><legend>Your taste</legend><p class="muted small">Places that match move to the front of your feed.</p>
          <div class="check-grid">${S.TASTES.map(([id, label]) => `<label class="check-chip"><input type="checkbox" name="fs-taste" value="${id}" ${(reelConfig.tastes || []).includes(id) ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div></fieldset>
        <div class="sheet-actions"><button type="button" class="secondary" data-act="sheet-cancel">Cancel</button><button type="submit" class="primary">Show reels</button></div>
      </form>`;
    updateCityNote();
    $("sheet").showModal();
    $("fs-city").focus();
    $("fs-city").select();
  }
  function updateCityNote() {
    $("fs-note").textContent = hasReels(sheetCity) ? `${cityName(sheetCity)} has ${S.catalog.filter(item => item.cityId === sheetCity).length} reels.` : `There are no reels in ${cityName(sheetCity)} yet.`;
  }
  let fsActive = -1;
  function fsOptions(text) {
    if (!text.trim() || text.trim() === cityName(sheetCity)) {
      return S.reelCities().map(city => ({id: city.id, name: city.name, country: city.country, reels: true}));
    }
    return Guides.suggestCities(text, 8).map(entry => ({id: entry.id, name: entry.name, country: entry.country, reels: hasReels(entry.id)}));
  }
  function showFsList(text) {
    const list = $("fs-list");
    const options = fsOptions(text);
    fsActive = -1;
    list.innerHTML = options.length ? options.map((option, index) =>
      `<li role="option" id="fs-opt-${index}" data-id="${option.id}" aria-selected="false"><span class="sg-main"><span class="sg-name">${esc(option.name)}</span><span class="muted small">${esc(option.country || "")}</span></span>${option.reels ? `<span class="status ok">Reels</span>` : ""}</li>`).join("")
      : `<li aria-disabled="true">No city found. Try another spelling.</li>`;
    list.hidden = false;
    $("fs-city").setAttribute("aria-expanded", "true");
  }
  function hideFsList() {
    if (!$("fs-list")) return;
    $("fs-list").hidden = true;
    $("fs-city").setAttribute("aria-expanded", "false");
    $("fs-city").removeAttribute("aria-activedescendant");
  }
  function chooseFs(id) {
    sheetCity = id;
    $("fs-city").value = cityName(id);
    hideFsList();
    updateCityNote();
  }
  function moveFs(step) {
    const options = [...$("fs-list").querySelectorAll('[role="option"]')];
    if (!options.length) return;
    fsActive = (fsActive + step + options.length) % options.length;
    options.forEach((option, index) => option.setAttribute("aria-selected", String(index === fsActive)));
    $("fs-city").setAttribute("aria-activedescendant", options[fsActive].id);
    options[fsActive].scrollIntoView({block: "nearest"});
  }
  document.addEventListener("input", event => { if (event.target.id === "fs-city") showFsList(event.target.value); });
  document.addEventListener("click", event => { if (event.target.id === "fs-city" && $("fs-list").hidden) showFsList(""); });
  document.addEventListener("keydown", event => {
    if (event.target.id !== "fs-city") return;
    if (event.key === "ArrowDown") { event.preventDefault(); if ($("fs-list").hidden) showFsList(event.target.value); moveFs(1); }
    else if (event.key === "ArrowUp") { event.preventDefault(); moveFs(-1); }
    else if (event.key === "Enter" && !$("fs-list").hidden && fsActive >= 0) { event.preventDefault(); chooseFs($("fs-list").querySelectorAll('[role="option"]')[fsActive].dataset.id); }
    else if (event.key === "Escape" && !$("fs-list").hidden) { event.preventDefault(); event.stopPropagation(); hideFsList(); }
  });
  document.addEventListener("mousedown", event => {
    const option = event.target.closest("#fs-list [role='option']");
    if (option) { event.preventDefault(); chooseFs(option.dataset.id); }
    else if ($("fs-list") && !event.target.closest(".combo")) hideFsList();
  });
  document.addEventListener("submit", event => {
    if (event.target.id !== "filter-form") return;
    event.preventDefault();
    const form = event.target;
    const typed = $("fs-city").value.trim();
    if (typed && typed !== cityName(sheetCity)) {
      const found = Guides.suggestCities(typed, 1)[0];
      if (found) sheetCity = found.id;
    }
    const radiusKm = rangeFrom(form.querySelector('input[name="fs-range"]:checked').value);
    const category = form.querySelector('input[name="fs-category"]:checked').value;
    const minutes = Number(form.querySelector('input[name="fs-minutes"]:checked').value) || null;
    const openOnly = $("fs-open").checked;
    const tastes = [...form.querySelectorAll('input[name="fs-taste"]:checked')].map(input => input.value);
    Object.assign(prefs, {cityId: sheetCity, radiusKm, category, minutes, openOnly, tastes});
    savePrefs();
    reelConfig = {cityIds: [sheetCity], radiusKm, category, minutes, openOnly, tastes, tripId: null, focusKey: null};
    $("sheet").close();
    renderReels();
  });

  /* ---- clicks: likes, compare and plus work everywhere, the rest is for the reels ---- */
  document.addEventListener("click", event => {
    const likeButton = event.target.closest("[data-like]");
    if (likeButton) { like(likeButton.dataset.like); return; }
    const compareButton = event.target.closest("[data-compare]");
    if (compareButton) { toggleCompare(compareButton); return; }
    const plusButton = event.target.closest("[data-plus]");
    if (plusButton) { const key = plusButton.dataset.plus; requireLogin(() => openTripPicker(key)); return; }
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const act = button.dataset.act;
    if (act === "toggle-play") togglePlay(button.closest(".reel"));
    if (act === "comments") { commentsOpen = true; renderComments(button.dataset.key); }
    if (act === "close-comments") { commentsOpen = false; $("comments").hidden = true; const opener = document.querySelector(`[data-act="comments"][data-key="${activeKey}"]`); if (opener) opener.focus(); }
    if (act === "prev") scrollReel(-1);
    if (act === "next") scrollReel(1);
    if (act === "change-reels") openFilterSheet();
    if (act === "back-to-trip") { tripView = button.dataset.trip; showView("trips"); }
    if (act === "login-review") { const key = button.dataset.key; openAuth(() => { if (currentView === "reels") renderComments(key); }); }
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
    else if ((event.key === "l" || event.key === "L") && reel) like(reel.dataset.key);
    else if ((event.key === "c" || event.key === "C") && reel) { commentsOpen = true; renderComments(reel.dataset.key); }
    else if (event.key === " " && reel && event.target.closest("#reel-feed, body")) { event.preventDefault(); togglePlay(reel); }
  });

  /* ============================== ADD TO A TRIP ============================== */
  function openTripPicker(key) {
    const item = S.itemFor(key);
    const trips = user().trips;
    $("sheet-body").innerHTML = `
      <h2 id="sheet-title" class="sheet-title">Add to a trip</h2>
      <p class="muted">${esc(item.place.name)} · ${esc(item.city.name)}</p>
      ${trips.length ? `<ul class="people picker">${trips.map(trip => {
        const fits = trip.cityIds.includes(item.cityId);
        const has = S.tripHas(trip, key);
        return `<li class="person"><div class="person-text"><b>${esc(trip.name)}</b><span>${trip.cityIds.map(cityName).map(esc).join(" · ")}</span></div>
          ${has ? `<span class="status ok">${icon("check")} Added</span>` : fits ? `<button type="button" class="secondary" data-act="add-to-trip" data-trip="${trip.id}" data-key="${key}">${icon("plus")} Add</button>`
            : `<span class="status wait">Not in this trip's cities</span>`}</li>`;
      }).join("")}</ul>` : `<div class="empty"><p>You have no trips yet.</p></div>`}
      <div class="sheet-actions"><button type="button" class="secondary" data-act="sheet-cancel">Close</button><button type="button" class="primary" data-act="new-trip-from-picker">${icon("plus")} New trip</button></div>`;
    if (!$("sheet").open) $("sheet").showModal();
  }
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    if (button.dataset.act === "add-to-trip") {
      const result = S.addToTrip(state, button.dataset.trip, button.dataset.key);
      if (result.ok) { save(); toast("Added to the trip"); openTripPicker(button.dataset.key); }
    }
    if (button.dataset.act === "new-trip-from-picker") { $("sheet").close(); showView("trips"); openTripSheet(); }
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
          ${user().friends.length ? `<ul class="people glass">${user().friends.map(id => personRow(id, `<span class="status ok">${icon("check")} Friends</span><button type="button" class="text-btn danger" data-act="remove-friend" data-id="${id}" aria-label="Remove ${esc(person(id).name)} from your friends">Remove</button>`)).join("")}</ul>`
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
          return `<div class="trip-card-wrap"><button type="button" class="trip-card glass" data-act="open-trip" data-trip="${trip.id}">
            <span class="trip-cities">${trip.cityIds.map(cityName).map(esc).join(" · ")}</span><span class="trip-name">${esc(trip.name)}</span>
            <span class="avatar-stack">${trip.memberIds.slice(0, 5).map(id => avatar(id, "sm")).join("")}</span>
            <span class="trip-top">${top ? `Top pick: <b>${esc(top.item.place.name)}</b> · ${top.count} of ${top.total}` : "No match yet"}</span></button>
            <button type="button" class="trip-delete" data-act="delete-trip" data-trip="${trip.id}" aria-label="Delete the trip ${esc(trip.name)}">${icon("trash")}</button></div>`;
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
    const board = `<section class="podium-section board" aria-label="Trip board"><h2>Trip board</h2>
      <p class="muted small">Pick one place for each part of the trip. The podium shows what the group likes.</p>
      <div class="board-grid">${S.PLAN_SLOTS.map(([slot, label, category]) => {
        const chosen = trip.plan && trip.plan[slot] ? S.itemFor(trip.plan[slot]) : null;
        const ranking = S.tripRanking(state, trip, category);
        const ranked = [...ranking.podium, ...ranking.more, ...ranking.vetoed];
        const rest = S.catalog.filter(item => trip.cityIds.includes(item.cityId) && item.place.category === category && !ranked.some(row => row.item.key === item.key));
        const options = [...ranked.map(row => ({key: row.item.key, label: `${row.item.place.name} (${row.count} of ${row.total})`})), ...rest.map(item => ({key: item.key, label: item.place.name}))];
        const row = chosen ? ranked.find(entry => entry.item.key === chosen.key) : null;
        return `<div class="board-slot glass"><p class="board-label">${esc(label)}</p>
          ${chosen ? `<div class="board-chosen"><img src="${chosen.poster}" alt=""><div><b>${esc(chosen.place.name)}</b><span class="muted small">${esc(chosen.city.name)} · ${row ? `${row.count} of ${row.total} like this` : "not liked yet"}</span></div></div>` : `<p class="muted board-empty">Not chosen yet</p>`}
          <label class="sr" for="plan-${slot}">${esc(label)}</label>
          <select id="plan-${slot}" data-plan="${slot}" data-trip="${trip.id}"><option value="">${chosen ? "Change…" : "Choose a place…"}</option>${options.map(option => `<option value="${option.key}">${esc(option.label)}</option>`).join("")}</select>
          ${chosen ? `<button type="button" class="text-btn" data-act="clear-plan" data-slot="${slot}" data-trip="${trip.id}">Clear</button>` : ""}</div>`;
      }).join("")}</div></section>`;
    const added = (trip.added || []).map(entry => ({entry, item: S.itemFor(entry.key)})).filter(row => row.item && (tripCategory === "all" || row.item.place.category === tripCategory));
    const addedHtml = `<section class="podium-section" aria-label="Added places"><h2>Added to this trip</h2>${added.length ? `<ul class="more-list">${added.map(({entry, item}) =>
      `<li>${avatar(entry.by, "xs")}<span><b>${esc(item.place.name)}</b> · ${esc(item.city.name)} · ${esc(S.categoryLabel(item.place.category))}</span><span class="muted">by ${entry.by === me ? "you" : esc(firstName(entry.by))}</span>
        <button type="button" class="text-btn" data-act="remove-added" data-trip="${trip.id}" data-key="${item.key}" aria-label="Remove ${esc(item.place.name)} from the trip">Remove</button></li>`).join("")}</ul>`
      : `<p class="muted">Nothing added yet. Use the plus on a place to add it to this trip.</p>`}</section>`;
    $("view-trips").innerHTML = `
      <section aria-labelledby="trip-title">
        <button type="button" class="text-btn back" data-act="trips-back">← All trips</button>
        <div class="page-head"><div><p class="eyebrow">${trip.cityIds.map(cityName).map(esc).join(" · ")}</p><h1 id="trip-title">${esc(trip.name)}</h1></div>
          <div class="head-actions"><button type="button" class="secondary danger" data-act="delete-trip" data-trip="${trip.id}">${icon("trash")} Delete trip</button>
          <button type="button" class="primary" data-act="swipe-trip" data-trip="${trip.id}">${icon("reel")} Swipe for this trip</button></div></div>
        <ul class="members glass" aria-label="People on this trip">${trip.memberIds.map(id => {
          const progress = S.tripProgress(state, trip, id);
          return `<li>${avatar(id, "md")}<div><span class="member-top"><b>${esc(id === me ? "You" : firstName(id))}</b>
            ${id === me ? "" : `<button type="button" class="member-remove" data-act="remove-member" data-trip="${trip.id}" data-id="${id}" title="Remove from the trip" aria-label="Remove ${esc(person(id).name)} from the trip">${icon("close")}</button>`}</span>
            <span class="muted small">${progress.liked} of ${progress.total} liked</span>
            <span class="bar" aria-hidden="true"><i style="width:${progress.total ? Math.round(progress.liked / progress.total * 100) : 0}%"></i></span></div></li>`;
        }).join("")}</ul>
        <div class="trip-tools">${segmented("trip-category", S.CATEGORIES, tripCategory)}</div>
        ${board}<div id="podiums">${sections}${addedHtml}</div>
      </section>`;
  }
  document.addEventListener("change", event => {
    const plan = event.target.closest("select[data-plan]");
    if (plan && plan.value) {
      S.setPlan(state, plan.dataset.trip, plan.dataset.plan, plan.value);
      save();
      renderTripDetail(S.tripById(state, plan.dataset.trip));
      const next = document.getElementById(`plan-${plan.dataset.plan}`);
      if (next) next.focus();
      toast("Added to the trip board");
    }
  });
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
      let on;
      withPodiumWatch(() => { on = S.toggleVeto(state, button.dataset.trip, key); });
      save();
      renderTripDetail(S.tripById(state, button.dataset.trip));
      toast(on ? `Vetoed ${S.itemFor(key).place.name}` : `Veto removed for ${S.itemFor(key).place.name}`);
    }
    if (act === "clear-plan") {
      S.setPlan(state, button.dataset.trip, button.dataset.slot, null);
      save();
      renderTripDetail(S.tripById(state, button.dataset.trip));
    }
    if (act === "remove-added") {
      S.removeFromTrip(state, button.dataset.trip, button.dataset.key);
      save();
      renderTripDetail(S.tripById(state, button.dataset.trip));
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
    if (!$("sheet").open) $("sheet").showModal();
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
    showView("trips");
    toast(`Trip "${result.trip.name}" created`);
  });

  /* ============================== PROFILE ============================== */
  const likeFilter = {city: "all", category: "all"};
  function renderProfile() {
    const entry = person(me);
    const likes = S.likesOf(state, me).map(S.itemFor).filter(Boolean);
    const cityIds = [...new Set(likes.map(item => item.cityId))];
    if (likeFilter.city !== "all" && !cityIds.includes(likeFilter.city)) likeFilter.city = "all";
    const shown = likes.filter(item => (likeFilter.city === "all" || item.cityId === likeFilter.city) && (likeFilter.category === "all" || item.place.category === likeFilter.category));
    const groups = [...new Set(shown.map(item => item.cityId))].map(id => ({id, items: shown.filter(item => item.cityId === id)}));
    $("view-profile").innerHTML = `
      <section aria-labelledby="profile-title">
        <div class="profile-head glass">${avatar(me, "xl")}
          <div><h1 id="profile-title">${esc(entry.name)}</h1><p class="muted">@${esc(entry.handle)}${entry.bio ? ` · ${esc(entry.bio)}` : ""}</p></div>
          <dl class="stats"><div><dt>Likes</dt><dd>${likes.length}</dd></div><div><dt>Friends</dt><dd>${user().friends.length}</dd></div><div><dt>Trips</dt><dd>${user().trips.length}</dd></div></dl>
        </div>
        <form class="pref glass" id="pref-form"><div><h2 class="sub first">Reels show</h2><p class="muted small">The category you see first when you open Reels.</p></div>${segmented("pref-category", S.CATEGORIES, prefs.category)}</form>
        <div class="likes-head"><h2 class="sub">Your likes</h2>
          <div class="likes-filters"><label class="sr" for="like-city">City</label>
            <select id="like-city"><option value="all">All cities</option>${cityIds.map(id => `<option value="${id}" ${likeFilter.city === id ? "selected" : ""}>${esc(cityName(id))}</option>`).join("")}</select>
            ${segmented("like-category", S.CATEGORIES, likeFilter.category)}</div></div>
        ${shown.length ? groups.map(group => `<section class="like-group" aria-label="Likes in ${esc(cityName(group.id))}"><h3 class="like-city">${esc(cityName(group.id))} <span class="muted">${group.items.length}</span></h3>
          <ul class="like-grid">${group.items.map(item => `<li><button type="button" data-act="open-like" data-key="${item.key}" aria-label="Open ${esc(item.place.name)} in ${esc(item.city.name)}">
          <img src="${item.poster}" alt="" loading="lazy"><span><b>${esc(item.place.name)}</b>${esc(item.city.name)}</span></button></li>`).join("")}</ul></section>`).join("")
          : `<div class="empty glass"><p>${likes.length ? "No likes match these filters." : "Nothing liked yet. Tap the heart on a place in Explore or in Reels."}</p></div>`}
      </section>`;
  }
  document.addEventListener("change", event => {
    if (event.target.id === "like-city" || event.target.name === "like-category") {
      if (event.target.id === "like-city") likeFilter.city = event.target.value; else likeFilter.category = event.target.value;
      renderProfile();
      const again = event.target.id === "like-city" ? $("like-city") : document.querySelector(`input[name="like-category"][value="${likeFilter.category}"]`);
      if (again) again.focus();
    }
  });
  document.addEventListener("change", event => {
    if (event.target.name === "pref-category") {
      prefs.category = event.target.value;
      savePrefs();
      toast(`Reels now start with ${S.categoryLabel(event.target.value)}`);
    }
  });
  document.addEventListener("click", event => {
    const button = event.target.closest('[data-act="open-like"]');
    if (!button) return;
    const item = S.itemFor(button.dataset.key);
    if (item.video) { openReels({cityIds: [item.cityId], radiusKm: null, category: "all", focusKey: item.key}); return; }
    showView("explore");
    if (Explore) { Explore.showCity(Guides.guideById(item.cityId)); Explore.openDetail(item.place.id); }
  });

  /* ============================== FOR RESTAURANTS ============================== */
  function renderBusiness() {
    const submissions = state.business || [];
    $("view-business").innerHTML = `
      <section class="two-col business" aria-labelledby="business-title">
        <div>
          <p class="eyebrow">For restaurants</p>
          <h1 id="business-title">Show your place in 20 seconds</h1>
          <p class="lead">Every restaurant on TripRadar shares at least one short video. No ads, no ranking you can buy. Travellers find you by walking time and by what their friends like.</p>
          <ol class="steps">
            <li><b>Film one short video.</b><span>Vertical, up to 30 seconds, your food or your room.</span></li>
            <li><b>Send it to us.</b><span>We check that it shows your place and nothing else.</span></li>
            <li><b>Appear in Reels.</b><span>Your video shows up for people searching your city.</span></li>
          </ol>
        </div>
        <div>
          <form id="business-form" class="setup-card glass trip-form" novalidate>
            <h2 class="sub first">Add your restaurant</h2>
            <label class="field"><span>Name of the restaurant</span><input id="biz-name" name="name" type="text" maxlength="60" autocomplete="off"></label>
            <label class="field"><span>City</span><select id="biz-city" name="city"><option value="">Choose a city…</option>${S.reelCities().map(city => `<option value="${city.id}">${esc(city.name)}</option>`).join("")}</select></label>
            <label class="field"><span>Kind of food</span><input id="biz-cuisine" name="cuisine" type="text" maxlength="40" placeholder="for example Tapas" autocomplete="off"></label>
            <label class="field"><span>Your video (required)</span><input id="biz-video" name="video" type="file" accept="video/*"></label>
            <p id="biz-error" class="form-error" role="alert" hidden></p>
            <button class="primary wide" type="submit">${icon("video")} Send for review</button>
          </form>
          ${submissions.length ? `<h2 class="sub">Your submissions</h2><ul class="people glass">${submissions.map(entry => `<li class="person"><div class="person-text"><b>${esc(entry.name)}</b><span>${esc(cityName(entry.cityId))}${entry.cuisine ? ` · ${esc(entry.cuisine)}` : ""}</span></div><span class="status wait">${esc(entry.status)}</span></li>`).join("")}</ul>` : ""}
        </div>
      </section>`;
  }
  document.addEventListener("submit", event => {
    if (event.target.id !== "business-form") return;
    event.preventDefault();
    const form = event.target;
    const result = S.submitRestaurant(state, {name: form.elements.name.value, cityId: form.elements.city.value, cuisine: form.elements.cuisine.value, hasVideo: form.elements.video.files.length > 0});
    if (!result.ok) { $("biz-error").textContent = result.error; $("biz-error").hidden = false; return; }
    save();
    renderBusiness();
    toast(`${result.entry.name} was sent for review`);
  });

  /* ============================== DELETE AND REMOVE (always with a question) ============================== */
  let confirmRun = null;
  function openConfirm({title, text, label, run}) {
    confirmRun = run;
    $("sheet-body").innerHTML = `
      <h2 id="sheet-title" class="sheet-title">${esc(title)}</h2>
      <p class="muted">${esc(text)}</p>
      <div class="sheet-actions"><button type="button" class="secondary" data-act="sheet-cancel">Cancel</button><button type="button" class="danger-btn" data-act="confirm-yes">${esc(label)}</button></div>`;
    if (!$("sheet").open) $("sheet").showModal();
  }
  function openNotice(title, text) {
    confirmRun = null;
    $("sheet-body").innerHTML = `<h2 id="sheet-title" class="sheet-title">${esc(title)}</h2><p class="muted" id="notice-text">${esc(text)}</p>
      <div class="sheet-actions"><button type="button" class="primary" data-act="sheet-cancel">OK</button></div>`;
    if (!$("sheet").open) $("sheet").showModal();
  }
  document.addEventListener("click", event => {
    const button = event.target.closest("[data-act]");
    if (!button) return;
    const act = button.dataset.act;
    if (act === "delete-trip") {
      const trip = S.tripById(state, button.dataset.trip);
      openConfirm({title: "Delete this trip?", text: `"${trip.name}" and its board will be deleted. This cannot be undone. Your likes stay.`, label: "Delete trip",
        run: () => { S.deleteTrip(state, trip.id); save(); tripView = null; showView("trips"); toast(`Deleted "${trip.name}"`); }});
    }
    if (act === "remove-member") {
      const trip = S.tripById(state, button.dataset.trip);
      const who = person(button.dataset.id).name;
      openConfirm({title: `Remove ${who.split(" ")[0]} from the trip?`, text: `${who} will no longer see "${trip.name}" and the podium counts only the likes of the others. You stay friends.`, label: "Remove from trip",
        run: () => { S.removeMember(state, trip.id, button.dataset.id); save(); renderTripDetail(S.tripById(state, trip.id)); toast(`${who} was removed from the trip`); }});
    }
    if (act === "remove-friend") {
      const id = button.dataset.id;
      const check = S.tripsWithMember(state, id);
      if (check.length) { openNotice(`${firstName(id)} is in a trip`, S.removeFriend(state, id).error); return; }
      const who = person(id).name;
      openConfirm({title: `Remove ${who.split(" ")[0]} from your friends?`, text: `${who} will no longer be your friend. You can send a new request later.`, label: "Remove friend",
        run: () => { S.removeFriend(state, id); save(); renderFriends(); toast(`${who} was removed from your friends`); }});
    }
    if (act === "confirm-yes" && confirmRun) { const run = confirmRun; confirmRun = null; $("sheet").close(); run(); }
  });

  /* ---------- the sheet and the login are dialogs: close them with a click on the backdrop ---------- */
  $("sheet").addEventListener("click", event => { if (event.target === $("sheet")) $("sheet").close(); });
  $("auth").addEventListener("click", event => { if (event.target === $("auth")) $("auth").close(); });

  /* ---------- start ---------- */
  setAuthMode("login");
  applyTheme();
  const stored = read(KEY_SESSION);
  if (stored && (S.directory.some(entry => entry.id === stored) || state.accounts[stored])) signIn(stored);
  else { remove(KEY_SESSION); delete root.dataset.auth; showView("explore"); }
})();
