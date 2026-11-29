# MANE?

**Where to eat near UTM, decided in seconds.**

MANE? is a mobile-first app for UTM students and staff in Johor Bahru. It answers the question *"makan mane?"* ("where to eat?") with the four facts people check first: **price, walking distance, halal status, and opening hours**. When you can't decide, the fortune cylinder picks a place for you.

> **Status: pre-build.** The design and the backend are planned, and the app code is not written yet. See the [Roadmap](#roadmap).

## What the app does

- **Browse.** The home screen has curated sections with playful Malay titles: *Nak Dekat² Jer*, *Dalam Jelah*, *Luar pon bolehhh*, *Port lepak*, *Elaun Baru Masuk?*, *Study and Coffee*, *Murah² Pls*.
- **Search and filter.** Search by name. Filter by food type, location (college, faculty, or out of campus), and price level. Chips in one group combine with OR, and different groups combine with AND.
- **Check a place.** The detail page follows the order students judge a place: rating, price and dietary status, address with Google Maps and Waze buttons, live open status, menu photos, reviews, socials.
- **Read and write reviews.** Reviews are anonymous. Each one stays hidden until the owner approves it.
- **Save places.** The Saved list lives on the phone. It never goes to the server.
- **Let fate decide.** Tap the fortune cylinder to get a random place. Filter it by Saved, budget (under RM10), Campus, or Outside, so the result is always practical.

The first prototype has about 20 restaurants, entered by hand. Some are outside the campus.

## Design

The look is neo-brutalist and comic-card: hard offset shadows on anything you can tap, flat static information, and high contrast everywhere.

| Token | Value |
| --- | --- |
| Brand Maroon | `#7A0F14` |
| Brand Yellow | `#FFC93C` |
| Canvas White | `#FBFBFB` |
| Warm Cream | `#FFF3D6` |
| Accent Orange | `#FF6200` |
| Font | Inter |

## How it is built

The app has **no custom server**. It talks straight to [Supabase](https://supabase.com) with `supabase-js` and the public anon key. Row Level Security in the database decides what the app may read and write: visitors can read active places and approved reviews, and can only add a review, never change or delete one.

| Stage | Platform | Stack |
| --- | --- | --- |
| Prototype | Web app (PWA) on Cloudflare Pages | React, Vite, React Router, TanStack Query, `supabase-js`, `lottie-react`, `vite-plugin-pwa`, plain CSS |
| Final product | iOS and Android | Expo (React Native), Expo Router, `lottie-react-native`, AsyncStorage, Expo Haptics |

The Supabase backend stays the same between the two stages.

## Roadmap

- [x] Product specification and backend design
- [ ] Walking skeleton: Vite app connected to Supabase, one restaurant on screen, deployed
- [ ] Database: schema and security rules, 5 then 20 restaurants
- [ ] Design tokens and base components
- [ ] Home
- [ ] Search, Filter, and Results
- [ ] Restaurant detail, Reviews, and the review form
- [ ] Saved
- [ ] Fortune cylinder
- [ ] Polish: loading, empty, error, and pressed states, PWA install
- [ ] Test with 5 students and fix the 3 biggest problems
- [ ] Native app (Expo), accounts, a "Report wrong info" button, and 100+ restaurants

## Environment and secrets

The app reads two variables from `.env`:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Only the **anon** key goes in the app. Never put the `service_role` key in this repository or in the app. `.env` is ignored by Git.

## Contributing

This is a solo project, so there is no contribution process yet. Commit messages are in English.

## License

[MIT](LICENSE)
