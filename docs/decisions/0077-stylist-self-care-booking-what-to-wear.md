# 0077 — The Stylist: self-care rhythms, salon booking and what to wear

Date: 22 Dec 2026 · Founder: "styling agent which helps the user to improve their looks in face and beauty section …
reminders around self care such as hair dresser appointment after a month. Agent shall be able to make appointments and
send reminders", "styling looks it can suggest along with wardrobe and dress planning for the day", and after the
preview: "Go. Build a comprehensive one … what needs daily attention, what needs weekly intervention like nails and what
needs monthly intervention like haircut".

## Decision
- A seventh master, the **Stylist** (docs/agents.md), owns looks and self-care. Myra still speaks for her in chat.
- **Self-care rhythms** (`src/lib/selfcare.ts`): a list of 16 items in three rhythms: daily (ticked per day in
  `DayLog.careDone`), weekly and monthly (remember `last`, fall due after `every` days; the person can change the gap).
  Starter set by sex; kept in `profile.selfCare` so it syncs. Folded inside Face & beauty (Chapter 6: optional things fold away).
- **Booking** (`src/app/book-care.tsx`): there is no open booking system for local salons, so the app does everything up
  to the last tap: a suggested day (the due day), time chips, a message written for the salon, WhatsApp (`wa.me`) or a
  call, then **Booked** saves it. Honest wording: nothing says "booked" until the person confirms. Calendar entries need
  `expo-calendar`, which needs a new app build; later, partners such as Urban Company could allow real in-app booking.
- **Reminders** (local notifications): 9 am on the due day, 7 pm the evening before a booking, one hour before.
- **What to wear** (Today, folded): clothes added by photo (heal-ai `wardrobe_item` reads name, kind, colour, how
  dressy); a ~4 KB thumbnail and the reading stay on the phone only (AsyncStorage), the photo is not stored. heal-ai
  `outfit` picks only from those clothes using the day's chips (Office, Meeting, Puja…), today's to-dos, the Open-Meteo
  forecast (free, no key) and what was worn recently; "Wearing this" remembers it, "Another look" avoids it.
- **Chat:** Myra's new `care` action turns on a rhythm (and can open booking).
- Not scored: self-care is care, not points (can be revisited).
