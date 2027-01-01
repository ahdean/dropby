/**
 * Upcoming events from Ticketmaster and SeatGeek (src/lib/events-search.ts).
 * The sample answers follow each service's documented format.
 */
import { describe, expect, it } from "vitest";
import {
  webUrl,
  categoryFromTitle,
  dayPath,
  decodeEntities,
  eventIcon,
  mergeEvents,
  nearSanFrancisco,
  neverSuggested,
  parseDoTheBayDay,
  parseFuncheapDay,
  parseSeatGeek,
  parseTicketmaster,
  seatgeekUrl,
  ticketmasterUrl,
  withinReach,
} from "@/lib/events-search";

const NEAR = { lat: 37.7599, lng: -122.4148 };

const TICKETMASTER = {
  _embedded: {
    events: [
      {
        id: "vvG1",
        name: "Golden State Warriors vs. Los Angeles Lakers",
        url: "https://www.ticketmaster.com/event/vvG1",
        dates: { start: { localDate: "2026-12-04", localTime: "19:30:00", dateTime: "2026-12-05T03:30:00Z", timeTBA: false }, status: { code: "onsale" } },
        classifications: [{ segment: { name: "Sports" }, genre: { name: "Basketball" } }],
        _embedded: {
          venues: [{ name: "Chase Center", address: { line1: "1 Warriors Way" }, city: { name: "San Francisco" }, location: { latitude: "37.768", longitude: "-122.3877" } }],
        },
      },
      {
        id: "vvG2",
        name: "Cancelled Show",
        url: "https://www.ticketmaster.com/event/vvG2",
        dates: { start: { dateTime: "2026-12-06T04:00:00Z" }, status: { code: "cancelled" } },
      },
      {
        id: "vvG3",
        name: "Time to be announced",
        url: "https://www.ticketmaster.com/event/vvG3",
        dates: { start: { localDate: "2026-12-07", timeTBA: true }, status: { code: "onsale" } },
      },
      {
        id: "vvG4",
        name: "Ali Wong",
        url: "https://www.ticketmaster.com/event/vvG4",
        dates: { start: { dateTime: "2026-12-06T04:00:00Z" }, status: { code: "onsale" } },
        classifications: [{ segment: { name: "Arts & Theatre" }, genre: { name: "Comedy" } }],
        _embedded: { venues: [{ name: "Davies Symphony Hall" }] },
      },
      {
        id: "vvG5",
        name: "Some Band",
        url: "https://www.ticketmaster.com/event/vvG5",
        dates: { start: { dateTime: "2026-12-03T05:00:00Z" }, status: { code: "onsale" } },
        classifications: [{ segment: { name: "Music" }, genre: { name: "Undefined" } }],
      },
    ],
  },
};

const SEATGEEK = {
  events: [
    {
      id: 6123,
      title: "Warriors vs. Lakers",
      url: "https://seatgeek.com/warriors-tickets/6123",
      datetime_utc: "2026-12-05T03:30:00",
      time_tbd: false,
      datetime_tbd: false,
      type: "nba",
      venue: { name: "Chase Center", address: "1 Warriors Way", city: "San Francisco", location: { lat: 37.768, lon: -122.3877 } },
    },
    {
      id: 6124,
      title: "Indie Night",
      url: "https://seatgeek.com/indie-night/6124",
      datetime_utc: "2026-12-02T04:00:00",
      type: "concert",
      venue: { name: "The Chapel", address: "777 Valencia St", city: "San Francisco", location: { lat: 37.7605, lon: -122.4214 } },
    },
    { id: 6125, title: "TBD", url: "https://seatgeek.com/x/6125", datetime_utc: "2026-12-09T03:30:00", time_tbd: true },
  ],
};

describe("asking the events services", () => {
  it("searches near home, between two times, soonest first", () => {
    const tm = new URL(ticketmasterUrl("https://app.ticketmaster.com", "KEY", NEAR, "2026-11-28T15:12:45.678Z", "2026-12-12T15:12:45.678Z"));
    expect(tm.pathname).toBe("/discovery/v2/events.json");
    expect(Object.fromEntries(tm.searchParams)).toMatchObject({
      apikey: "KEY",
      latlong: "37.7599,-122.4148",
      radius: "15",
      unit: "miles",
      startDateTime: "2026-11-28T15:12:45Z",
      endDateTime: "2026-12-12T15:12:45Z",
      sort: "date,asc",
    });
    const sg = new URL(seatgeekUrl("https://api.seatgeek.com", "ID", NEAR, "2026-11-28T15:12:45.678Z", "2026-12-12T15:12:45Z"));
    expect(sg.pathname).toBe("/2/events");
    expect(Object.fromEntries(sg.searchParams)).toMatchObject({
      client_id: "ID",
      lat: "37.7599",
      lon: "-122.4148",
      range: "15mi",
      "datetime_utc.gte": "2026-11-28T15:12:45",
      "datetime_utc.lte": "2026-12-12T15:12:45",
      sort: "datetime_utc.asc",
    });
  });
});

