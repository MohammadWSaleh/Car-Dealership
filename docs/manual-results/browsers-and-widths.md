# Browser and screen-width checks — issue #40

- Owner: Ali El Hajj
- Date: 2026-12-01 (Asia/Beirut)
- Source version: main at 77f39dd63f1fc8f7567f7c0bdfbf6ba732fba42b
- App: http://localhost:3000; isolated customer retest: http://127.0.0.1:3000
- Environment: Windows, OS version/build 10.0.26200.0; Node 22.14.0.
- Status: DRAFT / PARTIAL. Agent-operated in-app-browser observations; Ali has not personally signed off. Chrome DevTools and native-browser coverage remain outstanding.

The original browsers-and-widths.md template was not present in this checkout. This report follows the supplied guide and docs/MANUAL-CHECKS.md. Blank browser-result cells mean not tested, never a pass.

## Screen widths (NFR-USA-04)

Method: set an explicit browser viewport to 360, 768, 1280 and 1920 CSS pixels, height 900; open the requested routes; inspect screenshots and page scroll width. These observations used the ChatGPT in-app browser, not Chrome DevTools. Width observations used the existing local frontend build. The frontend was subsequently rebuilt from the recorded source; customer-journey errors were retested after reload. A complete Chrome pass against the rebuilt app remains necessary.

| Route / state | 360 px | 768 px | 1280 px | 1920 px |
|---|---|---|---|---|
| /, signed out | OK: sign-in layout fits | OK: sign-in layout fits | OK: two-column layout fits | OK: two-column layout fits |
| /cars | Fits, but chat launcher covers part of Cars/count at initial scroll position (D2) | Fits; fixed chat launcher can cover a car photo (D2) | OK: filters and three-column cards fit | OK: centred catalogue fits |
| /cars/1 | Trim not found (D1); error layout fits | Trim not found (D1); error layout fits | Trim not found (D1); error layout fits | Trim not found (D1); error layout fits |
| /staff/deals, consultant1@fsm.lb, List view | Horizontal staff strip; rows become cards; fits. Fixed chat may cover a row (D2) | Horizontal staff strip; table scroll stays inside its container. Fixed chat may cover a row (D2) | Table fits inside a scrolling container; sidebar fits. Fixed chat can cover bottom rows (D2) | Sidebar/table fit. Fixed chat can cover bottom rows (D2) |

No whole-page horizontal overflow was observed on the 16 requested route/width combinations. This does not prove every possible state of those routes.

| Measurement | 360 px | 768 px | 1280 px | 1920 px |
|---|---|---|---|---|
| / document scroll width | 360 | 768 | 1280 | 1920 |
| /cars document scroll width | 345 initially (360 on a later read) | 768 | 1280 | 1920 |
| /cars/1 document scroll width | 345 | 768 | 1280 | 1920 |
| /staff/deals document scroll width | 345 | 753 | 1265 | 1905 |
| Deals table container: client width / scroll width | Card layout; no table | 690 / 979 | 938 / 979 | 1073 / 1073 |

Widths smaller by 15 px reflect the visible vertical scrollbar. The staff navigation used overflow-x:auto: at 360 px, 273 px client width / 790 px scroll width; at 768 px, 681 / 790. Keyboard navigation revealed Payments with navigation scrollLeft about 109.6 px. A horizontal scroll within the deals table at 768 px produced scrollLeft about 258.4 px while page width stayed within the viewport. Container widths changed slightly with scrollbar presence during interaction.

## Browsers (NFR-CMP-01)

Installed versions below came from the local executable version metadata; they are not claims about latest available releases. In-app testing is supplemental and must not be attributed to an installed Chrome or Edge browser. The in-app browser did not expose its browser version through the supported inspection interface.

| Browser | Installed version / tested version | OS | Catalogue with photos | Book test drive | Customer sign-in and account |
|---|---|---|---|---|---|
| Chrome | Installed: 158.0.8127.37; not tested | Windows build 26200 | | | |
| Edge | Installed: 158.0.4370.45; not tested | Windows build 26200 | | | |
| Firefox | | | | | |
| Safari | | | | | |
| Android browser | | | | | |
| iOS browser | | | | | |
| ChatGPT in-app browser (supplemental) | Version unavailable | Windows build 26200 | OK: all five displayed BYD car photos loaded | OK in an isolated customer session; D3 after staff/customer switching | OK in an isolated customer session; D3 after staff/customer switching |

