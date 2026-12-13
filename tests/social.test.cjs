"use strict";
const {test} = require("node:test");
const assert = require("node:assert/strict");
const Social = require("../social.js");
const Places = require("../places.js");
const fs = require("node:fs");
const path = require("node:path");

const fresh = () => { Social.setCurrent(Social.ME); return Social.createState(); };

test("every place of the four curated guides has a reel and the video file exists", () => {
  assert.equal(Social.catalog.length, 35);
  for (const item of Social.catalog) {
    assert.ok(fs.existsSync(path.join(__dirname, "..", item.video)), item.video);
    assert.ok(fs.existsSync(path.join(__dirname, "..", item.poster)), item.poster);
  }
  assert.deepEqual(Social.reelCities().map(city => city.id), ["barcelona", "lisbon", "madrid", "mannheim"]);
});

test("the reel feed needs a city and respects range and category", () => {
  assert.deepEqual(Social.reelFeed({cityIds: []}), []);
  const restaurants = Social.reelFeed({cityIds: ["barcelona"], radiusKm: 10, category: "Restaurants"}).map(item => item.place.name).sort();
  assert.deepEqual(restaurants, ["Market Kitchen", "Olive Table"]); // the AC-01 boundary: 9,999 m and 10,000 m are in range
  const wider = Social.reelFeed({cityIds: ["barcelona"], radiusKm: 20, category: "Restaurants"});
  assert.equal(wider.length, 4);
  assert.equal(Social.reelFeed({cityIds: ["barcelona"], radiusKm: null, category: "all"}).length, 9);
  assert.equal(Social.reelFeed({cityIds: ["barcelona"], radiusKm: 5, category: "Restaurants"}).length, 0);
  const stays = Social.reelFeed({cityIds: ["barcelona", "lisbon"], category: "Stays"});
  assert.ok(stays.length > 0 && stays.every(item => item.place.category === "Stays"));
});

test("the feed order is steady for a viewer and differs between viewers", () => {
  const a = Social.reelFeed({cityIds: ["mannheim"], viewer: "tom"}).map(item => item.key);
  assert.deepEqual(a, Social.reelFeed({cityIds: ["mannheim"], viewer: "tom"}).map(item => item.key));
  assert.notDeepEqual(a, Social.reelFeed({cityIds: ["mannheim"], viewer: "mia"}).map(item => item.key));
});

test("a like can be given and taken back and is counted for the viewer", () => {
  const state = fresh();
  const key = "barcelona/olive";
  const before = Social.hasLiked(state, "tom", key);
  const count = Social.likeCount(state, key);
  assert.equal(Social.toggleLike(state, "tom", key), !before);
  assert.equal(Social.hasLiked(state, "tom", key), !before);
  assert.equal(Social.likeCount(state, key), count + (before ? -1 : 1));
  assert.equal(Social.toggleLike(state, "tom", key), before);
  assert.equal(Social.toggleLike(state, "tom", "nowhere/none"), false);
  assert.equal(Social.formatCount(999), "999");
  assert.equal(Social.formatCount(1250), "1.2k");
  assert.equal(Social.formatCount(3400), "3.4k");
});

test("friends' likes are fixed and are not the same for everyone", () => {
  assert.deepEqual(Social.seededLikes("mia"), Social.seededLikes("mia"));
  assert.notDeepEqual(Social.seededLikes("mia"), Social.seededLikes("jonas"));
  assert.deepEqual(Social.seededLikes("nobody"), []);
});

test("a review is possible only after the visit is verified", () => {
  const state = fresh();
  const key = "barcelona/market";
  assert.equal(Social.verifiedAt(state, "tom", key), false);
  assert.equal(Social.addReview(state, "tom", key, 5, "Great").ok, false);
  Social.markVerified(state, "tom", key);
  assert.equal(Social.addReview(state, "tom", key, 0, "Great").ok, false);
  assert.equal(Social.addReview(state, "tom", key, 5, "   ").ok, false);
  const before = Social.reviewsFor(state, key).length;
  const result = Social.addReview(state, "tom", key, 4, "Great tapas", 1_700_000_000_000);
  assert.ok(result.ok);
  assert.equal(Social.reviewsFor(state, key).length, before + 1);
  assert.equal(Social.reviewsFor(state, key)[0].text, "Great tapas");
  assert.equal(Social.verifiedAt(state, "tom", "barcelona/olive"), false, "the verification is per place");
});