describe("reading the answers", () => {
  it("Ticketmaster: events with a set time that aren't cancelled", () => {
    const events = parseTicketmaster(TICKETMASTER);
    expect(events.map((e) => e.title)).toEqual(["Golden State Warriors vs. Los Angeles Lakers", "Ali Wong", "Some Band"]);
    expect(events[0]).toEqual({
      id: "tm:vvG1",
      source: "ticketmaster",
      title: "Golden State Warriors vs. Los Angeles Lakers",
      startIso: "2026-12-05T03:30:00.000Z",
      venue: "Chase Center",
      address: "1 Warriors Way, San Francisco",
      location: { lat: 37.768, lng: -122.3877 },
      url: "https://www.ticketmaster.com/event/vvG1",
      category: "Basketball",
    });
    expect(events[1]).toMatchObject({ category: "Comedy", address: null, location: null });
    expect(events[2].category).toBe("Concert");
    expect(parseTicketmaster({})).toEqual([]);
    expect(parseTicketmaster(null)).toEqual([]);
  });

  it("SeatGeek: times are UTC without a Z; to-be-decided times are left out", () => {
    const events = parseSeatGeek(SEATGEEK);
    expect(events.map((e) => e.id)).toEqual(["sg:6123", "sg:6124"]);
    expect(events[0]).toMatchObject({ startIso: "2026-12-05T03:30:00.000Z", venue: "Chase Center", category: "Basketball", location: { lat: 37.768, lng: -122.3877 } });
    expect(events[1]).toMatchObject({ category: "Concert", address: "777 Valencia St, San Francisco" });
    expect(parseSeatGeek({ events: "nope" })).toEqual([]);
  });

  it("merges both, in date order, keeping a show listed twice once", () => {
    const merged = mergeEvents(parseTicketmaster(TICKETMASTER), parseSeatGeek(SEATGEEK));
    expect(merged.map((e) => e.title)).toEqual([
      "Indie Night",
      "Some Band",
      "Golden State Warriors vs. Los Angeles Lakers",
      "Warriors vs. Lakers",
      "Ali Wong",
    ]);
    // Same name and hour from both services: one.
    const twice = mergeEvents(parseSeatGeek(SEATGEEK), parseSeatGeek(SEATGEEK));
    expect(twice).toHaveLength(2);
  });

  it("picks an icon from the kind of event", () => {
    expect(eventIcon("Basketball")).toBe("🏟️");
    expect(eventIcon("Nba")).toBe("🏟️");
    expect(eventIcon("Comedy")).toBe("🎭");
    expect(eventIcon("Concert")).toBe("🎸");
    expect(eventIcon(null)).toBe("🎟️");
  });
});