### Not tested and why

- Chrome: native UI control was stopped by its URL-identification safety check. The Chrome DevTools manual workflow was not completed.
- Edge: installed, but no connected Edge browser automation session was available; native testing remains outstanding.
- Firefox: no installation found in the standard Program Files locations; no Firefox session was available.
- Safari, Android and iOS: no corresponding browser/device session was available on this Windows computer.
- Previous browser releases and the latest-two-version coverage in docs/MANUAL-CHECKS.md were not tested. No release-currentness verification was performed.

### Customer journey evidence

Using the separate origin http://127.0.0.1:3000 (separate browser storage from localhost), signed in as the seeded customer@fsm.lb account, opened /account and saw enquiries, orders, deposits, contracts and an existing appointment. Opened /cars/11, selected the offered 02/12/2026 09:00 test-drive slot and submitted. The page showed "Your test drive is booked", code U275KF7J and a QR image. After reloading /account, U275KF7J appeared as Booked. This is local demo data; the new appointment was left in place as evidence. It does not represent a real dealership booking.

## Findings

### D1 — requested detail route has no matching trim

At all four widths, /cars/1 showed "Trim not found". The visible catalogue linked to /cars/11, /cars/18, /cars/17, /cars/16 and /cars/12. /cars/11 loaded a real car page and was used for the booking journey. Confirm whether the manual test instructions should use a current trim ID; do not mark /cars/1 as a successful car-detail check.

### D2 — floating chat launcher obscures underlying content

At 360 x 900 on /cars, the fixed "Ask Full Stack Motors" launcher overlapped part of the Cars/count heading in the initial screenshot. It can also cover a photo at 768 px and table/card rows in the staff view. The page itself does not scroll sideways. Recheck in Chrome and Edge and decide whether a smaller launcher, dismissal control or reserved space is needed.

### D3 — session inconsistency after staff-to-customer switching

Observed on localhost after signing in as consultant1@fsm.lb, opening staff deals, signing out and signing in as customer@fsm.lb. Header showed Karim, but /account displayed "You do not have access to this function" and the logged-in booking form returned "Missing: name". After a reload the header showed Layla, indicating a session mismatch. The errors persisted when retried after rebuilding the frontend. A clean origin using 127.0.0.1 allowed the customer account and booking to work. Root cause is not established; investigate token/session handling and reproduce in a native browser before concluding this is browser-specific.

## Additional automated checks

| Check | Observed result |
|---|---|
| frontend: npm run build | PASS; Vite built the frontend successfully |
| frontend: npm test | 99 passed, 1 failed out of 100; F5 QR pass test could not find role="img" |
| frontend: node scripts/check-i18n.mjs | FAILED on Windows with ERR_UNSUPPORTED_ESM_URL_SCHEME; absolute C: path was passed to the ESM loader |
| backend: npm test | 213 passed, 1 failed out of 214; robustness sweep could not write C:\tmp\sweep.json (ENOENT) |
| python3 system-tests/system_suite.py | NOT RUN: no installed Python interpreter was found (py -0p returned "No installed Pythons found"); Windows python aliases were unusable |

The optional system suite was not replaced with invented results. Unit/component tests and in-app observations do not substitute for the requested manual browser checks. No app source was changed to hide failures.

## Remaining work before sign-off / merge

1. Obtain Mohammad's original template if its format is required.
2. Complete the Chrome DevTools checks against the rebuilt app and native Chrome/Edge customer journeys; record actual observations and versions.
3. Resolve or explicitly accept the findings, and review the failing Windows checks.
4. Have Ali review this report and prepare to explain the actual test method and limitations.
5. Publish the results through a pull request, obtain Badih or Mariam's approval, and require green CI before any squash merge. Keep issue #40 open while required coverage remains incomplete.
6. Verify contributor attribution only after an approved merge.

## Presentation notes for Ali

Explain the four viewport widths and four routes, internal table scrolling versus whole-page overflow, the narrow-screen staff strip, the outdated car-detail URL and the chat overlap. Demonstrate the successful isolated customer booking and distinguish it from the session-switching failure. Be explicit that native browser coverage is still pending and that these observations were performed with assistant-operated browser tools.