test("the people's reviews are complete and steady", () => {
  for (const item of Social.catalog) {
    const reviews = Social.seededReviews(item.key);
    assert.ok(reviews.length >= 2 && reviews.length <= 3, item.key);
    for (const review of reviews) {
      assert.ok(review.text && review.stars >= 3 && review.stars <= 5 && review.daysAgo >= 2, item.key);
      assert.ok(Social.directory.some(person => person.id === review.userId));
    }
    assert.deepEqual(reviews, Social.seededReviews(item.key));
  }
});

test("a friend request is accepted after ten seconds and never before", () => {
  const state = fresh();
  const start = 1_000_000;
  assert.equal(Social.isFriend(state, "noah"), false);
  assert.ok(Social.requestFriend(state, "noah", start).ok);
  assert.equal(Social.requestFriend(state, "noah", start).ok, false, "a second request is refused");
  assert.deepEqual(Social.resolveRequests(state, start + 9_999), []);
  assert.equal(Social.isFriend(state, "noah"), false);
  assert.deepEqual(Social.resolveRequests(state, start + 10_000), ["noah"]);
  assert.equal(Social.isFriend(state, "noah"), true);
  assert.equal(Social.requestFriend(state, "noah", start + 20_000).ok, false, "already friends");
  assert.equal(Social.requestFriend(state, "tom").ok, false, "not yourself");
  assert.equal(Social.requestFriend(state, "stranger").ok, false);
  assert.deepEqual(Social.resolveRequests(state, start + 30_000), []);
});

test("people are found by name or username, without capitals and with an @", () => {
  const state = fresh();
  assert.deepEqual(Social.findPeople(state, "KELL").map(person => person.id), ["mia"]);
  assert.deepEqual(Social.findPeople(state, "@sofiarossi").map(person => person.id), ["sofia"]);
  assert.deepEqual(Social.findPeople(state, ""), []);
  assert.ok(!Social.findPeople(state, "tom").some(person => person.id === "tom"), "not yourself");
});

test("a trip needs a name, a city and at least one friend, and takes friends only", () => {
  const state = fresh();
  assert.equal(Social.createTrip(state, {name: " ", cityIds: ["barcelona"], memberIds: ["mia"]}).ok, false);
  assert.equal(Social.createTrip(state, {name: "A", cityIds: [], memberIds: ["mia"]}).ok, false);
  assert.equal(Social.createTrip(state, {name: "A", cityIds: ["paris"], memberIds: ["mia"]}).ok, false, "only cities with reels");
  assert.equal(Social.createTrip(state, {name: "A", cityIds: ["barcelona"], memberIds: []}).ok, false);
  assert.equal(Social.createTrip(state, {name: "A", cityIds: ["barcelona"], memberIds: ["noah"]}).ok, false, "noah is not a friend yet");
  const made = Social.createTrip(state, {name: "x".repeat(60), cityIds: ["barcelona", "barcelona"], memberIds: ["mia", "mia", "jonas"]});
  assert.ok(made.ok);
  assert.equal(made.trip.name.length, Social.TRIP_NAME_MAX);
  assert.deepEqual(made.trip.cityIds, ["barcelona"]);
  assert.deepEqual(made.trip.memberIds, ["tom", "mia", "jonas"]);
});

test("the group ranking counts likes of the members in the trip's cities only", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Spain", cityIds: ["barcelona", "madrid"], memberIds: ["mia", "jonas", "lena"]}).trip;
  const keys = rows => rows.map(row => row.item.key);
  const all = Social.tripRanking(state, trip, "all");
  const shown = [...all.podium, ...all.more];
  assert.ok(shown.every(row => trip.cityIds.includes(row.item.cityId)), "no place of another city");
  for (const row of shown) {
    assert.equal(row.count, trip.memberIds.filter(id => Social.hasLiked(state, id, row.item.key)).length);
    assert.equal(row.total, 4);
  }
  const counts = shown.map(row => row.count);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a), "the most likes come first");
  assert.ok(all.podium.length <= 3);
  assert.deepEqual(keys(all.podium), keys(shown).slice(0, 3));
  const stays = Social.tripRanking(state, trip, "Stays");
  assert.ok([...stays.podium, ...stays.more].every(row => row.item.place.category === "Stays"));
});