describe("local San Francisco calendars", () => {
  const FUNCHEAP_DAY = `<html><head>
<script type="application/ld+json" class="yoast-schema-graph">{"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","name":"Dec 5"}]}</script>
<script type="application/ld+json">[
 {"@context":"http://schema.org","@type":"Event","name":"&#8220;Free&#8221; Comedy Night &#038; Friends (SF)","startDate":"2026-12-05T19:00:00-08:00","url":"https://sf.funcheap.com/free-comedy/","location":{"@type":"Place","name":"The Lost Church","address":"988 Columbus Ave, San Francisco, CA"},"offers":{"price":0},"eventStatus":"https://schema.org/EventScheduled"},
 {"@context":"http://schema.org","@type":"Event","name":"Baroque Concert","startDate":"2026-12-05T14:30:00-08:00","url":"https://sf.funcheap.com/baroque/","location":{"@type":"Place","name":"First Church","address":"2345 Channing Way, Berkeley, CA"},"offers":{"price":"40.00"}},
 {"@context":"http://schema.org","@type":"Event","name":"Science Lights","startDate":"2026-12-05T09:30:00-08:00","url":"https://sf.funcheap.com/lights/","location":{"@type":"Place","name":"Museum","address":"1651 Coyote Point Dr. San Mateo, CA"},"offers":{"price":29}},
 {"@context":"http://schema.org","@type":"Event","name":"Called off","startDate":"2026-12-05T20:00:00-08:00","url":"https://sf.funcheap.com/off/","eventStatus":"https://schema.org/EventCancelled"},
 {"@context":"http://schema.org","@type":"Event","name":"Pop-up (SF)","startDate":"2026-12-05T09:00:00-08:00","url":"https://sf.funcheap.com/popup/","offers":{"price":0}}
]</script>
<script type="application/ld+json">{not json</script>
</head></html>`;

  const DOTHEBAY_DAY = {
    events: [
      {
        id: 1,
        title: "Marc Maron",
        permalink: "/events/2026/12/5/marc-maron-tickets",
        category: "Comedy",
        begin_time: "2026-12-05T18:00:00-06:00",
        tz_adjusted_begin_date: "2026-12-05T18:00:00-08:00",
        begin_date: "2026-12-05",
        is_ongoing: false,
        is_free: false,
        venue: { title: "The Castro", full_address: "429 Castro St, San Francisco, CA, 94114", latitude: 37.762, longitude: -122.4348 },
      },
      {
        id: 2,
        title: "Weekly Comedy in the Attic",
        permalink: "/events/weekly/sat/comedy-in-the-attic",
        category: "Comedy",
        begin_time: "2026-12-05T19:45:00-06:00",
        tz_adjusted_begin_date: "2026-07-11T19:45:00-07:00",
        begin_date: "2026-12-05",
        is_ongoing: false,
        venue: { title: "Mr. Bing's", city: "San Francisco", latitude: 37.797, longitude: -122.4081 },
      },
      {
        id: 3,
        title: "Holiday Lights (all season)",
        permalink: "/events/2026/11/14/lights",
        category: "Arts & Family",
        begin_time: "2026-11-14T16:00:00-06:00",
        tz_adjusted_begin_date: "2026-11-14T16:00:00-08:00",
        begin_date: "2026-11-14",
        is_ongoing: true,
        venue: { title: "Garden", city: "Woodside" },
      },
      {
        id: 4,
        title: "Big Show",
        permalink: "/events/2026/12/5/big-show",
        category: "Music",
        begin_time: "2026-12-05T18:30:00-06:00",
        begin_date: "2026-12-05",
        is_ongoing: false,
        is_free: true,
        venue: { title: "Golden 1 Center", city: "Sacramento", latitude: 38.5802, longitude: -121.4997 },
      },
    ],
  };

  it("reads Funcheap's day page: each event's time, place and price, leaving out cancelled ones", () => {
    const events = parseFuncheapDay(FUNCHEAP_DAY);
    expect(events.map((e) => e.title)).toEqual(["“Free” Comedy Night & Friends (SF)", "Baroque Concert", "Science Lights", "Pop-up (SF)"]);
    expect(events[0]).toEqual({
      id: "fc:https://sf.funcheap.com/free-comedy/",
      source: "funcheap",
      title: "“Free” Comedy Night & Friends (SF)",
      startIso: "2026-12-06T03:00:00.000Z",
      venue: "The Lost Church",
      address: "988 Columbus Ave, San Francisco, CA",
      location: null,
      url: "https://sf.funcheap.com/free-comedy/",
      category: "Comedy",
      price: "Free",
    });
    expect(events[1]).toMatchObject({ price: "$40", category: "Concert" });
    expect(categoryFromTitle("Pumpkin carving")).toBeNull();
    expect(categoryFromTitle("Sunset Holiday Mercantile: 100+ Makers")).toBe("Market");
    expect(eventIcon("Market")).toBe("🛍️");
    expect(parseFuncheapDay("<html></html>")).toEqual([]);
  });

  it("reads DoTheBay's day JSON in San Francisco time, including weekly events, but not season-long ones", () => {
    const events = parseDoTheBayDay(DOTHEBAY_DAY, "2026-12-05");
    expect(events.map((e) => e.title)).toEqual(["Marc Maron", "Weekly Comedy in the Attic", "Big Show"]);
    expect(events[0]).toEqual({
      id: "dtb:1",
      source: "dothebay",
      title: "Marc Maron",
      startIso: "2026-12-06T02:00:00.000Z",
      venue: "The Castro",
      address: "429 Castro St, San Francisco, CA, 94114",
      location: { lat: 37.762, lng: -122.4348 },
      url: "https://dothebay.com/events/2026/12/5/marc-maron-tickets",
      category: "Comedy",
      price: null,
    });
    // The weekly one is on this Saturday at 7:45 PM, not on the day the series began.
    expect(events[1].startIso).toBe("2026-12-06T03:45:00.000Z");
    expect(events[2]).toMatchObject({ category: "Concert", price: "Free" });
    expect(parseDoTheBayDay(DOTHEBAY_DAY, "2026-12-06")).toEqual([]);
  });

  it("keeps only events within reach of San Francisco, and only for a Home around there", () => {
    const sf = { lat: 37.7599, lng: -122.4148 };
    const reachable = [...parseFuncheapDay(FUNCHEAP_DAY), ...parseDoTheBayDay(DOTHEBAY_DAY, "2026-12-05")].filter((e) => withinReach(e, sf));
    expect(reachable.map((e) => e.title)).toEqual(["“Free” Comedy Night & Friends (SF)", "Baroque Concert", "Pop-up (SF)", "Marc Maron", "Weekly Comedy in the Attic"]);
    expect(nearSanFrancisco(sf)).toBe(true);
    expect(nearSanFrancisco({ lat: 40.73, lng: -74.0 })).toBe(false);
    expect(dayPath("2026-12-05")).toBe("2026/12/05");
  });

  it("turns HTML character codes back into characters", () => {
    expect(decodeEntities("SF&#8217;s &#8220;Best&#8221; &amp; Co &#x2014; &nbsp;ok &bogus;")).toBe("SF’s “Best” & Co —  ok &bogus;");
  });
});

