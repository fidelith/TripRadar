/*
 * The social layer of TripRadar: accounts, likes, reviews, friends, trips and the group ranking.
 *
 * Everything here is a simulation that lives in the browser. The people of the directory are fictional. Their likes are
 * derived from a fixed pseudo-random rule, so a friend always likes the same places. Only the signed-in person's own
 * data is stored (in localStorage by the interface). The functions in this file work on a plain state object and
 * contain no page code, so they can be tested in Node.js.
 */
const TripRadarSocial = (() => {
  const Places = typeof TripRadar !== "undefined" ? TripRadar : require("./places.js");
  const Guides = typeof TripRadarGuides !== "undefined" ? TripRadarGuides : require("./guides.js");

  const ME = "tom";
  let currentId = ME;
  const current = () => currentId;
  const setCurrent = id => { currentId = id; };
  const ACCEPT_AFTER_MS = 10000;
  const CATEGORIES = [["all", "All"], ["Restaurants", "Restaurants"], ["Attractions", "Attractions"], ["Stays", "Hotels"]];
  const categoryLabel = value => (CATEGORIES.find(([key]) => key === value) || CATEGORIES[0])[1];

  /* ---- the people ---- */
  const directory = [
    {id: "tom", name: "Tom Schneider", handle: "tom", hue: 158, bio: "Always up for a long lunch.", taste: 40},
    {id: "mia", name: "Mia Keller", handle: "mia.keller", hue: 330, bio: "Rooftops, tapas and sunsets.", taste: 58},
    {id: "jonas", name: "Jonas Weber", handle: "jonasweber", hue: 215, bio: "Museums by day, bars by night.", taste: 52},
    {id: "lena", name: "Lena Fischer", handle: "lena.f", hue: 28, bio: "Collecting small cafés.", taste: 62},
    {id: "noah", name: "Noah Braun", handle: "noahbraun", hue: 265, bio: "Cheap eats, big views.", taste: 50},
    {id: "sofia", name: "Sofia Rossi", handle: "sofiarossi", hue: 8, bio: "Planning the next trip already.", taste: 60},
    {id: "ben", name: "Ben Hartmann", handle: "ben.hartmann", hue: 190, bio: "Hotels with a good breakfast.", taste: 46},
    {id: "emma", name: "Emma Vogel", handle: "emmavogel", hue: 95, bio: "Markets and parks.", taste: 55},
    {id: "luca", name: "Luca Moretti", handle: "luca.moretti", hue: 48, bio: "Pizza is a food group.", taste: 57},
    {id: "clara", name: "Clara Hoffmann", handle: "clarahoffmann", hue: 300, bio: "Weekend trips only.", taste: 48}
  ];
  const START_FRIENDS = ["mia", "jonas", "lena"];

  function hash(text) {
    let value = 2166136261;
    for (const character of String(text)) {
      value ^= character.codePointAt(0);
      value = Math.imul(value, 16777619);
    }
    return value >>> 0;
  }

  /* ---- the reels: every hand-made place has one short video ---- */
  function reelCatalog(cities = Places.cities) {
    return cities.flatMap(city => city.places.map(place => ({
      key: `${city.id}/${place.id}`,
      cityId: city.id,
      city,
      place,
      video: `assets/reels/${city.id}-${place.id}.mp4`,
      poster: `assets/${place.image}.jpg`
    })));
  }
  const catalog = reelCatalog();
  const byKey = new Map(catalog.map(item => [item.key, item]));
  const reelCities = () => Places.cities.filter(city => catalog.some(item => item.cityId === city.id));
  /* Any place of any guide can be liked. Places of the hand-made guides have a reel, the generated ones do not. */
  const extraItems = new Map();
  function itemFor(key) {
    if (byKey.has(key)) return byKey.get(key);
    if (extraItems.has(key)) return extraItems.get(key);
    const [cityId, placeId] = String(key).split("/");
    const city = cityId && placeId ? Guides.guideById(cityId) : null;
    const place = city ? city.places.find(entry => entry.id === placeId) : null;
    if (!place) return null;
    const item = {key, cityId, city, place, video: null, poster: `assets/${place.image}.jpg`};
    extraItems.set(key, item);
    return item;
  }

  function matchesCategory(item, category) {
    return !category || category === "all" || item.place.category === category;
  }
  /* The reels of the chosen cities, limited by range and category, in a steady order that differs per viewer. */
  function reelFeed({cityIds, radiusKm = null, category = "all", viewer = current(), minutes = null, leave = null, openOnly = false, tastes = []}) {
    const ids = new Set(cityIds);
    return catalog
      .filter(item => ids.has(item.cityId) && matchesCategory(item, category)
        && (radiusKm === null || radiusKm === undefined || Places.distance(item.place) <= radiusKm * 1000)
        && (!minutes || Places.walkingMinutes(item.place) <= minutes)
        && (!openOnly || leave === null || leave === undefined || ["open", "closing"].includes(Places.placeStatus(item.place, leave).state)))
      .map(item => ({item, score: tasteScore(item, tastes), order: hash(`${viewer}|${item.key}`)}))
      .sort((a, b) => b.score - a.score || a.order - b.order)
      .map(entry => entry.item);
  }

  /* ---- taste: the person's preferences move matching places to the front of the feed ---- */
  const TASTES = [["markets", "Markets"], ["views", "Views"], ["gardens", "Parks and gardens"], ["history", "History"], ["cafes", "Cosy cafés"],
    ["fine", "Fine dining"], ["budget", "Budget friendly"], ["boutique", "Boutique stays"]];
  function tasteTags(item) {
    const {place} = item;
    const text = `${place.name} ${place.kind} ${place.description}`.toLowerCase();
    const tags = [];
    if (/market/.test(text)) tags.push("markets");
    if (/view|lookout|terrace|rooftop|roof/.test(text)) tags.push("views");
    if (/garden|park|walk|promenade|fountain/.test(text)) tags.push("gardens");
    if (/histor|gothic|cathedral|square|passage|tower|palace|castle/.test(text)) tags.push("history");
    if (/caf[eé]|bakery|bistro|counter/.test(text)) tags.push("cafes");
    if (place.category === "Restaurants" && place.price === "€€€") tags.push("fine");
    if (place.price === "Free" || place.price === "€") tags.push("budget");
    if (place.category === "Stays" && /boutique|design|courtyard|townhouse|lodge|guesthouse/.test(text)) tags.push("boutique");
    return tags;
  }
  const tasteMatches = (item, tastes) => tasteTags(item).filter(tag => (tastes || []).includes(tag));
  const tasteScore = (item, tastes) => ((tastes || []).length ? tasteMatches(item, tastes).length : 0);

  /* ---- likes ---- */
  function seededLikes(personId) {
    const person = directory.find(entry => entry.id === personId);
    if (!person) return [];
    return catalog.filter(item => hash(`${personId}|${item.key}`) % 100 < person.taste).map(item => item.key);
  }
  function blankUser(id) {
    return {likes: id === ME ? seededLikes(ME) : [], friends: id === ME ? [...START_FRIENDS] : [], requests: {}, incoming: id === ME ? ["sofia"] : [], notes: [], trips: [], verified: {},
      settings: {category: "all", cityId: null, radiusKm: 10}};
  }
  function createState() {
    return {version: 1, accounts: {}, comments: {}, users: {[ME]: blankUser(ME)}};
  }
  function parseState(text) {
    try {
      const data = JSON.parse(text);
      if (data && data.version === 1 && data.users && typeof data.users === "object") {
        data.accounts = data.accounts || {};
        data.comments = data.comments || {};
        if (!data.users[ME]) data.users[ME] = blankUser(ME);
        for (const [id, entry] of Object.entries(data.users)) {
          if (!Array.isArray(entry.incoming)) entry.incoming = id === ME ? ["sofia"].filter(other => !(entry.friends || []).includes(other)) : [];
          if (!Array.isArray(entry.notes)) entry.notes = [];
        }
        return data;
      }
    } catch (error) { /* fall through */ }
    return createState();
  }
  const userData = (state, id) => state.users[id] || (state.users[id] = blankUser(id));
  const likesOf = (state, personId) => state.users[personId] ? state.users[personId].likes : seededLikes(personId);
  const hasLiked = (state, personId, key) => likesOf(state, personId).includes(key);
  function toggleLike(state, personId, key) {
    if (!itemFor(key)) return false;
    const user = userData(state, personId);
    const index = user.likes.indexOf(key);
    if (index >= 0) user.likes.splice(index, 1); else user.likes.push(key);
    return index < 0;
  }
  /* Likes the public would see: a steady base per place plus the viewer's own like. */
  const likeCount = (state, key) => 180 + hash(`likes|${key}`) % 3900 + (hasLiked(state, current(), key) ? 1 : 0);
  function formatCount(number) {
    if (number < 1000) return String(number);
    return `${(Math.floor(number / 100) / 10).toFixed(1).replace(/\.0$/, "")}k`;
  }

  /* ---- reviews (comments with a rating) ---- */
  const REVIEW_TEXTS = {
    Restaurants: ["Went twice in one week. The table by the window is the one to ask for.", "Fast, friendly and honest portions. Cash is not needed.", "Booked on a whim and it was the best meal of the trip.",
      "Small menu, everything on it is good. Come hungry.", "Lunch was relaxed and the staff did not rush us.", "Great value for the area. We will be back."],
    Attractions: ["Better early in the morning before the groups arrive.", "Free and worth it. Bring water and good shoes.", "We stayed longer than planned. The light at the end of the day is lovely.",
      "A calm place in a busy city. Good for a break between plans.", "Not crowded on a weekday. The view makes it.", "Easy to reach on foot and fun with friends."],
    Stays: ["Quiet room, a good breakfast and a helpful front desk.", "Clean, central and the beds are comfortable.", "Small but smart. The courtyard was the best part.",
      "Staff arranged a late check-out without asking twice.", "Would book again for a weekend. Great location.", "Good value for money. The street is calm at night."]
  };
  function seededReviews(key) {
    const item = itemFor(key);
    if (!item) return [];
    const pool = REVIEW_TEXTS[item.place.category];
    const people = directory.filter(person => person.id !== ME);
    const count = 2 + hash(`count|${key}`) % 2;
    return Array.from({length: count}, (_, index) => {
      const seed = hash(`review|${key}|${index}`);
      return {id: `seed-${index}`, userId: people[seed % people.length].id, stars: 4 + (seed >>> 5) % 2 - ((seed >>> 9) % 5 === 0 ? 1 : 0),
        text: pool[(seed >>> 3) % pool.length], daysAgo: 2 + (seed >>> 7) % 60, verified: true};
    });
  }
  const reviewsFor = (state, key) => [...(state.comments[key] || []), ...seededReviews(key)];
  const verifiedAt = (state, personId, key) => Boolean(userData(state, personId).verified[key]);
  const markVerified = (state, personId, key) => { userData(state, personId).verified[key] = true; };
  function addReview(state, personId, key, stars, text, now = Date.now()) {
    const clean = String(text || "").trim().slice(0, 280);
    if (!itemFor(key)) return {ok: false, error: "Unknown place."};
    if (!verifiedAt(state, personId, key)) return {ok: false, error: "Only people who visited can write a review."};
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return {ok: false, error: "Choose 1 to 5 stars."};
    if (!clean) return {ok: false, error: "Write a few words."};
    const review = {id: `r${now}`, userId: personId, stars, text: clean, at: now, verified: true};
    (state.comments[key] = state.comments[key] || []).unshift(review);
    return {ok: true, review};
  }

  /* ---- friends: a friendship needs the other person to accept, so it always goes both ways ---- */
  const personById = (state, id) => directory.find(person => person.id === id)
    || (state.accounts[id] ? {id, name: state.accounts[id].name, handle: state.accounts[id].handle, hue: state.accounts[id].hue, bio: "", taste: 0} : null);
  const isFriend = (state, id) => userData(state, current()).friends.includes(id);
  function findPeople(state, text, meId = current()) {
    const needle = String(text || "").trim().toLowerCase().replace(/^@/, "");
    if (!needle) return [];
    return directory.filter(person => person.id !== meId
      && (person.name.toLowerCase().includes(needle) || person.handle.toLowerCase().includes(needle)));
  }
  function requestFriend(state, id, now = Date.now()) {
    const user = userData(state, current());
    if (id === current() || !directory.some(person => person.id === id)) return {ok: false, error: "Unknown person."};
    if (user.friends.includes(id)) return {ok: false, error: "You are already friends."};
    if (user.requests[id]) return {ok: false, error: "Request already sent."};
    user.requests[id] = now + ACCEPT_AFTER_MS;
    return {ok: true, acceptAt: user.requests[id]};
  }
  /* Everyone accepts after ten seconds. Returns the people who accepted since the last call. */
  function resolveRequests(state, now = Date.now()) {
    const user = userData(state, current());
    const accepted = Object.keys(user.requests).filter(id => user.requests[id] <= now);
    for (const id of accepted) {
      delete user.requests[id];
      if (!user.friends.includes(id)) user.friends.push(id);
      notify(state, `${(directory.find(person => person.id === id) || {name: "Someone"}).name} accepted your friend request`, now);
    }
    return accepted;
  }
  /* Requests from other people: accepting one makes the friendship, declining removes it. */
  const incomingRequests = state => userData(state, current()).incoming || [];
  function answerIncoming(state, id, accept, now = Date.now()) {
    const user = userData(state, current());
    if (!(user.incoming || []).includes(id)) return false;
    user.incoming = user.incoming.filter(entry => entry !== id);
    if (accept && !user.friends.includes(id)) user.friends.push(id);
    return true;
  }

  /* ---- the bell: requests and changes on a trip's podium (never likes) ---- */
  function notify(state, text, now = Date.now()) {
    const user = userData(state, current());
    user.notes = user.notes || [];
    user.notes.unshift({id: `n${now}-${user.notes.length}`, text, at: now, read: false});
    user.notes = user.notes.slice(0, 30);
  }
  const notesOf = state => userData(state, current()).notes || [];
  const unreadCount = state => notesOf(state).filter(note => !note.read).length + incomingRequests(state).length;
  function markNotesRead(state) { for (const note of notesOf(state)) note.read = true; }
  /* A snapshot of every trip's podium, to tell what a like or a veto changed. */
  function podiumSnapshot(state) {
    const snapshot = {};
    for (const trip of userData(state, current()).trips) {
      snapshot[trip.id] = {name: trip.name, categories: Object.fromEntries(["Restaurants", "Attractions", "Stays"].map(category =>
        [category, tripRanking(state, trip, category).podium.map(row => row.item.key)]))};
    }
    return snapshot;
  }
  function podiumChanges(before, after) {
    const messages = [];
    for (const [id, now] of Object.entries(after)) {
      const was = before[id];
      if (!was) continue;
      for (const category of Object.keys(now.categories)) {
        const [oldTop] = was.categories[category];
        const [newTop] = now.categories[category];
        if (newTop && newTop !== oldTop) messages.push(`${now.name}: ${itemFor(newTop).place.name} is the new number 1 for ${categoryLabel(category).toLowerCase()}`);
        else {
          const entered = now.categories[category].filter(key => !was.categories[category].includes(key));
          for (const key of entered) messages.push(`${now.name}: ${itemFor(key).place.name} entered the ${categoryLabel(category).toLowerCase()} podium`);
        }
      }
    }
    return messages;
  }

  /* ---- trips: a group of friends with at least one city ---- */
  const TRIP_NAME_MAX = 40;
  function createTrip(state, {name, cityIds, memberIds}, now = Date.now()) {
    const user = userData(state, current());
    const clean = String(name || "").trim().slice(0, TRIP_NAME_MAX);
    const cities = [...new Set(cityIds || [])].filter(id => reelCities().some(city => city.id === id));
    const members = [...new Set(memberIds || [])].filter(id => user.friends.includes(id));
    if (!clean) return {ok: false, error: "Give the trip a name."};
    if (!cities.length) return {ok: false, error: "Choose at least one city."};
    if (!members.length) return {ok: false, error: "Add at least one friend."};
    const trip = {id: `t${now}`, name: clean, cityIds: cities, memberIds: [current(), ...members], vetoes: {}, added: [], plan: {}, createdAt: now};
    user.trips.unshift(trip);
    return {ok: true, trip};
  }
  /* A place can be added to a trip when the trip includes the place's city. */
  function addToTrip(state, tripId, key) {
    const trip = tripById(state, tripId);
    const item = itemFor(key);
    if (!trip || !item) return {ok: false, error: "Unknown trip or place."};
    if (!trip.cityIds.includes(item.cityId)) return {ok: false, error: "This trip does not include the city."};
    trip.added = trip.added || [];
    if (trip.added.some(entry => entry.key === key)) return {ok: false, error: "Already added."};
    trip.added.push({key, by: current()});
    return {ok: true};
  }
  function removeFromTrip(state, tripId, key) {
    const trip = tripById(state, tripId);
    if (!trip) return false;
    trip.added = (trip.added || []).filter(entry => entry.key !== key);
    return true;
  }
  /* The trip board: four slots that take one place each. */
  const PLAN_SLOTS = [["lunch", "Lunch", "Restaurants"], ["dinner", "Dinner", "Restaurants"], ["activity", "Something to see", "Attractions"], ["stay", "Where to sleep", "Stays"]];
  function setPlan(state, tripId, slot, key) {
    const trip = tripById(state, tripId);
    const def = PLAN_SLOTS.find(([id]) => id === slot);
    if (!trip || !def) return {ok: false, error: "Unknown trip or slot."};
    trip.plan = trip.plan || {};
    if (!key) { delete trip.plan[slot]; return {ok: true}; }
    const item = itemFor(key);
    if (!item || !trip.cityIds.includes(item.cityId) || item.place.category !== def[2]) return {ok: false, error: "This place does not fit the slot."};
    trip.plan[slot] = key;
    return {ok: true};
  }
  /* Deleting and removing: a friend can only be removed when they are in no trip, so first take them out of the trips. */
  function deleteTrip(state, tripId) {
    const user = userData(state, current());
    const index = user.trips.findIndex(trip => trip.id === tripId);
    if (index < 0) return false;
    user.trips.splice(index, 1);
    return true;
  }
  const tripsWithMember = (state, personId) => userData(state, current()).trips.filter(trip => trip.memberIds.includes(personId));
  function removeMember(state, tripId, personId) {
    const trip = tripById(state, tripId);
    if (!trip) return {ok: false, error: "Unknown trip."};
    if (personId === current()) return {ok: false, error: "You cannot remove yourself from your own trip."};
    if (!trip.memberIds.includes(personId)) return {ok: false, error: "This person is not in the trip."};
    trip.memberIds = trip.memberIds.filter(id => id !== personId);
    return {ok: true};
  }
  function removeFriend(state, personId) {
    const user = userData(state, current());
    if (!user.friends.includes(personId)) return {ok: false, error: "This person is not your friend."};
    const trips = tripsWithMember(state, personId);
    if (trips.length) {
      const name = (directory.find(person => person.id === personId) || {name: "This person"}).name.split(" ")[0];
      return {ok: false, trips, error: `${name} is in ${trips.map(trip => trip.name).join(", ")}. Remove them from the trip first.`};
    }
    user.friends = user.friends.filter(id => id !== personId);
    return {ok: true};
  }
  const tripHas = (trip, key) => (trip.added || []).some(entry => entry.key === key);
  const friendsWhoLike = (state, key) => userData(state, current()).friends.filter(id => hasLiked(state, id, key));
  const tripById = (state, id) => userData(state, current()).trips.find(trip => trip.id === id) || null;
  function toggleVeto(state, tripId, key, personId = current()) {
    const trip = tripById(state, tripId);
    if (!trip || !itemFor(key)) return false;
    if (trip.vetoes[key]) { delete trip.vetoes[key]; return false; }
    trip.vetoes[key] = personId;
    return true;
  }

  /*
   * The group ranking. A like counts for a trip as soon as the liked place lies in one of the trip's cities, so
   * nobody has to do anything per group. The place with the most likes of the members comes first. Ties are broken
   * by rating, then by name. Vetoed places are listed apart and never enter the podium.
   */
  function tripRanking(state, trip, category = "all") {
    const pool = catalog.filter(item => trip.cityIds.includes(item.cityId) && matchesCategory(item, category));
    const rows = pool.map(item => {
      const likedBy = trip.memberIds.filter(id => hasLiked(state, id, item.key));
      return {item, likedBy, count: likedBy.length, total: trip.memberIds.length, vetoedBy: trip.vetoes[item.key] || null};
    });
    const order = (a, b) => b.count - a.count || b.item.place.rating - a.item.place.rating || a.item.place.name.localeCompare(b.item.place.name);
    const ranked = rows.filter(row => !row.vetoedBy && row.count > 0).sort(order);
    return {
      podium: ranked.slice(0, 3),
      more: ranked.slice(3),
      vetoed: rows.filter(row => row.vetoedBy).sort(order)
    };
  }
  /* How many of the trip's places a member has liked: the progress of that person. */
  function tripProgress(state, trip, personId) {
    const pool = catalog.filter(item => trip.cityIds.includes(item.cityId));
    return {liked: pool.filter(item => hasLiked(state, personId, item.key)).length, total: pool.length};
  }

  /* ---- restaurants: a place joins the platform with at least one short video ---- */
  function submitRestaurant(state, {name, cityId, cuisine, hasVideo}, now = Date.now()) {
    const clean = String(name || "").trim().slice(0, 60);
    if (!clean) return {ok: false, error: "Enter the name of your restaurant."};
    if (!cityId) return {ok: false, error: "Choose the city of your restaurant."};
    if (!hasVideo) return {ok: false, error: "A video is required. Every restaurant on TripRadar shares at least one short video."};
    const entry = {id: `b${now}`, name: clean, cityId, cuisine: String(cuisine || "").trim().slice(0, 40), at: now, status: "In review"};
    state.business = state.business || [];
    state.business.unshift(entry);
    return {ok: true, entry};
  }

  /* ---- accounts of the mock login ---- */
  function loginAccount(state, email, password) {
    const mail = String(email || "").trim().toLowerCase();
    if (!mail || !String(password || "").length) return {ok: false, error: "Enter your email and password."};
    if (mail === "tom@tripradar.app") return {ok: true, userId: ME};
    const account = Object.entries(state.accounts).find(([, data]) => data.email === mail);
    if (account) return {ok: true, userId: account[0]};
    return {ok: false, error: "No account with this email. Create one instead."};
  }
  function registerAccount(state, {name, email, password}) {
    const clean = String(name || "").trim().slice(0, 40);
    const mail = String(email || "").trim().toLowerCase();
    if (!clean) return {ok: false, error: "Enter your name."};
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return {ok: false, error: "Enter a valid email."};
    if (String(password || "").length < 6) return {ok: false, error: "Use at least 6 characters."};
    if (mail === "tom@tripradar.app" || Object.values(state.accounts).some(data => data.email === mail)) return {ok: false, error: "This email is already registered."};
    const id = `u${hash(mail).toString(36)}`;
    state.accounts[id] = {name: clean, email: mail, handle: clean.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "") || "traveller", hue: hash(mail) % 360};
    state.users[id] = blankUser(id);
    return {ok: true, userId: id};
  }
  const initials = name => String(name).split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0].toUpperCase()).join("");
  function timeAgo(review, now = Date.now()) {
    const days = review.at ? Math.max(0, Math.floor((now - review.at) / 86400000)) : review.daysAgo;
    if (days < 1) return "today";
    if (days === 1) return "1 day ago";
    if (days < 30) return `${days} days ago`;
    const months = Math.floor(days / 30);
    return months === 1 ? "1 month ago" : `${months} months ago`;
  }

  return {ME, current, setCurrent, ACCEPT_AFTER_MS, CATEGORIES, categoryLabel, directory, START_FRIENDS, catalog, reelCities, itemFor, reelFeed,
    seededLikes, createState, parseState, userData, likesOf, hasLiked, toggleLike, likeCount, formatCount,
    seededReviews, reviewsFor, verifiedAt, markVerified, addReview,
    personById, isFriend, findPeople, requestFriend, resolveRequests,
    TASTES, tasteTags, tasteMatches, tasteScore, notify, notesOf, unreadCount, markNotesRead, podiumSnapshot, podiumChanges, incomingRequests, answerIncoming, PLAN_SLOTS, setPlan, submitRestaurant,
    createTrip, tripById, deleteTrip, tripsWithMember, removeMember, removeFriend, addToTrip, removeFromTrip, tripHas, friendsWhoLike, toggleVeto, tripRanking, tripProgress, TRIP_NAME_MAX,
    loginAccount, registerAccount, initials, timeAgo};
})();

if (typeof module !== "undefined" && module.exports) module.exports = TripRadarSocial;