test("a like in a trip's city counts for the trip without anything else", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Trip", cityIds: ["lisbon"], memberIds: ["mia"]}).trip;
  const before = Social.tripRanking(state, trip, "all");
  const target = Social.catalog.find(item => item.cityId === "lisbon" && !Social.hasLiked(state, "tom", item.key) && !Social.hasLiked(state, "mia", item.key));
  assert.ok(target, "a place that neither of them likes");
  assert.ok(![...before.podium, ...before.more].some(row => row.item.key === target.key));
  Social.toggleLike(state, "tom", target.key);
  const after = Social.tripRanking(state, trip, "all");
  const row = [...after.podium, ...after.more].find(entry => entry.item.key === target.key);
  assert.ok(row && row.count === 1 && row.likedBy[0] === "tom");
  assert.equal(Social.tripProgress(state, trip, "tom").total, Social.catalog.filter(item => item.cityId === "lisbon").length);
});

test("a veto takes a place off the podium and can be undone", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Trip", cityIds: ["barcelona", "madrid"], memberIds: ["mia", "jonas", "lena"]}).trip;
  const top = Social.tripRanking(state, trip, "Restaurants").podium[0];
  assert.equal(Social.toggleVeto(state, trip.id, top.item.key, "mia"), true);
  const after = Social.tripRanking(state, trip, "Restaurants");
  assert.ok(!after.podium.some(row => row.item.key === top.item.key));
  assert.ok(!after.more.some(row => row.item.key === top.item.key));
  assert.equal(after.vetoed[0].item.key, top.item.key);
  assert.equal(after.vetoed[0].vetoedBy, "mia");
  assert.equal(Social.toggleVeto(state, trip.id, top.item.key), false);
  assert.equal(Social.tripRanking(state, trip, "Restaurants").podium[0].item.key, top.item.key);
});

test("ties in the ranking are broken by rating and then by name", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Trip", cityIds: ["mannheim"], memberIds: ["mia"]}).trip;
  const rows = Social.tripRanking(state, trip, "all");
  const list = [...rows.podium, ...rows.more];
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]];
    if (a.count === b.count) {
      assert.ok(a.item.place.rating > b.item.place.rating || (a.item.place.rating === b.item.place.rating && a.item.place.name.localeCompare(b.item.place.name) <= 0));
    }
  }
});

test("login accepts the test account and registered accounts, and registration is checked", () => {
  const state = fresh();
  assert.deepEqual(Social.loginAccount(state, "TOM@tripradar.app ", "x"), {ok: true, userId: "tom"});
  assert.equal(Social.loginAccount(state, "tom@tripradar.app", "").ok, false);
  assert.equal(Social.loginAccount(state, "", "x").ok, false);
  assert.equal(Social.loginAccount(state, "nobody@example.com", "secret1").ok, false);
  assert.equal(Social.registerAccount(state, {name: "", email: "a@b.de", password: "abcdef"}).ok, false);
  assert.equal(Social.registerAccount(state, {name: "Eva", email: "not-an-email", password: "abcdef"}).ok, false);
  assert.equal(Social.registerAccount(state, {name: "Eva", email: "eva@example.com", password: "abc"}).ok, false);
  assert.equal(Social.registerAccount(state, {name: "Eva", email: "tom@tripradar.app", password: "abcdef"}).ok, false);
  const made = Social.registerAccount(state, {name: "Eva Muster", email: "Eva@Example.com", password: "abcdef"});
  assert.ok(made.ok);
  assert.equal(Social.registerAccount(state, {name: "Eva", email: "eva@example.com", password: "abcdef"}).ok, false, "email used twice");
  assert.deepEqual(Social.loginAccount(state, "eva@example.com", "anything"), {ok: true, userId: made.userId});
  assert.equal(Social.personById(state, made.userId).name, "Eva Muster");
  assert.equal(Social.initials("Eva Muster"), "EM");
});