describe("links from listings", () => {
  it("are only ever web addresses", () => {
    expect(webUrl("https://www.ticketmaster.com/event/123")).toBe("https://www.ticketmaster.com/event/123");
    expect(webUrl(" http://sf.funcheap.com/x/ ")).toBe("http://sf.funcheap.com/x/");
    expect(webUrl("javascript:alert(1)")).toBeNull();
    expect(webUrl("data:text/html,<b>hi</b>")).toBeNull();
    expect(webUrl("not a link")).toBeNull();
    expect(webUrl(42)).toBeNull();
  });
});

describe("Shen Yun", () => {
  const at = "2027-01-09T03:30:00Z";
  const titles = (events: { title: string }[]) => events.map((e) => e.title);

  it("is recognized however it's spelled, and nothing else is", () => {
    for (const text of ["Shen Yun", "SHEN YUN 2027 World Tour", "ShenYun Performing Arts", "Shen-Yun (Matinee)", "Shen&nbsp;Yun", "Shén Yùn", "https://example.com/shen%20yun", "https://www.shenyunperformingarts.org/san-francisco", "神韵晚会", "神韻"]) {
      expect(neverSuggested(text), text).toBe(true);
    }
    for (const text of ["Shenandoah", "Shen Wei Dance Arts", "Yun Shen Duo", "Shen Yunfei Trio", "Lunar New Year Parade", "China National Symphony", "", null, undefined, 7]) {
      expect(neverSuggested(text), String(text)).toBe(false);
    }
  });

  it("never comes from Ticketmaster, even under another title", () => {
    const show = (id: string, name: string, attraction: string) => ({
      id,
      name,
      url: `https://www.ticketmaster.com/event/${id}`,
      dates: { start: { dateTime: at }, status: { code: "onsale" } },
      _embedded: { attractions: [{ name: attraction }], venues: [{ name: "War Memorial Opera House" }] },
    });
    const list = [show("a", "Shen Yun 2027", "Shen Yun"), show("b", "China Before Communism", "Shen Yun Performing Arts"), show("c", "The Nutcracker", "San Francisco Ballet")];
    expect(titles(parseTicketmaster({ _embedded: { events: list } }))).toEqual(["The Nutcracker"]);
  });

  it("never comes from SeatGeek", () => {
    const show = (id: number, title: string, performer: string) => ({ id, title, url: `https://seatgeek.com/e/${id}`, datetime_utc: "2027-01-09T03:30:00", type: "theater", performers: [{ name: performer, slug: performer.toLowerCase().replaceAll(" ", "-") }] });
    const list = [show(1, "Shen Yun Performing Arts - San Jose", "Shen Yun Performing Arts"), show(2, "5,000 Years of Dance", "Shen Yun Performing Arts"), show(3, "Hamilton", "Hamilton")];
    expect(titles(parseSeatGeek({ events: list }))).toEqual(["Hamilton"]);
  });

  it("never comes from Funcheap SF or DoTheBay", () => {
    const event = (name: string, slug: string) => ({ "@type": "Event", name, url: `https://sf.funcheap.com/${slug}/`, startDate: "2027-01-08T19:30:00-08:00" });
    const page = `<script type="application/ld+json">${JSON.stringify([event("Discount Shen&nbsp;Yun Tickets (SF)", "discount"), event("Classical Dance (SF)", "shen-yun-sf"), event("Free Jazz (SF)", "free-jazz")])}</script>`;
    expect(titles(parseFuncheapDay(page))).toEqual(["Free Jazz (SF)"]);

    const listing = (id: number, title: string, artists: { title: string }[]) => ({ id, title, permalink: `/events/2027/1/8/${id}`, begin_date: "2027-01-08", begin_time: "2027-01-08T19:30:00-06:00", artists });
    const list = [listing(1, "Shen Yun", []), listing(2, "An Evening of Dance", [{ title: "Shen Yun" }]), listing(3, "Marc Maron", [{ title: "Marc Maron" }])];
    expect(titles(parseDoTheBayDay({ events: list }, "2027-01-08"))).toEqual(["Marc Maron"]);
  });
});
