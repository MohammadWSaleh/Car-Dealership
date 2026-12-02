# Module guide: Test drives, virtual assistant and EV readiness check

**Owner:** Mustafa Kassem Hammoud
**Requirements covered:** FR-TD (test drives), FR-VA (virtual assistant), FR-EV (EV readiness check)
**Date:** 02/12/2026

This guide describes what the three modules do and how they are tested. It was written from the code in `backend/src/modules/` and the tests in `backend/tests/`.

## 1. Where the code and tests are

| Part | Code | Tests |
|---|---|---|
| Test drives (FR-TD) | `backend/src/modules/testdrives.js` | `backend/tests/testdrives.test.js` |
| Virtual assistant (FR-VA) | `backend/src/modules/assistant.js` | `backend/tests/platform.test.js` (section "Virtual assistant") |
| EV readiness check (FR-EV) | `backend/src/modules/ev.js`, rules in `backend/src/services/calc.js` (`evAssess`) | `backend/tests/platform.test.js` (section "EV readiness") and the `evAssess` unit tests in `backend/tests/unit/calc.test.js` |

## 2. Test drives (FR-TD)

### What it does
- A visitor picks a car model (trim) and a free time slot, and books a test drive. No account is needed. A logged-in customer uses their account details.
- Slots follow the showroom's open days, opening and closing times, and slot length. These come from the settings table, not from fixed values in the code.
- Each booking gets a booking code. The customer uses the code and email to look up, reschedule or cancel the booking.
- Every booking is linked to a lead (a deal with source `test_drive`), so a consultant can follow up.

### Rules the code enforces
| Rule | Requirement |
|---|---|
| A slot must be inside showroom hours, match the slot length, and not be in the past | FR-TD-01 |
| Only one booking per demo car per slot. A database unique index stops double booking even when requests arrive at the same time | FR-TD-01 |
| A guest must give a name, an email or phone, and consent to data processing | FR-TD-01 |
| The customer can upload a driving licence scan. The file is type-checked and stored encrypted. A consultant marks it verified | FR-TD-02 |
| Reschedule and cancel need the booking code and email (or a login). A cancelled slot becomes free again. Nothing can be changed after the slot has started | FR-TD-03 |
| A confirmation is sent when a slot is booked or moved, in the customer's language. A reminder goes out the day before | FR-TD-04 |
| The consultant checklist cannot be completed unless the licence is verified. For electric cars the battery must be at least 80% | FR-TD-05 |

### Main endpoints
| Endpoint | Who | Purpose |
|---|---|---|
| `GET /testdrives/slots?trim_id=&date=` | Public | List free slots for a model on a date |
| `POST /testdrives` | Public | Book a slot |
| `GET /testdrives/lookup?code=&email=` | Guest with code | Look up a booking |
| `POST /testdrives/:id/license` | Owner | Upload the licence scan |
| `POST /testdrives/:id/verify-license` | Consultant, manager | Mark the licence verified |
| `POST /testdrives/:id/reschedule` | Owner or staff | Move a booking |
| `POST /testdrives/:id/cancel` | Owner or staff | Cancel a booking |
| `PUT /testdrives/:id/checklist` | Consultant, manager | Complete the checklist and add feedback |
| `POST /testdrives/check-in` | Consultant, manager | Check a customer in by booking code on the day |
| `GET /testdrives` | Consultant, manager | List bookings (filter by date, status or "mine") |

## 3. Virtual assistant (FR-VA)

### What it does
- A chat assistant on the public pages, available in English and Arabic, with no login needed.
- It says at the start that it is automated, not a person.
- It is rule-based. It matches keywords and model names. It does not use an AI model, and it answers only from catalogue data and its fixed texts.

### Behaviour
| Behaviour | Requirement |
|---|---|
| Identifies itself as automated and works in Arabic and English | FR-VA-01 |
| Answers questions about price and availability from catalogue data only. For anything it does not understand it says so and does not invent an answer | FR-VA-02 |
| After two answers it could not understand, or when the visitor asks for a person, it asks for name and contact details, creates a lead with the chat transcript, and hands the chat to a consultant | FR-VA-03 |
| Offers the next free test-drive slots for a model, and books one inside the chat. It asks for contact details first if the visitor is not logged in | FR-VA-04 |

### Endpoints
| Endpoint | Purpose |
|---|---|
| `POST /assistant/chat` | Send a message or an action (such as booking a slot) |
| `GET /assistant/chats/:session` | Read a chat's status and messages |

### Limits to know
- A message is cut to 500 characters.
- The assistant understands only the keywords in its rule list. Unusual wording leads to the "did not understand" reply and, after a second failure, to a hand-off.
- Booking from the chat uses the same booking function as the test-drive module, so the same slot rules apply.

## 4. EV readiness check (FR-EV)

### What it does
- The visitor answers five questions: daily distance in km, parking type, whether they have home charging, power source (grid, generator or solar), and budget in USD.
- The system returns one of three results, with reasons and a shortlist of cars.

### Result rules (from `evAssess` in `calc.js`)
| Result | When |
|---|---|
| Not recommended | No home charging and the car is parked on the street, or daily distance above 400 km |
| Needs attention | No blocker, but at least one warning: no home charging, daily distance above 250 km, grid-only or generator power with home charging, or a budget below the cheapest electric car |
| Suitable | No blockers and no warnings |

- Reasons are returned in English or Arabic.
- The shortlist has up to four cars within budget. When the result is "suitable" it contains electric cars whose range covers at least two days of driving. Otherwise plug-in hybrids are included too.
- Invalid answers are rejected with a 400 error (FR-EV-01).

### Endpoints
| Endpoint | Purpose |
|---|---|
| `POST /ev/check` | Submit the answers and get the result |
| `POST /ev/check/:id/send-to-consultant` | Turn the result into a lead for a consultant (FR-EV-03). A result can be sent only once |

After sending, the visitor can book a test drive for a shortlisted car through the normal booking endpoint (FR-EV-03).

## 5. How the three modules connect
- The EV check shortlist leads into a test-drive booking.
- The assistant books test drives by calling the test-drive module.
- All three create leads (deals) with a source: `test_drive`, `chat` or `web_form`.

## 6. How to run the tests

From the `backend` folder:

```
npm test -- -t "FR-TD"
npm test -- -t "FR-VA"
npm test -- -t "FR-EV"
```

The `-t` option runs only the tests whose names contain that code. Tests for other modules show as skipped. That is expected.

## 7. Test results (my own run)

| Requirement | Passed | Failed | Notes |
|---|---|---|---|
| FR-TD | 9 | 0 | All tests passed (`testdrives.test.js`). |
| FR-VA | 4 | 0 | All tests passed (`platform.test.js`). |
| FR-EV | 10 | 0 | All tests passed: 3 in `platform.test.js` and 7 in `unit/calc.test.js`. |

Run on: 02/12/2026