test("a new account starts empty and its data is kept apart from the others", () => {
  const state = fresh();
  const made = Social.registerAccount(state, {name: "Eva Muster", email: "eva@example.com", password: "abcdef"});
  Social.setCurrent(made.userId);
  try {
    assert.deepEqual(Social.userData(state, made.userId).friends, []);
    assert.deepEqual(Social.likesOf(state, made.userId), []);
    assert.equal(Social.requestFriend(state, "mia", 0).ok, true);
    assert.deepEqual(Social.resolveRequests(state, 10_000), ["mia"]);
    assert.deepEqual(Social.userData(state, "tom").friends, Social.START_FRIENDS, "Tom's friends are unchanged");
    Social.toggleLike(state, made.userId, "barcelona/olive");
    assert.ok(Social.hasLiked(state, made.userId, "barcelona/olive"));
  } finally { Social.setCurrent(Social.ME); }
});

test("the state survives being saved and loaded, and broken text falls back to a fresh state", () => {
  const state = fresh();
  Social.toggleLike(state, "tom", "madrid/plaza-oven");
  Social.createTrip(state, {name: "Saved", cityIds: ["madrid"], memberIds: ["mia"]});
  const back = Social.parseState(JSON.stringify(state));
  assert.deepEqual(back.users.tom.likes, state.users.tom.likes);
  assert.equal(back.users.tom.trips[0].name, "Saved");
  for (const text of [null, "", "{", "[]", '{"version":2}', '{"version":1}']) {
    assert.equal(Social.parseState(text).version, 1);
    assert.deepEqual(Object.keys(Social.parseState(text).users), ["tom"]);
  }
});

test("times are written in plain words", () => {
  assert.equal(Social.timeAgo({daysAgo: 0}), "today");
  assert.equal(Social.timeAgo({daysAgo: 1}), "1 day ago");
  assert.equal(Social.timeAgo({daysAgo: 12}), "12 days ago");
  assert.equal(Social.timeAgo({daysAgo: 45}), "1 month ago");
  assert.equal(Social.timeAgo({daysAgo: 95}), "3 months ago");
  assert.equal(Social.timeAgo({at: 1_000, daysAgo: 99}, 1_000), "today");
});

test("the distance rule of the guides is unchanged for the reel range", () => {
  const boundary = Social.reelFeed({cityIds: ["barcelona"], radiusKm: 10, category: "Restaurants"}).map(item => Places.distance(item.place)).sort((a, b) => a - b);
  assert.deepEqual(boundary.map(Math.round), [9999, 10000]);
});

test("any place of any guide can be liked and found again, also in generated cities", () => {
  const state = fresh();
  const generated = Social.itemFor("paris-fr/corner-cafe");
  assert.ok(generated && generated.video === null && generated.place.name);
  assert.equal(Social.itemFor("paris-fr/nothing"), null);
  assert.equal(Social.itemFor("nowhere/none"), null);
  assert.equal(Social.toggleLike(state, "tom", "paris-fr/corner-cafe"), true);
  assert.ok(Social.hasLiked(state, "tom", "paris-fr/corner-cafe"));
  assert.equal(Social.itemFor("barcelona/olive").video, "assets/reels/barcelona-olive.mp4");
});

test("the feed can be narrowed to minutes on foot and to places that are open on arrival", () => {
  const walkable = Social.reelFeed({cityIds: ["mannheim"], minutes: 15});
  const expected = Social.catalog.filter(item => item.cityId === "mannheim" && Places.walkingMinutes(item.place) <= 15);
  assert.equal(walkable.length, expected.length);
  assert.equal(walkable.length, 4);
  assert.ok(walkable.every(item => Places.walkingMinutes(item.place) <= 15));
  const noon = Social.reelFeed({cityIds: ["mannheim"], openOnly: true, leave: 12 * 60});
  const all = Social.reelFeed({cityIds: ["mannheim"]});
  assert.ok(noon.length > 0 && noon.length <= all.length);
  assert.ok(noon.every(item => ["open", "closing"].includes(Places.placeStatus(item.place, 12 * 60).state)));
  assert.equal(Social.reelFeed({cityIds: ["mannheim"], openOnly: true, leave: null}).length, all.length, "without a time nothing is filtered");
});

test("the person's taste moves matching places to the front of the feed and keeps the rest", () => {
  const plain = Social.reelFeed({cityIds: ["barcelona"], viewer: "tom"});
  const tasteful = Social.reelFeed({cityIds: ["barcelona"], viewer: "tom", tastes: ["markets"]});
  assert.equal(tasteful.length, plain.length);
  assert.deepEqual([...tasteful.map(item => item.key)].sort(), [...plain.map(item => item.key)].sort());
  assert.equal(tasteful[0].key, "barcelona/market");
  assert.deepEqual(Social.tasteMatches(Social.itemFor("barcelona/market"), ["markets", "views"]), ["markets"]);
  assert.ok(Social.tasteTags(Social.itemFor("barcelona/mosaic")).includes("views"));
  assert.ok(Social.tasteTags(Social.itemFor("barcelona/hilltop")).includes("fine"));
  assert.deepEqual(plain.map(item => item.key), Social.reelFeed({cityIds: ["barcelona"], viewer: "tom", tastes: []}).map(item => item.key));
});

test("a place is added to a trip only when the trip has the city, and only once", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Trip", cityIds: ["barcelona"], memberIds: ["mia"]}).trip;
  assert.ok(Social.addToTrip(state, trip.id, "barcelona/olive").ok);
  assert.equal(Social.addToTrip(state, trip.id, "barcelona/olive").ok, false);
  assert.equal(Social.addToTrip(state, trip.id, "madrid/plaza-oven").ok, false);
  assert.equal(Social.addToTrip(state, trip.id, "nowhere/none").ok, false);
  assert.ok(Social.tripHas(trip, "barcelona/olive"));
  Social.removeFromTrip(state, trip.id, "barcelona/olive");
  assert.ok(!Social.tripHas(trip, "barcelona/olive"));
  assert.deepEqual(Social.friendsWhoLike(state, "barcelona/olive"), ["lena"]);
});

test("the trip board takes one fitting place per slot and can be cleared", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Trip", cityIds: ["barcelona"], memberIds: ["mia"]}).trip;
  assert.deepEqual(Social.PLAN_SLOTS.map(slot => slot[0]), ["lunch", "dinner", "activity", "stay"]);
  assert.ok(Social.setPlan(state, trip.id, "lunch", "barcelona/olive").ok);
  assert.equal(Social.setPlan(state, trip.id, "lunch", "barcelona/mosaic").ok, false, "an attraction does not fit lunch");
  assert.equal(Social.setPlan(state, trip.id, "lunch", "madrid/plaza-oven").ok, false, "another city");
  assert.equal(Social.setPlan(state, trip.id, "brunch", "barcelona/olive").ok, false);
  assert.ok(Social.setPlan(state, trip.id, "stay", "barcelona/linen").ok);
  assert.equal(trip.plan.lunch, "barcelona/olive");
  assert.ok(Social.setPlan(state, trip.id, "lunch", null).ok);
  assert.equal(trip.plan.lunch, undefined);
});

test("the bell holds friend requests and podium changes, never likes", () => {
  const state = fresh();
  assert.deepEqual(Social.incomingRequests(state), ["sofia"]);
  assert.equal(Social.unreadCount(state), 1);
  assert.equal(Social.answerIncoming(state, "sofia", true), true);
  assert.ok(Social.isFriend(state, "sofia"));
  assert.equal(Social.answerIncoming(state, "sofia", true), false, "answered once");
  assert.equal(Social.unreadCount(state), 0);
  const trip = Social.createTrip(state, {name: "Lisbon days", cityIds: ["lisbon"], memberIds: ["mia"]}).trip;
  const before = Social.podiumSnapshot(state);
  Social.toggleLike(state, "tom", "barcelona/olive");
  assert.deepEqual(Social.podiumChanges(before, Social.podiumSnapshot(state)), [], "a like outside the trip changes nothing");
  const target = "lisbon/loft-do-sol";
  assert.ok(!Social.hasLiked(state, "tom", target) && !Social.hasLiked(state, "mia", target));
  const middle = Social.podiumSnapshot(state);
  Social.toggleLike(state, "tom", target);
  const messages = Social.podiumChanges(middle, Social.podiumSnapshot(state));
  assert.deepEqual(messages, [`${trip.name}: ${Social.itemFor(target).place.name} entered the hotels podium`]);
  Social.notify(state, messages[0], 5);
  assert.equal(Social.unreadCount(state), 1);
  Social.markNotesRead(state);
  assert.equal(Social.unreadCount(state), 0);
  const declined = Social.parseState(JSON.stringify(state));
  assert.deepEqual(Social.incomingRequests(declined), []);
});

test("a friend request that is accepted leaves a note in the bell", () => {
  const state = fresh();
  Social.requestFriend(state, "noah", 0);
  Social.resolveRequests(state, 10_000);
  assert.equal(Social.notesOf(state)[0].text, "Noah Braun accepted your friend request");
});

test("a restaurant can join only with a name, a city and a video", () => {
  const state = fresh();
  assert.equal(Social.submitRestaurant(state, {name: "", cityId: "barcelona", hasVideo: true}).ok, false);
  assert.equal(Social.submitRestaurant(state, {name: "Casa Rosa", cityId: "", hasVideo: true}).ok, false);
  const refused = Social.submitRestaurant(state, {name: "Casa Rosa", cityId: "barcelona", hasVideo: false});
  assert.equal(refused.ok, false);
  assert.match(refused.error, /video is required/);
  assert.equal((state.business || []).length, 0);
  const made = Social.submitRestaurant(state, {name: " Casa Rosa ", cityId: "barcelona", cuisine: "Tapas", hasVideo: true}, 1);
  assert.ok(made.ok);
  assert.deepEqual([state.business[0].name, state.business[0].status], ["Casa Rosa", "In review"]);
});

test("a state saved before the bell existed gets the new fields", () => {
  const old = JSON.stringify({version: 1, users: {tom: {likes: [], friends: ["mia"], requests: {}, trips: [], verified: {}, settings: {}}}});
  const state = Social.parseState(old);
  assert.deepEqual(state.users.tom.incoming, ["sofia"]);
  assert.deepEqual(state.users.tom.notes, []);
  const already = Social.parseState(JSON.stringify({version: 1, users: {tom: {likes: [], friends: ["mia", "sofia"], requests: {}, trips: [], verified: {}, settings: {}}}}));
  assert.deepEqual(already.users.tom.incoming, [], "a friend does not ask again");
});

test("a trip can be deleted and a member can be taken out, but not yourself", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Trip", cityIds: ["barcelona"], memberIds: ["mia", "jonas"]}).trip;
  assert.equal(Social.removeMember(state, trip.id, "tom").ok, false);
  assert.equal(Social.removeMember(state, trip.id, "lena").ok, false, "not in the trip");
  assert.ok(Social.removeMember(state, trip.id, "mia").ok);
  assert.deepEqual(trip.memberIds, ["tom", "jonas"]);
  assert.equal(Social.tripRanking(state, trip, "all").podium[0].total, 2);
  assert.equal(Social.deleteTrip(state, trip.id), true);
  assert.equal(Social.tripById(state, trip.id), null);
  assert.equal(Social.deleteTrip(state, trip.id), false);
});

test("a friend can only be removed when they are in no trip", () => {
  const state = fresh();
  const trip = Social.createTrip(state, {name: "Spain", cityIds: ["barcelona"], memberIds: ["mia"]}).trip;
  const blocked = Social.removeFriend(state, "mia");
  assert.equal(blocked.ok, false);
  assert.equal(blocked.error, "Mia is in Spain. Remove them from the trip first.");
  assert.ok(Social.isFriend(state, "mia"));
  Social.removeMember(state, trip.id, "mia");
  assert.ok(Social.removeFriend(state, "mia").ok);
  assert.ok(!Social.isFriend(state, "mia"));
  assert.equal(Social.removeFriend(state, "mia").ok, false, "already removed");
  assert.equal(Social.createTrip(state, {name: "Again", cityIds: ["barcelona"], memberIds: ["mia"]}).ok, false, "no longer a friend");
  assert.ok(Social.removeFriend(state, "jonas").ok, "a friend in no trip can go");
});
