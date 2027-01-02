# BUSINESS-DECISIONS.md

Version: 1.0
Status: Approved
Owner: Yair Gur

---

# Purpose

Inventory Planner is a spare-parts inventory planning and decision-support tool.

The system exists to help identify:

- Immediate shortages
- Shortage prevention opportunities
- Open purchase order follow-up
- Excess inventory
- Dead inventory
- Slow-moving inventory
- Working-capital release opportunities

The system is not intended to forecast sales revenue, profitability, or future commercial income.

---

# Core Principle

Inventory decisions must be based on inventory reality, demand history, lead time, open purchase orders and working capital.

Inventory Planner is designed to answer:

> How much money is tied up in inventory?

It is not designed to answer:

> How much revenue might be generated in the future?

---

# Financial Source of Truth

## Approved Decision

Column BZ ("מחיר FOB") is the only approved financial value for inventory calculations.

BZ represents:

- Net manufacturer cost
- FOB part price
- Actual inventory investment value

All financial calculations must use BZ.

---

# Currency

## Approved Decision

Column BE ("מטבע FOB") is the currency field.

Current usage:

- Display only
- No exchange-rate calculations
- No currency conversions

**One exception, approved 2027-01-02 (MX_COST):** the cost of one month of
stock in shekels, which decides how many months of safety stock to add in the
matrix. It is never added up, sorted by or exported. See the log entry of that
date.

Future versions may use BE for reporting purposes.

---

# Selling Price

## Approved Decision

Column BX ("מחיר מכירה") is not part of inventory-planning logic.

BX must not influence:

- Inventory recommendations
- Safety stock decisions
- Reorder point calculations
- Excess inventory calculations
- Dead inventory calculations
- Working-capital calculations

BX may remain available for future commercial reporting but is excluded from inventory decision making.

**One exception, approved 2027-01-02 (MX_COST):** BX is read only to work out
the exchange rate to the shekel. In the report BX is BZ × rate × multiplier (BY),
so BX ÷ BY ÷ BZ is the rate. The selling price itself decides nothing.

---

# Financial Metrics

## Primary Financial KPI

Working Capital

Definition:

Working Capital = Quantity × BZ

This KPI is used for:

- Excess inventory valuation
- Dead inventory valuation
- Slow-moving inventory valuation
- Inventory value calculations
- Capital release opportunities

---

# Revenue Risk

## Approved Decision

Revenue Risk is removed from the system.

The following concepts are deprecated:

- Revenue at Risk
- Potential Revenue Exposure
- Missing Selling Price Alerts

The planner focuses on inventory value rather than theoretical sales value.

---

# Missing Price Logic

## Approved Decision

The system validates only FOB price availability.

Approved alert:

"X items missing FOB price"

Deprecated alerts:

- Missing selling price
- Missing selling price or cost
- Revenue exposure without price

---

# Future Development Rule

Any new feature must answer the following question:

"Does this information help make a better inventory decision?"

If the answer is no, the feature should not become part of the inventory decision engine.

---

# Protected Business Logic

The following business logic remains unchanged:

- Three-year inventory policy
- Dead inventory classification
- Slow-moving inventory classification
- Safety Stock calculations
- Reorder Point calculations
- Lead Time logic
- Open Purchase Order coverage
- Immediate shortage detection
- Shortage prevention logic
- PD item handling
- Warranty analysis

Changes to these areas require explicit business approval.

## Approved changes (log)

- **2026-10-31 · ROP/SS policy A′, stage 1 (PR #145).** For items on the
  three-year-rate path, when the recent rate (EWMA, 4-month half-life) is
  below 25% of the three-year rate, the Reorder Point is calculated on the
  recent rate. Applied only when it changes the suggested ROP, not when there
  is a sale in the current month, and not when annual and monthly columns
  are inconsistent. Safety Stock, SAP `ssMin`, `rate`, coverage and the SAP
  field mapping are unchanged. Every SAP file row keeps SS ≥ ssMin.
- **2026-10-31 · SAP ssMin is not changed by the tool.** *(Superseded on
  2026-11-19 by SS_STAT for items with consumption — see below.)* The tool shows one
  official, SAP-applicable recommendation. A reduction potential for stale
  SAP floors may be shown separately, never as a second recommendation.

- **2026-10-31 · Two-tab safety (PR #146).** Item marks and decision
  memory are no longer lost when the tool is open in two browser tabs. No
  change to calculations or exports.

- **2026-11-01 · Base month and age reference (BASE_MONTH, PR א׳).** The
  same file, with the same data and settings, must produce the same
  recommendations on any day it is loaded. Approved:
  - The base month (last full month covered by consumption) is determined in
    this order: a manual choice saved for the same file content; the data
    («צר.השנה» = the current-year months in the window + «צר.החודש», with
    confidence thresholds, and the year verified separately from activity
    dates); an explicit, reliable date above the header; otherwise the month
    is **unverified**.
  - When the data and the header disagree, the data decides, with a warning
    that separates the report's extraction date from the base month.
  - Stock age (days since last sale/entry) is counted from the report's
    reliable state date; without one, from the end of the base month — shown
    as a calculation assumption. Not from the day the tool is opened.
  - Activity after the reference date is real, not an error: its age is 0,
    it is flagged and explained, and it does not make an item dead or slow.
  - Unverified month: results are shown as provisional with a clear warning;
    no run history, no profile history, no implementation tracking and no
    SAP export until the user confirms or chooses a month.
  - Operational checks (ETA, mark age) still use the current date.
  - Measured on the real report, against main loaded in the correct month:
    ROP/SS 0 changes, SAP and slow-stock files 0 changes; ages counted from
    30.9 instead of the load day; 5 items move from «מלאי מת» to «נמכר פעם,
    לא זז מאז». Details: `docs/DECISION-RULES.md` section 5ת3.

- **2026-10-28 · Phase 2 — PD→ZM-C and missing lead time (shared engine, both
  tools).** Approved in the minimal-tool conversation. PR #139 merged into
  #138's branch after #138 itself was merged, so it never reached main; it is
  brought onto main in the minimal-tool PR of 2026-11-01.
  - PD→ZM-C when net consumption over 12 calendar months (11 full + the
    current month, returns included) is ≥ 3 units. 04/14 excluded by code
    and text; a missing monthly column means no recommendation (not zero);
    tools/accessories get the recommendation with a manual-review warning.
  - ZM-A/B/C downgrades keep the H rules, waiting period and safeguards; the
    lowest target is ZM-C. No downgrade to PD.
  - Missing planned LT (`אספ.מתוכנ.` blank or 0): «חסר זמן אספקה — יש לעדכן
    ב-SAP». No SS/ROP recommendation (not zero, not a SAP value); no
    replacement LT. Slow stock is marked as an estimate; tied-up money goes to
    «אין מה לשנות».
  - SAP file «זמן אספקה מתוכנן» = the planned LT only, not planned + GR.
  - `ssMin||0` in the SAP file is **not changed** — open until the SAP import
    semantics of a blank cell are verified.
  - Full-tool Excel: no new columns (headers locked by PR-B); the profile
    screen shows ROP/SS after ZM-C on screen only.
- **2026-11-01 · Minimal tool (4 topics) — structure and ETA.** Each
  subcategory is a shared-engine selector, no new rule or threshold:
  customer orders without coverage (no purchase / partial — demand vs. free
  stock + open PO); consumption change (rising / falling — the full tool's
  trend doors); stock 0 now / expected to run out this month (the full tool's
  shortage list, including dated ETA arriving by month end); data cleanup
  (MRP profile change / SS-ROP update / missing LT). The ETA report loads in
  the minimal tool through the full tool's own loader.

- **2026-11-02 · Approved, not yet implemented.**
  - **PDI / customer order against non-free stock** (implemented 8.11, see below). When non-free stock
    (total − free) covers an open customer order, the order is not shown as
    «without coverage». It gets its own state («non-free stock against the
    order — check: reserved for PDI or blocked») and no automatic purchase
    recommendation. The report cannot tell blocked from reserved stock, so
    the order is not treated as covered. Measured on the real report and
    shown to the owner before implementation; separate PR.
  - **MRP-profile exclusion.** The planner can exclude an item from the
    profile-change candidates permanently, until undone manually (one-off or
    on-demand items). Items marked «campaign», «done» or with an exclusion
    note are not shown as candidates. The excluded items have their own view
    for future review. Changes the profile-screen counter — documented in
    its PR.
  - **Blocked stock** (total > 0, free 0) stays a shortage, as today. No
    extra explanation line in the card.

- **2026-11-02 · Minimal tool, round 2 (approved in the minimal-tool
  conversation).**
  - **Consumption change:** the trend stays on the cleaned series (stock-out
    month → median, spike → twice the median, returns → 0). The raw sum from
    the report is shown next to it, and the item drawer says which month was
    adjusted and why. Display only.
  - **MRP-profile exclusion — implemented in part.** A shared «no profile
    change» neutralization: stored separately from marks
    (`planner_profoff_v1`), included in backup, permanent until undone
    manually. The item stays in every other topic. Button in the item drawer
    of both tools; list with undo in the minimal tool; count on the full
    tool's profile screen. **Still open (full-tool conversation):** items
    marked «campaign» / «done» not shown as candidates, and a dedicated
    review view in the full tool.
  - **PD→ZM-C minimum reorder point:** at least 1 unit on the recommendation
    (simulation). Tools/accessories stay manual review without a number.
  - **«Will run out before the next delivery»** (topic 3, requires ETA):
    days to zero = free ÷ monthly rate × 30, from today, before the nearest
    ETA delivery date — also when that is after month end.

- **2026-11-08 · MRP-profile exclusion — completed (UX6, full tool).**
  - An item marked «campaign» or «done», or with any mark that carries a
    note, is not a profile-change candidate while the mark is valid. An
    expired mark does not exclude. Same effect as the manual «no profile
    change»: the recommendation is cancelled in both tools (`pdUpgrade`,
    `profInfo`). The profile-screen counter drops by the number of such
    items with an active recommendation; with no marks it is unchanged
    (real report, clean browser: 0 changes).
  - The full tool's profile screen lists the excluded items (manual and by
    mark, with the reason) above the table; manual ones have «undo», mark
    ones open the item card. Its Excel export adds a sheet «ללא שינוי
    פרופיל»: part number · description · current profile · recommended
    profile · reason · exclusion date · note. No excluded items, no sheet.
  - «MRP profile change» moved from «data quality» to the planning domain,
    under a separate «periodic control» heading.

- **2026-11-08 · PDI — customer order against non-free stock (implemented).**
  - Non-free stock = total − free. When it covers what the order still lacks
    after free stock and open purchase orders, the item gets its own state:
    «מלאי לא פנוי מול ההזמנה — לבדוק: שמור ל-PDI או חסום». No automatic
    purchase recommendation (action: check in SAP whether the stock is
    reserved or blocked; if blocked, release or order). Not «without
    coverage»: not in «אין רכש כלל», «כיסוי חלקי», the minimal tool's
    «customer orders without coverage», or the expedite report's «no order
    at all». Not treated as covered either: the shortage stays, the item
    stays in «חוסרים ולקוחות», same severity, and in the work center under
    «customer waiting, purchase does not cover». Tables show a short label;
    the full state is in the card, the tooltip and the Excel export.
  - Partial coverage (non-free stock smaller than the gap): stays «without
    coverage», with one info line in the card.
  - Measured on the real report (8.11): 0 items in the new state, 1 with the
    info line; queues, screens, counters and exports otherwise unchanged.
    Synthetic report: 6 items move, «כיסוי חלקי» 134 → 128. In the Excel
    export those items' «uncovered customer order» and its value are blank.

- **2026-11-09 · «ROP short of lead time» on the same rate as the
  recommended ROP (approved in principle 1.11, simulation approved 9.11).**
  For an item where RATE_DECAY applies, the screen's check of the current SAP
  reorder point, its «demand during lead time» and «months without stock»
  columns, and the card line «…months without stock» use the recent rate —
  the same rate the recommended ROP is built on. Every other item: unchanged.
  Recommended ROP/SS, classification and the SAP file: unchanged. Measured on
  the real report: the screen 18 → 11 (7 decay items leave, 0 others),
  «ROP below recommended» 221 unchanged, every computed field identical.

- **2026-11-10 · ROP/SS stage 2 — «reduction potential» in the item card
  (approved 10.11).** For an item where RATE_DECAY applies and the SAP ssMin
  floor holds the safety stock above what the recent demand needs, the card
  shows one information line: the extra units, the target-stock value in the
  item's own currency (no conversion), and what the ROP would be without the
  floor — worded as «not an additional recommendation; the tool does not
  change the floor». No money threshold ($250 not adopted). Card only: not in
  the engine's reasons, not in any export, counter or classification. The
  official recommendation and the SAP file are unchanged. Real report: 9
  items, 88 units, about $2,000 and ₪4,000; business-guard 0 differences.

- **2026-11-11 · «אספקות פת.» (OPEN_DEL, column DB) is a customer delivery,
  not purchase in transit (approved 11.11).** When a customer delivery is
  opened in SAP, its quantity leaves «כמות בהז.פ» and waits in «אספקות פת.»
  until it is issued. Until now the tool added it to the open purchase
  orders — so a delivery *to* a customer counted as coverage, as «purchase in
  transit toward surplus», and against the ETA report. Now it leaves the open
  purchase orders and is added to the customer demand (DA + DB). The item
  card shows one info line with the quantity. Data-signature version 2 → 3,
  so the next upload reads as «migrated», not as a new report.
  - Every consequence follows the existing rules on the corrected numbers:
    an order that looked covered by «purchase» (which was the delivery
    itself) becomes «customer waiting · no purchase»; a status-04 item with
    an open delivery says so; an on-demand accessory with an open delivery
    is no longer «nothing to decide» and is judged by the existing accessory
    rule.
  - Real report (11.11): 89 items change. «purchase in transit toward
    surplus» 89 → 59 (about $123,000 → $31,000). Queues: follow 138 → 137,
    immediate 2 → 3, prevent 33 → 34; agenda 38 → 40. Two items change
    classification: one «supply follow-up» whose «purchase» was the delivery
    itself becomes «shortage prevention», and one never-sold item with an
    open delivery gets the PDI state (non-free stock against the order).
    The expedite report shrinks from 696 to 627 lines (−267 units): 69 items
    were listed for expediting with no real purchase order behind them.
    Every SAP update file is unchanged.
  - Synthetic report (DB on every 60th item, as in the real report's ~1%):
    15 items change; «אין רכש כלל» 127 → 128; «purchase in transit toward
    surplus» 107 → 105; one accessory moves from «on demand» to «surplus».
    The synthetic report also gained real partial purchase orders (every
    30th «burning» item) and real open orders on dead items (every 20th):
    until now those cases existed in it only through «אספקות פת.».

- **2026-11-12 · Safety stock covers supplier delay, and active items get at
  least 95% service (SS_LTVAR, approved 12.11).** The statistical part of
  safety stock was ⌈Z × σ × √LT⌉: demand variation only, assuming the supplier
  always arrives exactly on time. It is now ⌈Z × √(LT·σ² + (rate · σ_LT)²)⌉,
  where σ_LT — the lead-time deviation — is the planner's default until it is
  measured from ETA history: 25% of the lead time for imports (Z001), 10% for
  local purchase (Z004), unknown material type as import. An active item
  (5 units a month or more) gets at least 95% service; a higher SAP level is
  kept; below the threshold the SAP level applies as before. The SAP ssMin
  floor, the low-demand policy floor and the max between them are unchanged,
  so no recommended safety stock goes down. The item card shows the supplier
  risk and the service level in force.
  - Exception (approved 12.11): an item with no consumption in the last 11
    months (rate from 3-year history only) gets no supplier risk — otherwise
    33 such items got a statistical requirement and 9 of them (mostly slow,
    5 in decay) a higher safety stock, against RATE_DECAY.
  - Same logic (approved 12.11): for an item where the tool detected demand
    decay, supplier risk and the active-item threshold use the recent rate,
    as the reorder point does (one item: safety stock would jump 1 → 11).
  - Real report (12.11, 10,159 items): 51 items, +724 units, about $37,000
    and ₪11,200. Items selling 30+ a month: median statistical cushion about
    21 → 64 days of sales.
  - Alternatives simulated: delays only (38 items, about $6,000); delays +
    95% for all (462 items, about $117,000 and ₪86,000 — slow items over-
    cushioned); delays + 95% from 3 a month (90 items). The planner chose 5.

- **2026-11-15 · Correction: «אספקות פת.» are not customer demand either
  (OPEN_DEL, approved 15.11).** The 11.11 change added DB to customer demand.
  That was a double count: an open delivery's goods are already assigned to
  it from stock and are no longer in free stock — in the report uploaded
  on 15.11, for
  779 of 786 items with DB, non-free stock (total − free) equals DB exactly,
  and covers it in 2 more. The customer is already served from the shelf.
  Now DB is neither demand nor purchase: customer demand is «כמות בהז.פ»
  only, open purchase is «הז. רכש» only. The card keeps one info line
  (quantity; «already assigned from stock, not open demand and not purchase
  in transit»). The 11.11 benefit stays: DB is not purchase in transit, so
  «purchase in transit toward surplus» and the expedite report stay clean.
  Data-signature version 3 → 4.
  - Real report (uploaded 15.11, 10,160 items): 786 items change, all with DB. 664
    phantom «non-free stock against the order — check» items disappear (662
    back to «no action»); «today's decisions» 708 → 44; immediate 665 → 1;
    every SAP update file is unchanged.
  - Synthetic report: 15 items change, all with DB; the on-demand accessory
    returns to «on demand».

- **2026-11-15 · The 4-topics view: critical and high findings of the screen
  review (approved 15.11).** Display only — no new calculation, threshold or
  classification; every number is an engine field.
  - The «action» column shows the action of the topic: in «data quality» what
    to update in SAP (profile, ROP/SS, missing lead time or service level), in
    «consumption deviation» the advisory reorder point. Before, it showed the
    engine's first action even from another topic («open a purchase order» in
    data quality). The CSV keeps the engine's action too, as in the full tool.
  - Default sort by urgency: customer orders — no purchase first, then order
    value (in the item's currency, in currency blocks, never ₪ against $);
    zero stock — empty shelf first, then days to zero; consumption — the
    effect on the reorder point; data — broken data first.
  - Customer orders gain «order value». Zero stock shows «to order» (the
    quantity in the action itself) instead of «not supplied this month»
    (which stays in the CSV and the card).
  - One line per item; one toolbar (sub-category chips, filters folded behind
    «filter», active filters as chips); one explanation line, the full text
    behind ⓘ; a «no ETA report» banner, and the ETA columns hidden without one;
    keys C (copy) and D (handled, then the next item).
- **2026-11-15 · The 4-topics view: medium and low findings (approved 15.11).**
  Display only, as above.
  - An item that appears in another topic says so («גם בטיוב נתונים»), and
    «handled» says which other topics it leaves (it is one mark per item).
  - Columns that decide nothing leave the table (kept in the card and CSV):
    «planner» when there is one planner or one is selected, «MRP type» in
    customer orders, «lead time» in zero stock; the «status» column only when
    the list is mixed (not after choosing a sub-category).
  - Each tab shows its urgent part in red (no purchase · at zero · broken).
  - Consumption deviation: one number per cell (the cleaned sum), the report's
    sum behind a dot (and as text for screen readers); the effect on the
    reorder point («proposed ← by the trend») before the percentage.
  - One name per thing across the four topics («status», «next delivery
    (ETA)», «(SAP ← proposed)»). A zero change in value shows «—».
  - Card: when moving PD → ZM-C lowers safety stock below today's SAP value,
    a line says why (re-derived from consumption; the floor is minimum SS).

- **2026-11-18 · Sharp drop within the six-month window (SHARP_DROP, option B)
  and no «raise» inside «demand decline» (DROP_NO_RAISE) — approved by the
  planner 18.11 (PR #177).**
  - **The problem:** on the six-month path (more than 3 units in 11 months),
    the rate is the average of the last six cleaned months. When demand
    collapses inside that window, the average and σ still carry the strong
    months, so the statistical SS and the ROP rise. Test item PN-07 (real
    report, 17.11): 10 units in the last 3 months vs 346 before; suggested
    ROP 318 vs 60 in SAP, while the card said «demand decline».
  - **The rule:** when the last 3 cleaned months sum to at most 25% of the 3
    before them (RATE_DECAY), the 3 before sum to at least 6 units
    (SHARP_MIN_PRE), and there is no sale in the current month: the ROP rate
    is the last-3-months rate, σ for the statistical SS is the sample
    standard deviation of those 3 months, and supplier risk uses the same
    rate. The «ROP shorter than lead time» check uses the same rate.
  - **Unchanged:** `rate`, coverage, trend, slow stock, classification
    inputs; SAP `ssMin` and the low-demand policy floor (SS ≥ ssMin in every
    SAP row); items on the three-year path (RATE_DECAY applies there).
    The new fields exist only on affected items.
  - **DROP_NO_RAISE:** in «demand decline», when the calculation is above
    the SAP ROP, the action is «keep the SAP reorder point — do not raise
    during a demand decline», instead of «consider raising».
  - **Measured against main (real reports, outside the repo):** report B
    (about 40,000 items) — 24 items change, all ROP down, none up; items with a
    suggested ROP above SAP among them 19 → 3; in the SAP update file 10 → 2
    such items, +57 → +2 units above SAP; 8 items leave the SAP file (their
    suggestion now equals or is close to SAP); «consider raising» inside
    «demand decline» 48 → 0. PN-07: ROP 318 → 47, SS 40 (the SAP floor).
    Report A (about 10,000 items) — 15 items change, all ROP down; «raise» inside
    «demand decline» 6 → 0. Demo report: no change (business guard clean).

- **2026-11-18 · The 4-topics view: one supply action in «zero stock /
  running out», and FOB price and currency columns (approved 18.11).**
  Display only; the engine, the recommendations and the SAP file are unchanged.
  - In all three parts of «zero stock / running out»: one action per item, in
    words, with no quantity (a number in the action is adopted unchecked).
    Parameter actions (reorder point / safety stock) belong to «data quality».
    Order: no open purchase → «open a purchase order»; customer waiting and an
    ETA → «give the customer a date: dd.mm.yyyy»; purchase without an ETA →
    «ask the supplier for an ETA»; ETA too late (shelf empty, short this month
    after ETA deliveries, or runs out before the next delivery) → «expedite the
    supplier»; otherwise → «check back order with the manufacturer».
  - The «to order» column leaves the table; it stays in the CSV export.
  - «FOB price» (BZ) with its currency (BE), one column in all four topics:
    the currency sign as everywhere in the tool ($ € ₪), or a small code when
    there is no sign (e.g. SEK), and the code on hover. Two columns did not fit
    «data quality» at 1366px. Prices of 100 and above show without decimals; the exact price is in the CSV, where price
    and currency are two fields and a duplicate «currency» header appears once.

- **2026-11-18 · The 4-topics view: the planner arranges the columns
  (approved 18.11).** Display only.
  - Drag a column header to a new place, or open «columns» to show / hide a
    column, move it earlier / later, or return to the default. Columns that
    are hidden by default (for example «to order») can be shown from there.
  - Saved in the browser, per topic. «Part number» is always shown and first.
    The context rules stay: ETA columns only with an ETA report, «planner»
    only with more than one planner, «status» only under «all».
  - The CSV export does not depend on the arrangement.
  - First in the 4-topics view; the full tool can use the same mechanism later.

- **2026-11-18 · The 4-topics view: an arrivals board, deliveries grouped by
  date in the card, and «first consumption» (approved 18.11).** Display only;
  the engine, the recommendations and the SAP file are unchanged.
  - «Arrivals board» (header button): one row per arrival date in the ETA
    report, only for items that are in one of the four topics (after planner,
    search and filters); dates that passed come first («check if received»).
    A date opens its items; a part number opens the card in its first topic.
  - The card groups ETA lines by date: total units, number of lines and the
    delivery numbers.
  - «First consumption», a sub-category of «consumption deviation»: an item
    never consumed in all the history in the report (11 months and 3 years)
    with consumption in the last full month or the current month. All such
    items, no filter. Action, in words: «check whether to set up planning for
    the item». Without the 3-year columns the rule does not apply. Measured:
    report A 133 items, report B 143 (demo 108).

- **2026-11-18 · Weighted rate for lumpy and sporadic items (RATE_W, approved
  18.11).** For items whose demand pattern is lumpy or sporadic, on the
  six-month path and with all three annual columns, the rate used for the
  reorder point and the supplier risk is 70% the engine rate (six cleaned
  months), 20% last year (without its months already in the window) and 10%
  two years ago (annual column ÷ 12). σ, the SAP `ssMin` floor, the policy
  floor, `rate`, coverage, trend and classification are unchanged. Not on
  smooth items (in the backtest it hurt their coverage) and not on a sharp
  drop (SHARP_DROP sets the rate there).
  - **Backtest** (calibrate on the 8 oldest months, test on lead-time windows
    starting in the 3 latest; two real reports): lumpy — coverage 88.9% →
    88.2% with −6% units in one report, 90.2% → 91.6% with +4% in the other;
    sporadic — 94.1% → 93.0% (−4.5%) and 95.6% → 97.0% (−2%).
  - **Only with a current rate:** an item silent for the last six months keeps
    rate 0 — the weighting never invents demand from earlier years.
  - **The advisory trend numbers** are bounded by the recommendation: «if the
    decline continues» is never above it, «if the rise continues» never below
    (needed now that the reorder point can use another rate).
  - **Measured against main:** report A — 246 reorder points down, 50 up, net
    −633 units (about −$23K and −₪4K FOB); in the SAP update file 11 in / 12
    out, 41 down / 9 up. Report B — 93 down, 211 up, net +221 units (about
    +SEK 217K); in the SAP file 25 in / 15 out, 47 down / 129 up. Demo: 29 items.
  - Rejected in the same study: an empirical quantile of lead-time sums (−4%
    to −8% units, −1 to −2 points coverage); σ measured on lead-time windows
    (no difference); the three-year average alone (coverage −5 points in a
    growing report, +14% stock in the other).

- **2026-11-19 · The 4-topics view: «burning now» strip and a frozen topics row
  (approved 18.11).** Display only.
  - A strip above the topics row, on every topic: customer orders without
    coverage — both kinds (no purchase at all / partial cover) — the same list
    and order as topic 1, without items marked «handled», for the selected
    planner. It shows the count, how many have no purchase, the order value
    per currency, and the three most urgent (red border = no purchase); a click
    opens the card, «to all orders» opens topic 1. Shortages without an ETA are
    deliberately not here (an ETA may open within a day or two).
  - The topics row is larger and bolder, and stays at the top together with the
    strip while scrolling; the table scrolls inside its own area and its header
    row stays visible.

- **2026-11-19 · Neutralizing an item: «general», «seasonality», «campaign»
  (NEUTRAL, approved 18.11).** A neutralized item leaves every work queue, the
  four topics, the «burning now» strip, the SAP update file and the profile-
  change recommendation — in both tools — until the planner cancels it (no
  expiry). It uses the existing mark mechanism (the item goes to «marked»,
  like «campaign» did). Changes:
  - Two new mark types, «neutralize — general» and «seasonality»; «campaign»
    no longer expires after half a year. «Handled» (7 days), «on demand» and
    the other marks are unchanged.
  - The 4-topics view: three buttons in the item card; «neutralized (N)» in
    the header lists them with reason, date and days, and «cancel».
  - The full tool: the two new types in the card and in bulk marking; the
    card says «until you cancel», with no number of days.
  - Saved in the browser, like every mark. The demo report has no marks, so
    the engine output and exports do not change.

- **2026-11-19 · Statistical safety stock for items with consumption (SS_STAT,
  approved 19.11). Replaces «SAP ssMin is not changed by the tool» (31.10).**
  For an item with current consumption (six-month path, rate > 0) the safety
  stock is max(statistical, low-demand policy floor); the SAP `ssMin` floor is
  no longer decisive. Items without consumption in the last six months (rate 0,
  or a rate from the three-year history, including RATE_DECAY items) keep the
  SAP floor, as before. Unchanged: the policy floor, minimum reorder point 1
  (ROP_MIN_ACT and PD→ZM-C), SS ≤ ROP.
  - **SAP update file:** when the proposed SS is below `ssMin`, the «minimum
    safety stock» column carries the proposed SS (otherwise SAP would keep the
    old floor); a row also enters when only the minimum changes. In every row
    SS ≥ the minimum in that row.
  - **Measured against main:** report A — 419 items, −4,257 SS units (about
    −$104K and −₪96K FOB), 419 reorder points down (361 below SAP's current
    value); SAP file 192 → 252 rows, 98 with a lowered minimum. Report B — 344
    items, −9,063 units (about −SEK 1.96M), 344 reorder points down (153 below
    SAP); SAP file 1,365 → 1,356 rows, 112 with a lowered minimum. No SS rises.
  - **Demo:** 284 items with consumption and an `ssMin` (the effective floor
    becomes 0); in 45 of them, where the SAP floor decided before, SS and ROP
    drop. The «SS floor» screen in the full tool goes 52 → 7.

- **2026-11-19 · Supplier-delay assumption lowered to 5% for every material
  type (LTV_5, approved 19.11). Changes the default p of SS_LTVAR (12.11).**
  σ_LT = p × lead time was 25% for imports (Z001) and unknown types, 10% for
  local purchase (Z004). It is now 5% for all three, until σ_LT is measured from
  ETA history. Unchanged: the formula, the 95% service level for active items,
  the exceptions (no consumption in 11 months; decay), the floors and SS_STAT.
  - **Before deciding (main after SS_STAT, two real reports):** at 25%/10% the
    delay term added about 1,170 units (about $32K) in report A and about 3,060
    units (about SEK 770K) in report B, almost all on imports and in a few dozen
    fast, long-lead-time items. Alternatives shown for imports: 20% (about a
    third less), 15% (more than half less), 10% (about 80% less). The planner
    chose 5%, and 5% for local purchase too, so one percentage covers all.
  - **Measured against main:** report A — 149 items, −1,108 units of SS and the
    same in reorder points (about −$31K and −₪1K); SAP file 252 → 254 rows
    (4 in, 2 out). Report B — 264 items, −2,872 units (about −SEK 739K); SAP file
    1,356 → 1,351 rows (14 in, 19 out). No SS rises. Median safety cushion in
    items selling 30+ a month: about 64 → 42 days of sales (A), 30 → 16 (B).
  - **Demo:** 196 items, SS and ROP down (−842 units), none up; one item moves
    «מספר לתקן ב-SAP» → «הפרש קטן מכדי לתקן».

- **2026-11-19 · Supplier-delay assumption raised to 10% for every material
  type (LTV_10, approved 19.11, the same day as LTV_5).** After LTV_5 the
  planner felt 5% was too low, and asked for a simulation on a slow item.
  - **Simulation (the engine itself; 4 units a month, lead time 60 days,
    import, 80% service):** safety stock at 5% / 10% / 25% — steady demand
    1 / 2 / 2, moderate 2 / 3 / 3, volatile 4 / 4 / 4, lumpy 6 / 6 / 7. At 95%:
    steady 2 / 2 / 4, moderate 4 / 4 / 6. In such an item the delay percentage
    moves safety stock by one unit at most; demand variation and the service
    level decide. The planner chose 10% for all material types.
  - **Measured against main (5%):** report A — 63 items, +172 units of SS and
    the same in reorder points (about +$4K and +₪1K); SAP file stays at 254
    rows. Report B — 93 items, +495 units (about +SEK 94K); SAP file 1,351 →
    1,352 rows (2 in, 1 out). No SS goes down. Median safety cushion in items
    selling 30+ a month: about 42 → 45 days of sales (A), 16 → 19 (B).
  - **Demo:** 150 items, SS and ROP up (+236 units), none down.
  - **Test fix found on the way:** the hand-computed oracle in
    `tests/ss-ltvar.test.js` used the plain rate also for RATE_W and SHARP_DROP
    items. It passed only because rounding never crossed a whole unit; at 10%
    one sporadic item did (2.996 against 3.003). The oracle now follows the
    approved rate rule (λ / three-month rate / rateW / rate, and σ from three
    months in a sharp drop), and it also passes against main's engine.

- **2026-11-20 · Supplier-delay assumption raised to 15% for every material
  type (LTV_15, approved 20.11, after LTV_10).** The planner reviewed 10% and
  asked what 15%, 20% and 25% would add, and which items move most.
  - **What was shown:** against 10%, 15% / 20% / 25% add about 260 / 600 / 980
    units in report A and about 680 / 1,490 / 2,380 units in report B. The ten
    items that move most at 15% are all fast, steady imports (50–650 units a
    month, lead time 60–120 days, mostly at 95% service). In report B, items
    with a 60-day lead time had only 11–22 days of sales as cushion at 10%, and
    even at 15% the tool's SS stays well below what SAP holds today. On a
    two-month lead time 10% means a typical delay of 6 days, 15% of 9 days,
    25% of 15 days. The planner chose 15%.
  - **Measured against main (10%):** report A — 81 items, +261 units of SS and
    the same in reorder points (about +$8K and +₪2K); SAP file 254 → 253 rows
    (one out). Report B — 111 items, +678 units (about +SEK 159K); SAP file
    1,352 → 1,350 rows (3 in, 5 out). No SS goes down. Median safety cushion in
    items selling 30+ a month: about 45 → 50 days of sales (A), 19 → 22 (B).
  - **Demo:** 170 items, SS and ROP up (+353 units), none down.
  - **Tests:** besides the p table, `tests/statuses.test.js` holds an exact
    control value for an active sporadic item; at 15% its SS is
    ⌈66.55⌉ = 67 (was 66) and its ROP 120 (was 119). The expected values were
    updated with the computation beside them.

- **2026-11-20 · The full tool: the planner arranges the columns, and an
  optional «FOB price» column, as in the 4-topics view (COL_ORDER / FOB_COL,
  approved 20.11).** Display only; the engine, the counters, the SAP file and
  the default Excel export are unchanged. This is the first of four PRs that
  bring the 4-topics display features to the full tool (next: the arrivals
  board and ETA by date in the card; «first consumption»; one supply action
  in words for «zero stock»).
  - **Column order:** ↑ / ↓ beside every shown column in «columns», or drag a
    header in the table, in the work tables and in the movements table. Saved
    in the browser, per view, in the same list the picker already keeps.
    «Part number» stays first and cannot move; so do the selection box and the
    movements dot. A column width set by hand moves with its column; dragging
    the width handle does not move a column. «Back to default» restores the
    original order.
  - **«FOB price»:** offered in the picker of every table, in no default. The
    unit price (BZ) in the item's currency, in the same format as the 4-topics
    view; «—» when there is no price. Sortable. Screen only: it does not go to
    the «view» sheet or the movements sheet (decision 1.11: no new columns in
    the full tool's Excel).
  - **The «view» sheet** keeps following the screen: the shown columns in the
    shown order, as it already did with show / hide.
  - **Fixed on the way:** a column ticked in the picker now lands right after
    its nearest preceding column in the tool's column order («FOB price» after
    «value»). Before, every ticked column landed right after the part number,
    because «model» sits second in every default but last in that order.

- **2026-11-20 · The full tool: an arrivals board, and deliveries grouped by
  date in the item card, as in the 4-topics view (ARRIVALS_FULL, approved
  20.11).** Display only; the engine, the counters, the SAP file and the Excel
  exports are unchanged. The second of the four PRs.
  - **Arrivals board:** a «arrivals board» button in the header of «purchasing
    and deliveries» replaces the table with the board; a second click brings
    the table back (the planner's choice: a button there, not a new door in
    the rail). Leaving the screen, or picking a station on the band above it,
    also brings the table back.
  - **Which items:** every item that has lines in the ETA report, after the
    search and the filters (the planner's choice; the 4-topics view shows only
    items in its four topics). One row per arrival date: number of items and
    units. Dates that passed come first, marked «check if received». A date
    opens its lines (part number, description, quantity, delivery, purchase
    order, supplier), largest first; a part number opens its card. Without an
    ETA report the board says so and offers the upload.
  - **The card:** «deliveries by date» — one line per date with the total
    units, the number of lines and the delivery numbers; a date that passed is
    marked «check if received». The same list as the 4-topics card. Items with
    no open purchase and no ETA lines get no such section.

- **2026-11-20 · The full tool: «first consumption» (FIRST_FULL, approved
  20.11).** Display only; the engine, the classifications, the work queues,
  the SAP file and the existing counters and exports are unchanged. The third
  of the four PRs.
  - **The rule:** the same as in the 4-topics view — an item never consumed in
    the report's history (not in the 11 months and not in the 3 years) that
    now has a first consumption, in the last full month or in the current
    month. Without the 3-year columns «never» cannot be said, and the rule
    does not apply. All such items, with no further filter: the question is
    continuity — whether to set up planning for the item.
  - **Where:** a door in «planning and MRP», right after «demand decline»,
    with a counter (the planner's choice: a door in the rail, not a header
    button and not the card only). The full tool now has 27 screens.
  - **The list:** part number, model, description, consumption in the last
    full month and in the current month (screen only, decision 1.11), free
    stock, open purchase, MRP type and classification; largest consumption
    first. The «view» sheet of this screen carries the existing column types
    only.
  - **The card:** «first consumption: N units in the last full month / M in
    the current month. No earlier consumption — not in the 11 months and not
    in the 3 years in the report. Check whether to set up planning for the
    item.» Shown with the peaks and drops in the history.
  - **Measured:** report A — 133 items (68 slow stock, 24 no action, 15 OK…;
    45 with an open purchase, 47 with no free stock); demo — 108 items.

- **2026-11-21 · The full tool: one supply action in words in the shortage
  screens, as in «zero stock» of the 4-topics view (SHORT_ACT_FULL, approved
  21.11).** Display only; the engine, the recommendations, the counters and
  the SAP file are unchanged. The last of the four PRs.
  - **Where:** the «next action» column in «shortages to handle» and in
    «purchasing and deliveries». It now says one supply action in words, with
    no quantity — the same rule as the 4-topics view: no open purchase → «open
    a purchase order»; customer waiting and an ETA → «give the customer a date:
    dd.mm.yyyy»; purchase without an ETA → «ask the supplier for an ETA»; ETA
    too late → «expedite the supplier»; otherwise → «check back order with the
    manufacturer». A number in the action is adopted unchecked; the quantity is
    set against the supplier and the stock.
  - **Not changed (the planner's choice):** the item card keeps the decision
    with its quantity, and the other screens keep the engine's sentence. The
    Excel export keeps the engine's full sentence in every screen.
  - **«Quantity to order»** leaves the default columns of «by supplier» (as
    «to order» left the 4-topics table). It stays in the column picker and in
    the «all data» sheet. The «view» sheet of «by supplier» no longer carries
    it — the planner approved this one export change.

- **2026-11-21 · ZM-C, stage 2 of the profile screen (ZMC_PR2; the decisions
  were closed earlier, the column list was approved 21.11).** The engine, the
  profile states, the rail counter, the SAP file and the 4-topics view are
  unchanged.
  - **Review instead of silence:** a PD → ZM-C candidate whose simulation found
    a reason (tools/accessories group, manual «on demand» mark, inactive status,
    missing lead time, no service-level column, missing or duplicate source row,
    ROP and SS of 0, or SS of 0) is shown as «check», with the reason in «why».
    It is no longer shown as «raise», and it does not silently stay PD.
  - **Two tabs:** «raise to ZM-C» and «downgrades and waiting».
    - Raise: part number · model · description · recommendation · why · net
      consumption 12 months · months with consumption · ROP after ZM-C · SS
      after ZM-C · free stock · in transit. «Profile today / proposed» are not
      shown there: it is always PD → ZM-C.
    - Downgrades and waiting: as before (today · proposed · months ·
      recommendation · why · free · in transit), without the simulation.
  - **Export:** only the «view» sheet of this screen changes. It carries the
    open tab, with the same columns in the same order, and the simulated ROP
    and SS are exported with «(simulation)» in their headers, so that nobody
    uploads them to SAP by mistake.
  - **The reason «ROP≥2 and SS=0»** was checked before any rename: since
    SS_LTVAR a candidate gets there only with no consumption in the 11 months
    (all of it in the current month, the rate from the 3-year window). The
    internal key stays; the wording now says this.
  - **Measured:** report A — 36 raise candidates (27 «raise», 9 «check»: 4 ROP
    and SS of 0 with no consumption in six months, 2 tools/accessories, 2 too
    little consumption, 1 SS of 0) and 7 downgrade items (all «waiting»).

- **2026-11-21 · Formal purchasing and inventory-planning terms, and the rail
  arranged by the action at the end (TERMS, stage 1 of 2).** Names and
  placement only: every count, list, Excel export and SAP file is unchanged
  (business-guard on the real report: 0 differences).
  - **Eight areas, in this order:** exceptions to handle («חריגים לטיפול») ·
    shortages and uncovered customer orders · purchase-order follow-up ·
    planning parameters (MRP) · excess, slow-moving and dead stock · missing
    master data · item catalog · implementation control («בקרת יישום»).
  - **Moved:** «ROP short of lead time» and «ROP below recommended» from
    purchasing to planning parameters; overdue deliveries from data quality to
    purchase-order follow-up; «demand rising» joins «demand falling», the two
    SAP minimum-safety-stock lists, first consumption and the MRP-type change
    in the «periodic review» group (the tool never changes minimum safety
    stock, and the trends are advisory); «handled» and «applied in SAP» to
    implementation control.
  - **Terms:** Hebrew with the abbreviation in brackets — «נקודת הזמנה (ROP)»,
    «מלאי ביטחון (SS)»; SAP's own «מלאי ביטחון מינימלי» instead of «floor» or
    «minimum»; «סוג MRP» for PD / ZM-A/B/C; the value of excess stock is
    «שווי עודף» on screen.
  - **The rail shows a short name** (the counter must stay visible at 1366,
    where the rail is 186px); the screen title and the tooltip carry the full
    name.
  - **«Item catalog» has no counter and no red mark** — it is search, not a
    work list.
  - **Not in this stage, on purpose:** Excel column headers, engine category
    names and «why» texts, and the 4-topics view keep their wording — changing
    them changes the exports and needs its own declaration.
  - **Stage 2 (approved 21.11, not yet built):** one parameter-update list
    equal to the SAP file, with the old doors as reason filters; the 180
    delivery follow-up items move to purchase-order follow-up; missing master
    data appears only in its own area. These change counts and will be measured
    and declared in their own PR. The 57 items where the tool suggests raising
    ROP on stock it classifies as excess or slow are examined first.

- **2026-11-21 · TERMS, stage 2: one parameter list equal to the SAP file,
  supplier expediting in purchasing, and missing master data that is really
  missing.** Screen membership and rail counts change; the engine (every item
  field, every queue) and the SAP files are unchanged (business-guard on the
  real report: items and queues identical; the parameter screen's SAP file is
  the same 256 rows).
  - **«המלצות לעדכון פרמטרים» = exactly the SAP mass-update file**
    (`sapMassUsable`): 444 → 256 on the real report. The 180 delivery
    follow-up items left it, and so did items that have no SAP row.
  - **Reason filters instead of doors:** «ROP short of lead time», «ROP below
    recommended», «ROP above recommended», «safety stock to update» and
    «parameter above 3-year sales» are buttons above the list, each with its
    count. The doors `ropGap`, `ropThin` and `over3y` were removed (their
    dedicated screens, including the «months without stock» column of the
    ROP-gap door, are gone by this decision).
  - **«זירוז ספקים» (supplier expediting)** — a new door in purchase-order
    follow-up: the engine's follow queue (customer waiting, shelf empty, a
    purchase order covers it). 180 items on the real report. It uses the
    shortage-screen columns and the expediting report.
  - **«נתוני אב חסרים» shows only a missing lead time or service level:**
    235 → 1 on the real report. Correction to stage 1: the engine's
    «quality» queue held every ROP/SS gap (194) and «small difference» (40) —
    those were never missing data; they stay in the parameter list.
  - **Decided, not yet built:** an item classified as excess or slow stock
    whose stock still covers more than 12 months above the suggested ROP gets
    no «raise ROP» (57 items on the real report, 24 of them in the slow/dead
    SAP file); the card says «fine for now — returns when stock falls». It
    changes the SAP file and will come in its own PR.

- **2026-11-21 · No brand line under the tool name; «אין פרמטר לשנות».**
  The line «תכנון מלאי חלפים · ZT ולינק אנד קו» under «Inventory Planner» was
  removed — the tool is used by others too. The build stamp, the only way to
  see which version the browser serves, moved to the «עזרה ועוד» menu. The
  excess-stock door «ללא פעולה» (stage 1) is renamed «אין פרמטר לשנות»: «ללא
  פעולה» is an engine category shown in the same table, with a different
  meaning. Display only (business-guard: 0 differences).

- **2026-11-21 · Design review, round A (display only; approved «בצע את
  כולם»).** business-guard on the real report: 0 differences.
  - «מצב טיפול» is empty for an unmarked item (it said «חדש», as did «ותק»,
    with another meaning). The export keeps «חדש».
  - «שווי» shows «—» when there is no FOB price or no missing units, instead
    of «$0».
  - The screen subtitle is one short full sentence; the full explanation is
    in the tooltip. The jargon «רונגים» is gone, and the parameter-list and
    missing-data subtitles now match TERMS stage 2.
  - The red dot on a rail area is gone; the red count says the same.
  - The top bar shows the planner only; the two counts were the rail's
    counts again (DESIGN.md updated).
  - Card tags use the theme surface, so they are readable in dark mode.
  - «כיסוי החודש» stays: the bar tells ordered-without-date (hatched) from
    not ordered (solid). Only the «0%» label is muted.

- **2026-11-21 · Design review, round B: a calmer item card (display only).**
  On top: the decision, the numbers, up to two reasons and «טופל». More
  actions, «also in…» and the remaining reasons are in one fold, «עוד N
  פרטים», closed by default; nothing was removed. The MRP tag reads «סוג MRP:
  …»; the stock-age tag shows only when the age is not «active». Measured on
  the real report (100 items from four screens): the «טופל» button moved up
  by a median of 72px (up to 174px), and the chart starts 72px higher.
  business-guard: 0 differences. The chart keeps its dark surface in light
  mode — a recorded decision (CHART_SURF: one surface, validated palette).

- **2026-11-22 · Design review, round C: «מעקב רכש» opens on all open
  purchasing, by supplier (approved).** The screen opened on items that no
  known shipment covers — every one of them also in «shortages and customers»
  (86 of 86 on the real report). Now: every item with an open purchase order,
  grouped by supplier; inside a supplier, customer waiting first, then the
  largest shortage, then the open quantity. Columns: open purchase · arrival ·
  stock · customer demand · forecast shortage · classification. The supplier
  row says units on open purchase and how many have a customer waiting.
  - **Counts and exports (measured on the real report):** the rail count and
    the screen 86 → 1,214; the «view» and «all data» sheets of this screen
    follow the list; the SAP file from this screen 9 → 112 rows (the
    parameter rows among the visible items) and a slow-stock file now exists
    for it. Every item field and queue is unchanged.
  - **Kept:** the strip still selects the shortage table (no coverage · this
    month · will return), and the «כל הרכש הפתוח» button brings the list back.
    The supplier e-mail draft stays an inquiry about what no known shipment
    covers, also on the default selection.

- **2026-11-22 · HOLD_EXCESS — no parameter raise on stock that covers a year
  (approved 21.11; safety stock too, approved 22.11).** An item classified as
  excess or slow stock, with a rate, whose stock (free + open purchase)
  covers more than 12 months above the calculated reorder point: no «raise
  reorder point» and no «raise safety stock» until the stock falls. The
  official recommendation (suggested ROP / SS, and therefore the SAP file) is
  the value in SAP; a reduction is not held, and suggested SS never exceeds
  suggested ROP. The card says «fine for now» with the calculated values.
  - **Measured on the real report:** 63 items (34 excess, 29 slow) — 41 ROP
    raises and 38 SS raises held. The slow/dead SAP file 511 → 485 rows;
    «demand falling» 118 → 114 and «demand rising» 126 → 121: the two
    advisory numbers follow the held ROP (the damped one never above it, the
    raised one never above it during a hold), so a held item is not told to
    raise there either. The «two clocks» line, which explained a raise, is
    removed from a held item. Every other item is unchanged.
  - **Excel:** the «suggested ROP / SS» columns and the two damped-rate
    columns follow the new values; declared cell by cell in
    `tests/export-expected.json` (synthetic data, 27 items and their copies).

- **2026-11-23 · The tool's Excel file, reorganized (XLS_REFORM, approved
  23.11).** Readers: the planner, purchasing / buyers, and management. The
  «ייצוא לאקסל» file, from every screen:
  - **Sheets, in order:** «סיכום» · «התצוגה» (as before — the screen's
    columns) · «ללא שינוי פרופיל» (profile screen only, as before) ·
    «נתונים עיקריים» · «פירוט מלא» (last).
  - **«נתונים עיקריים»** replaces the 59-column «כל הנתונים»: 21 columns in
    groups (a group row above the header) — פריט: מק״ט · תיאור · דגם · ספק ·
    סיווג · הפעולה הבאה; מלאי: מלאי פנוי · הזמנות לקוח; רכש: רכש פתוח ·
    אספקה קרובה (תאריך) · זמן אספקה (ימים); פרמטרי תכנון: צריכה חודשית ·
    חודשי כיסוי · נקודת הזמנה SAP / מוצעת · מלאי ביטחון SAP / מוצע;
    כמויות: כמות להזמנה · כמות חסרה; שווי: שווי עודף · מטבע.
  - **«פירוט מלא»:** מק״ט, תיאור, and every other column of the old sheet,
    in its order. No column is lost.
  - **No value changed.** Every cell is the old sheet's cell for the same
    item, under a new name where renamed (סטטוס → סיווג, קצב חודשי → צריכה
    חודשית, ROP/SS בSAP / מוצע → נקודת הזמנה / מלאי ביטחון, …). The one new
    column, «הפעולה הבאה», is the first action — the same text as in
    «התצוגה».
  - **«כסף תקוע (₪)» → «שווי עודף», with «מטבע» beside it.** The amount was
    always in the item's own currency, not shekels; the heading said ₪.
  - **«סיכום»:** the screen, filtered or not, item count, report date, base
    month, export date, and the excess value per currency — each currency
    separately, no conversion and no cross-currency total.
  - **Movements sheet:** only from «תנועות אחרונות» (there it is «התצוגה»);
    before, every export carried thousands of movement rows.
  - **File name:** the screen's name in Hebrew and the date, «מסונן» when
    filtered — e.g. «פרמטרי תכנון (MRP) 2026-11-23.xlsx» (was
    Inventory_month_2026-11-23.xlsx).
  - **Formatting:** right-to-left, a frozen header row with an autofilter,
    widths by content, thousands separators (whole numbers #,##0; fractions up
    to two decimals; value columns whole). Part numbers are not formatted.
  - **The expediting report:** same content, sheets and widths — and the
    same formatting. In «לפי ספק» the filter is on the table under the
    warning lines, with no frozen rows (it would freeze the warnings).
  - **SAP files:** unchanged (SAP upload format — no right-to-left, no frozen
    rows, no filter).
  - **Proof:** `tests/export-expected.json` declares the new structure
    (XSTRUCT) — every new column mapped to its old column, the movements sheet
    declared dropped; the CI comparison against main checks every value item
    by item on 20,000 rows: 0 cells changed. `tests/xlsx-reform.test.js`
    checks the structure, the values against XCOLS, the summary and the
    formatting in the downloaded file's bytes (Worker and in-page).

- **2026-11-23 · Terms, stage 3 — «שווי עודף» on screen too, and the
  classification name (TERMS3, approved 23.11).** Labels only; no number, no
  rule and no list moved.
  - **«כסף תקוע» → «שווי עודף»** in table columns (catalog, excess screens),
    the item card's number and its reason lines, and the help texts — the
    same word as the Excel file (XLS_REFORM). The amount is still in the
    item's own currency, never converted or summed across currencies.
  - **«למה הכסף תקוע» → «סוג העודף»**, **«% מצטבר מהכסף» → «% מצטבר מהשווי»**.
  - **The classification «מספר לתקן ב-SAP» → «עדכון פרמטרים».** The same
    engine branch (paramFix), the same items; the name matches «פרמטרי תכנון
    (MRP)» and «המלצות לעדכון פרמטרים». It shows in the «סיווג» column, the
    filter, the card tag and the exports.
  - **Exports:** the «סיווג» cells of these items, and the «שווי עודף»
    header of «התצוגה», declared exactly in `tests/export-expected.json`.
    SAP files unchanged.

- **2026-11-21 · «check» in the 4-topics view too (ZMC_TOPICS, approved
  21.11).** The same status as the full tool's profile screen: a PD → ZM-C
  candidate whose simulation found a reason shows «check» with the reason —
  in the «profile change» column of «data cleanup», in its action («check
  profile: PD → ZM-C»), in the item card («check — do not change the profile
  automatically», with every reason) and in the topic's CSV — two columns:
  «שינוי פרופיל» («PD → ZM-C · check») and «פעולה בנושא» («check profile:
  PD → ZM-C»); every other cell, row and topic of the CSV is unchanged.
  Before, these showed «raise». The topic's items, its counters and the
  profile states are unchanged. Measured: report A — 9 of the 36 candidates;
  report B — 78 of 88 (51 tools/accessories, 21 ROP and SS of 0 with no
  consumption in six months, 6 too little consumption).

- **2026-11-21 · The shipment number from the ETA report (ETA_SHIP, approved
  21.11).** The ETA report has two numbers: «משלוח», the shipment (column A in
  the planner's sheet), and «אספקה», a 10-digit delivery. One shipment carries
  several deliveries (an older real ETA file: 8 shipments, 80 deliveries, up
  to 32 in one shipment). The tool read only «אספקה» and showed it under the
  heading «משלוח».
  - **Now:** «משלוח» is read by its header (in any column), and the shipment
    number replaces the delivery number on screen, in both tools: the arrivals
    board, the item card («arrivals by date»), and the tooltips of «הגעה» and
    «מכוסה ברכש» (full tool) and of «אספקה הבאה (ETA)» and «אספקה עד סוף
    החודש (ETA)» (4-topics view).
  - **A file without «משלוח»** — and an ETA report saved before this change,
    until it is uploaded again — shows the delivery number under «אספקה».
  - **Screen only, by the planner's choice:** no export changed (Excel, the
    expediting report, the 4-topics CSV, SAP). The «מסמך רכש / אספקה» column
    of «הזמנות רכש באיחור» stays as it is, because it is exported.

- **2026-11-22 · Small cleanup after ZMC_TOPICS and TERMS (approved 22.11).**
  - **4-topics item card:** for a PD → ZM-C candidate whose simulation found a
    reason, the first sentence («מה הבעיה») says «לבדוק לפני שינוי פרופיל מ-PD
    ל-ZM-C:» with the reasons, instead of «מומלץ לשנות פרופיל…». A sound
    candidate reads as before. Screen only.
  - **The engine's action sentence** for a PD upgrade now points to the
    full tool's screen by its current name: «להעלות פרופיל ל-ZM-C — ראה «שינוי
    סוג MRP»» (it said «שינוי פרופיל MRP», the name before TERMS). The sentence
    is not in any full-tool Excel export; in the 4-topics CSV it changes the
    «פעולה» column only — report A: 33 items in «data cleanup» and 2 in «first
    consumption»; report B: 85 and 18. Same rows, same order; nothing else
    moves (business-guard: items' «act» field only).

- **2026-11-23 · Reduced view (4 topics): four changes from its new users
  (approved 23.11).** One PR each, smallest first:
  1. **«מצב המלאי (SAP)» first in the item card** (TP_STOCK_TOP): the strip
     (customer · free · open PO · in transfer · gap) and the total stock open
     the card, above «מה הבעיה»; «last movement» stays below the decision.
     Screen only.
  2. **«עדכון SS ו-ROP» split in three:** «להעלות ROP/SS» (nothing goes down,
     something goes up), «להוריד ROP/SS» (nothing goes up, something goes
     down) and «מעורב» (opposite directions). Report A: 71 / 150 / 32; report
     B: 814 / 513 / 23. The topic's total is unchanged.
  3. **Sort and filter in every table header, as in the full tool:** a popup
     with sort, text search, a value list (text) or a min–max range
     (numbers). The «סינון» button stays. The arrivals board: sort only.
  4. **A fifth tab, «כל הפריטים»:** every item in the report, searchable by
     part number or description, with the full catalog's columns and a
     «נושא» column (which of the four topics the item is in, if any).
  5. **(Asked 23.11, after the four.) «טופל» and on to the next item:** a
     «✓ טופל» button in the item card marks the item handled and opens the
     next one in the list; «✓ טופל» in the row of the open item keeps the card
     open on the next item instead of closing it. The D key does the same.
     «✓ טופל» asks for an optional note (Enter marks, Esc cancels; the D key
     marks without asking). When the mark expires and the item returns, the
     card says «marked handled on … : note» and the row carries 📝 with the
     note. «טופלו» lists the newest first, with time, note and days left.
  6. **(Approved 23.11, its own PR after measuring.) A handled item returns
     early when it gets worse:** the free stock and the shortage are saved
     with the mark; if a later report shows less free stock or a larger
     shortage, the item returns at once, marked «worse since marked». This
     changes lists and counts in both tools.
     **Rule chosen 24.11 (HANDLED_WORSE):** "less free stock" means the free
     stock *ran out* (above 0 when marked, 0 now), not any drop. Any drop
     would have returned 142 of 717 handled items after one simulated week of
     normal consumption (report A); the chosen rule returns 3. The shortage
     is the customer orders not covered by free stock and open POs. Old marks
     without the saved figures behave as before until they expire.

Details, numbers and open items: `docs/PROJECT-STATUS.md`.

- **24.11 — R3Y_NORAISE: a 3-year rate never raises ROP.** The planner noted
  that the 3-year window inflates ROP and risks excess stock. For an item
  with 3 units or fewer in the last 11 months (rate from the 3-year window),
  the suggested ROP may stay or go down but never exceed the ROP in SAP; SS is
  cut to ROP when needed. The rate, cover and classification are unchanged.
  Measured against main: report A — 62 items, −100 units of ROP, «עדכון
  פרמטרים» 231 → 202, the month SAP file 253 → 225 rows; report B — 188 items,
  −233 units, 1,070 → 897, 1,350 → 1,170 rows. Details: `docs/ROP-SS-POLICY.md`.
- **25.11 — PD_ONE_MONTH: a PD → ZM-C candidate sold in one month only goes
  to «לבדוק».** The planner noted that a candidate whose consumption came from
  a single month is often not moved, and the «להעלות» list carries that noise.
  Chosen (four questions): such a candidate moves to «לבדוק» with the reason
  «consumption in one month only»; two months or more counts as spread; a
  sale in earlier years (last year outside the 11-month window, or two years
  ago) counts as recurring and keeps «להעלות»; both tools. The reason is the
  last one listed, so an item already under review keeps its main reason.
  Measured: report A — «להעלות» 27 → 24, «לבדוק» 9 → 12; report B — 10 → 7,
  78 → 81. The candidate list and its count do not change.
- **25.11 — the 4-topics view: note box, search dropdown, SAP paste (screen
  only).** The note from an earlier «טופל» is a coloured box at the top of the
  card, above the stock section (large bold note, date below; red when the
  item got worse). Search uses the full tool's engine — the same cleanup of
  hidden direction marks, zero-width characters, spaces, hyphens and dots that
  come with a part number pasted from SAP — and opens a dropdown of the best
  matches across the whole report, each with its topic; Enter or a click opens
  the card (in the item's first topic, or «כל הפריטים»). The card also shows
  the unit FOB price, in the item's currency, in the stock-section heading
  («מחיר FOB חסר» when missing). No calculation, count or export changes.

- **25.11 — profile «ללא שינוי פרופיל» and neutral marks get a note; a PD → ZM-C
  exclusion lifts on a new sale.** Chosen (four questions): «ללא שינוי
  פרופיל» asks for an optional note in both tools; in the 4-topics view the
  card moves on to the next item, like «טופל». The note shows in the
  «ללא שינוי פרופיל» list, its sheet and the card. Neutral marks («כללי»,
  «עונתיות», «קמפיין») ask for an optional reason, shown in «מנוטרלים» and in
  the card. A «ללא שינוי פרופיל» on a PD item (the PD → ZM-C recommendation)
  stops being active when the report's last sale date is later than the day
  of the exclusion — the recommendation returns with «בוטל — מכירה חדשה»;
  excluding again takes a new date. Exclusions of other recommendations stay
  until undone by hand. Without stored exclusions nothing changes.

- **29.11 — the 4-topics view: reset, no planner picker, more columns, a clear
  button (screen only).** «⟲ איפוס סינונים» clears the search, the
  sub-category, «סינון» and the header filters in every topic (shown only
  when something is active). The planner picker is removed from the bar
  (filter by the «מתכנן» header instead). «עמודות» offers the full tool's
  columns too (same value and cell; sort and filter in the header). The search
  box has a ✕. The topic CSV does not change.

- **29.11 — TP_ZERO_SPARSE: zero stock with sparse demand joins «מלאי 0
  עכשיו» (4-topics view only).** Chosen (three questions): a stock-managed
  item with an empty shelf, fewer than 3 units in the last 12 months (11
  months plus the current one), 3 units or more in 3 years and no open PO
  joins «מלאי 0 עכשיו», after the urgent items, with «להחליט אם לחדש מלאי».
  It has no rate, so the full tool's «חוסר» does not list it, and that stays.
  The card also shows consumption by year (this year, last year, two years
  ago) for every item with yearly columns. Measured (report of 25.11):
  «מלאי 0 עכשיו» 82 → 87, the topic 106 → 111.

- **29.11 — the 4-topics opening screen (screen only).** Before a report is
  loaded: two upload areas, «ZMRP — required» and «ETA — optional» (click or
  drop), what will appear, and the demo data. After loading, the view lands on
  «סקירה»: per topic, the list length and its sub-categories with the same
  numbers as the tab and the tiles; a click opens it. A link with a topic in
  the address still opens that topic. Above the table, the topic line, the
  ETA notice and the keyboard shortcuts share one row (the first row moved
  from about 350px to 284px at 1440×900). No money totals, as in the rest of
  the view.

- **29.11 — stock in transfer is already inside free stock (TRANSFER_IN_FREE).**
  In our SAP report «מלאי פנוי» already includes the stock in transfer (in the
  25.11 report, every one of the 19 items with transfer has free ≥ transfer).
  The tool added the two, so the same units were counted twice. Coverage is now
  free + open PO: `avail = max(0,free) + max(0,po)`, and `covA` follows. «בהעברה»
  stays visible as «מתוך הפנוי» and is no longer «בדרך» or a purchase. Real
  report impact: 19 items change «זמין לכיסוי», 2 of them also «כיסוי»; no
  queue, screen, counter or SAP file changes. Approved by the planner:
  «כן, לתקן (מומלץ)».

- **29.11 — stock in transfer is not available: subtracted from free stock
  (TRANSFER_OUT_FREE).** The planner compared SAP MD04 for PN-07: warehouse
  stock 10, transfer stock 1, total stock 9, while the ZMRP report shows free
  stock 10 (and total 10). The unit in transfer is inside the report's free
  stock but cannot be used. The tool's free stock is now
  `free = max(0, freeSAP − transfer)` (a free stock of 0 or below stays as
  is), and everything built on free follows (coverage, shortage, excess).
  «בהעברה» is shown as «לא זמין». Real report impact (25.11): free stock and
  «זמין לכיסוי» drop in the 19 items with transfer (3 of them to 0), shelf
  coverage changes in 2, the 3-year coverage in 5, the explanation in 4, and
  the excess value of one item drops slightly; no queue, screen counter or SAP
  file changes. Approved by the planner: «כן, למדוד ולפתוח PR».

- **29.11 — four more neutralization reasons (NEU_REASONS).** Besides «כללי»,
  «עונתיות» and «קמפיין», an item can be neutralized as «אביזרים», «כלי עבודה»,
  «צריכה חד״פ» or «ערך גבוה». Same behavior as «כללי»: no expiry, out of all
  queues, the four topics and the SAP update file in both tools until undone,
  an optional note, listed under «מנוטרלים». Nothing changes for items that
  are not marked with a new reason.

---

# Summary

Inventory Planner is a working-capital and inventory-management tool.

Financial calculations are based on:

- BZ (FOB Price)
- Quantity

The system does not use selling price (BX) as part of inventory planning decisions
(it is read only to work out the exchange rate of the matrix, MX_COST, 2027-01-02).

BZ is the single financial source of truth.

- **2026-12-02 · Design critique, round 1: readability and «סמן כטופל»
  (CRIT-1, approved 2.12).** From the first Impeccable critique (26/40).
  Display only; no number, rule, list or export moved.
  - **The row action «✓ טופל» → «סמן כטופל».** A green pill with a check and a
    past-tense word on every catalog row read as "already handled". Now a
    neutral button that names its action, green only on hover/focus. In the
    catalog (part-number cell) it shows only on the hovered, selected or
    focused row; Tab reaches it and shows it. Same action, same undo, same
    shortcut (D). The green ✓ «טופל» stays for items that really are marked.
  - **Dark mode:** the marking buttons in the item card had a dark background
    and no text color — black on dark, 1.38:1. Now 8:1 or more.
  - **Rows below the threshold in the excess screens:** were faded with
    opacity .62 (2.6:1 on the value, 3.4:1 on model and description). Now a
    lighter text color, 5:1 or more, in light and dark.

- **2026-12-02 · Design critique, round 2: the SAP export moment (CRIT-2,
  approved 2.12).** The one file that changes something real. **The file's
  content is unchanged** — only what the window says before it and the message
  after it.
  - **Screen name:** the window names the screen as the rail does (it said
    «החלטות היום», an internal name, on every screen).
  - **Nothing marked:** it says the file is built from the whole view; with
    items marked, it says so and points to «קובץ SAP לנבחרים».
  - **What the file changes:** ROP and SS — up / down / unchanged — counted
    from the very rows in the file, three sample rows («ROP מ-16 ל-44»), and
    «the file changes nothing in SAP until you upload it».
  - **After the download:** the message carries the file name, the same
    sentence, and a «בקרת יישום» button (where an upload shows up after the
    next report).

- **2026-12-02 · Design critique, rounds 3–4: icons, navigation, action bar,
  colors (CRIT-3/4, approved 2.12 — «calm and professional», collapse the
  periodic group).** Display only; no number, rule, list or export moved.
  - **Icons:** one inline SVG set (24 grid, 1.75 stroke, currentColor) in the
    rail and the action bar, instead of mixed Unicode glyphs (◱ ⚠ ⇄ ◆ ❤ ⚒ ☰ ⭳ ⇪
    ☎ ✉ ◷ ▦ ⚑). «מלאי עודף ומת» is an archive box, not a heart. Rail icons are
    monochrome; the active area takes the accent.
  - **Navigation:** «בקרה תקופתית» collapses to one row (17 → 11 visible rail
    links on «פרמטרי תכנון»); it opens on click and is always open while you
    stand on one of its screens. A «דלג לרשימה» skip link, `aria-current` on
    the active screen, the hidden file input out of the Tab order, and «?»
    opens the keyboard shortcuts at every width (the hint strip is hidden at
    1366).
  - **Action bar:** at 1366 every export button keeps a word («אקסל», «SAP»,
    «זירוז», «מייל», «הגעות») instead of an icon alone. On «מעקב רכש» the
    secondary actions (expediting, supplier mail, arrivals) are quiet buttons;
    nothing was hidden. Reason chips that filter nothing (0 items, or equal to
    «הכל») are not shown unless active.
  - **Colors:** one accent — petrol — for selection, focus, the active area
    and the logo (the yellow «shelf» mark and the old blue were two accent
    systems). «חדש» is gray, not green. The uncovered part of the coverage bar
    is a softened red; full red stays on the shortage number. Money totals in
    group headers are in ink, not the classification color.
  - **Foreign components:** the dark strip on «מעקב רכש» and the dark chart
    panel in the item card now follow the work area — light in light mode,
    dark in dark mode. The chart has a validated palette for each surface
    (`tests/contrast.js` checks both). This replaces CHART_SURF (one dark
    surface in both modes, recorded 21.11).

- **2026-12-02 · Design critique, rounds 5–7: status, empty states, filter
  panel, card, «since the last report» (CRIT-5/6/7, approved 2.12).** Display
  only; no number, rule, list or export moved.
  - **Status pill:** «ZMRP · בסיס ספטמבר 2026 · 900 פריטים» — one number when
    every row was read; both numbers and ⚠ when not (as before). The base
    month's source shows only when chosen manually or unverified; the rest is
    in the tooltip. It no longer truncates.
  - **Empty states give a way out:** «טען דוח ETA» where the screen is empty
    for lack of an ETA report, «נקה סינון» where a filter hides everything.
    «הזמנות רכש באיחור» without an ETA report shows «—» with an explanation,
    not 0 — zero as data and zero as missing data are two states (principle 4).
    The count itself (navCount) is unchanged.
  - **Filter panel:** Esc closes it on desktop too (after a card, menu or
    dialog), and moving to another screen from the rail closes it.
  - **Item card:** red only on «פער» — «לקוח» is ink. The card header (part
    number, description, tags) stays pinned while scrolling, with the tabs
    below it.
  - **«מאז הדוח הקודם»:** a row at the top of «חריגים לטיפול» — «נכנסו לתור N
    · החוסר גדל M» — from the history the tool already kept (hNew / hWorse).
    A click narrows the list; «הכל» brings it back; it resets when you leave
    the screen. A view filter only: the rail count and every classification
    are unchanged. On the first upload there is no «previous», so no row.

- **2026-12-02 · A new home screen: «ככה נראה היום» (HOME_DOORS, approved
  2.12 — direction «four doors», step 1 of a gradual move).** After three
  rounds of sketches (tables, monday-like boards, then calm full-screen
  directions), the planner chose four colour panels — one big number and one
  sentence each — and a gradual path: the home screen first, the visual
  language across the tool only after living with it.
  - **What it is:** shown over the work area after a report loads. Four
    panels: «דברים שמחכים להחלטה שלך» (חריגים לטיפול, the large one),
    «משלוחים לזרז מול ספקים», «פרמטרים לעדכן ב-SAP», «פריטים בעודף, איטי או
    מת». Each number is navCount of that area — the same number as the rail —
    and a click opens the existing list. A line says what changed since the
    previous report (or that this is the first one).
  - **Getting past it:** «ישר לרשימה», Esc, or any panel. «לפתוח תמיד ישר
    לרשימה» remembers the choice; clicking «Inventory Planner» opens the
    screen again at any time.
  - **Not shown** with ?nobrief (tests) or in the 4-topics view.
  - **Unchanged:** every screen behind it, and every calculation, list,
    count and export (business-guard: 0 differences).


- **2026-12-02 · The seven open critique items, and one colour per area
  (OPEN7 + AREA_COLOR, approved 2.12).** The planner said the new home screen
  was nice but disconnected: colour panels, then the same grey table. He asked
  to close everything still open from the first critique and to carry the
  panel colours into the tool.
  - **Area colour:** the four areas that have a home-screen panel keep its
    colour after the click — חריגים לטיפול coral, מעקב רכש amber, פרמטרי תכנון
    indigo, מלאי עודף green. It shows as a thin band at the top of the screen
    card, a short mark before the screen name, the marker of the active area
    in the rail (and its inner doors), and a thin line above the table. Other
    areas keep the neutral colour. Lighter shades in dark mode.
  - **#1 «סיווג» repeating the group header:** a row whose class equals the
    group's main class now shows an empty cell (the class stays for screen
    readers and in the tooltip); a pill appears only when it differs. When
    every group is uniform, the column collapses to zero width. Never in an
    ungrouped list. Column picker and exports are untouched.
  - **#2 Filter panel:** one row — free-text question, «רק משימות», the active
    filters as chips, «עוד סינונים» (says how many of the nine are active) and
    «נקה». The nine dropdowns are behind «עוד סינונים»; none was removed.
  - **#3 Open card:** before falling back to covering the table, the table
    gives up secondary columns one by one from the end and is measured again.
    מק״ט, תיאור, quantity, value, action and «מה לתקן» always stay. When the
    card closes, everything returns. The slim mode is used only if the
    description stays ≥90px and the screen header stays on one line; otherwise
    it covers as before (at 1366: חריגים, רכש and the catalogue now push; at
    1440 also פרמטרים; at 1920 also עודף). One old test (bug 18: «at 1512 the
    card covers») now accepts either covering without shrinking or the slim
    push with value and action visible — the approved decision.
  - **#4 Title cut after the count («(27)…»):** measured — the sentence after
    the count was clipped at every width (UX3's `contain:inline-size` gave it
    only the count's width), so it was never readable. The row now shows the
    count only; the sentence stays in the tooltip and the summary line.
  - **#5 Empty «בקרת יישום»:** a sentence says what will appear here and when
    (after uploading a «עדכון ל-SAP» file and loading the next ZMRP report).
  - **#6 «מתכנן א׳» in the top bar:** it was the most common planner in the
    report. It is now a setting in «⋯ עזרה ועוד» («השם בסרגל העליון»); empty
    by default, and empty shows nothing.
  - **Table line:** drawn on the sticky header, not as a border on the scroll
    box (a 2px border broke the scroll-cover check in virtual.test).
  - **#7 Dark mode:** a small moon/sun button in the top bar; the menu item
    stays.
  - **Unchanged:** every calculation, classification, count, list and export
    (business-guard on the real report: 0 differences).


- **2026-12-02 · Re-critique fixes: home screen first, then colours and small
  notes (RECRIT, approved 2.12: «מסך הפתיחה» · «להשאיר ולתקן» · «הכל ב-PR
  אחד»).** The second critique scored 27/40 (26 before). Display only.
  - **Tour vs home screen:** on a first upload the tour and the home screen
    were open together and covered each other. The tour now waits behind the
    home screen and continues when it closes. At step 2 («בוחרים מסלול»),
    choosing an area moves the tour on to step 3 instead of leaving it stuck.
  - **Names and numbers on the panels:** the small title on each panel is now
    the area's name in the rail (חריגים לטיפול · מעקב רכש · פרמטרי תכנון ·
    מלאי עודף ומת), not a second nickname. The purchasing panel still counts
    «לזירוז» (follow) and now also says «מתוך N», where N is the rail counter
    of מעקב רכש. Same sources (navCount); no count changed.
  - **Keyboard:** while the home screen is open, everything behind it is
    inert, so Tab no longer reaches the rail. Focus goes to the screen itself
    with no ring (a focus ring on the first panel after an upload was the
    reason auto-focus was removed before). The first Tab reaches «ישר
    לרשימה», then the panels. Opening it from the keyboard (Enter on the tool
    name) focuses the first panel.
  - **Area colours:** the coral of חריגים was close to the alert red, and the
    amber of מעקב רכש was the warning colour, so an area could read as a
    severity. Now חריגים is magenta, מעקב רכש is cyan, and חוסרים ולקוחות
    (which had no colour) is olive. These hues are outside the severity
    palette. Indigo and green stay. The panels use the same colours. In dark
    mode the panels are dimmed (they glared).
  - **«קיצורי מקלדת»** in the «⋯» menu opens the existing shortcuts window
    (it was reachable only through «?» and a button hidden at 1366).
  - **«חוסר חזוי 0»** is no longer red; a real shortage stays red.
  - **Negative numbers** in the catalogue showed «26-» (minus at the end, RTL).
    They now show «-26».
  - **Checked and left as is:**
    - *The empty «סיווג» column in חריגים:* it is not empty. In the synthetic
      fixture 35 rows in groups 2–3 differ from their group; the critique saw
      only the first viewport.
    - *The cap tiles not summing to 311:* the note under them already explains
      the rest.
    - *«ללא פעולה» as an excess type, the clipped report chip and the ⧉N
      marks:* the first is a classification label that also reaches exports;
      the chip and the marks have tooltips.
  - **Tests:** a new recrit.test.js (18 checks). One check in open7.test.js
    («חוסרים — no area colour») now checks that חוסרים has its own colour,
    different from the four. That decision changed here. onboarding.test.js
    pinned the «⋯» menu at 2 help items and 5 menu items; with «קיצורי
    מקלדת» they are 3 and 6 (every item is still a button with
    role=menuitem). shell-a11y.test.js (arrow keys through «⋯», and the phone
    menu) likewise counts 6 instead of 5.
  - **Unchanged:** every calculation, classification, count, list and export
    (business-guard on the real report: 0 differences).


- **2026-12-02 · More re-critique fixes (RECRIT2, «תמשיך בתיקונים»).**
  Display only.
  - **Report chip in the top bar:** it was cut at 1366 («· היו…») while about
    290px of the bar stayed empty. From 1281px it may now be wider. The top
    bar still does not overflow at 1366, 1440 or 1920.
  - **Classification pills in מעקב רכש:** «ייתכן שאזל ולא נרשם» was cut by
    5px. The pill uses negative side margins (−5px each), but the width cap
    (100% of the cell) did not count them. The cap now adds the 10px back.
  - **Collapsed band in מעקב רכש:** the one-line sentence ends in «…» by
    design. The full sentence is now in its tooltip.
  - **⧉N next to the part number:** the part-number column header now explains
    it: the item is also in N other work lists. Hover shows which; the card
    links to them.
  - **Item card:** the consumption chart and the note field were 100% wide
    *plus* 10px side margins, so in RTL they stuck out 10px past the left of
    their box. They now fit.
  - **Left as is:** the eight buttons in the מעקב רכש header, panel sizes by
    urgency, and the coloured group stripe on table rows. These are design
    choices, not defects; changing them needs a decision.
  - **Tests:** a new recrit2.test.js (10 checks).
  - **Unchanged:** every calculation, classification, count, list and export.


- **2026-12-03 · The three design choices left from the critique (RECRIT3,
  «בכולם כן»).** Display only.
  - **Coloured side stripes:** the 3px severity stripe beside each row's rank
    number and the colour stripe on group headers are gone. The colour of the
    rank pill now carries the severity, with the same tokens (3 critical ·
    2 high · 1 steady · 0 calm). Group headers keep their coloured name and
    count. No severity or classification changed.
  - **The eight controls in the מעקב רכש header:** moving actions into a menu
    would have hidden buttons that tests and keyboard users reach directly
    (#expXls, #lmailBtn, #arrBtn in 8 test files). זירוז / מייל / הגעות
    were already borderless. A thin divider now separates them from «אקסל» and
    «SAP», so the header reads as three groups: filter/view, mark +
    export/SAP, and supplier actions. No button moved or was removed.
  - **Home-screen panel sizes:** size now means urgency, not position.
    «חריגים לטיפול» (today's decisions) is the large panel. The other three
    are equal, one row each, with the number beside the title. Before, the
    purchasing panel (5 items) was twice as wide as פרמטרים (27). The large
    icon stays only on the first panel; in the narrow rows it overlapped the
    title.
  - **Tests:** a new recrit3.test.js (8 checks).
  - **Unchanged:** every calculation, classification, count, list and export.
- **2026-12-03 · The three P1 items from the third critique (CRIT5,
  «שלוש ה-P1 · ניגודיות + מקלדת · ללא פעולה להשאיר עכשיו»).** Display only.
  - **Home-screen buttons:** the white «לזרז» / «לבדוק» labels on the
    teal and green panels were 3.7–3.9:1. Every panel's button is now solid
    white with text in the panel's own colour, as on the first panel (7.2–11:1,
    in light and dark mode).
  - **Keyboard in the table:** Tab used to walk two buttons in every row (about
    340 stops on חוסרים). Each table (#tbl, #movtbl) is now one Tab stop with a
    label that names the keys. The arrows move the selection, Enter opens the
    card, D marks the selected row as handled, and C copies its PN. The
    in-row buttons stay clickable with the mouse but are out of the Tab order.
    C was already listed in the «קיצורי מקלדת» window but did nothing; it now
    works. The screen title (#lt, #movlt) is an h1 instead of a span, with
    the same look.
  - **«מלאי עודף ומת»:**
    - A fifth tile, «שאר הפריטים», shows the existing remainder
      (`B.other`: items with excess value that are not עודף / איטי / מת).
      The tiles now add up to «הכול» (in the demo, 54 + 10 + 38 + 209 = 311).
      It was already counted and described in a note in the expanded view.
      When collapsed, the tile shows only its count.
    - «כיסוי» shows its unit, «ח׳». The export value (xval) is unchanged.
    - «ללא פעולה» keeps its name, because it is the engine's classification
      and also appears in exports. Hovering it shows a short explanation:
      no parameter to change in SAP, and the stock is still on hand.
  - **Tests:** a new recrit4.test.js (16 checks).
  - **Unchanged:** every calculation, classification, count, list and export.
- **2026-12-03 · The list opens straight after loading, with four thin tabs
  (TODAY1, «מהראשון כן»).** The first step of the «לטיפול היום» proposal.
  Display and navigation only.
  - **After a report loads,** the «חריגים לטיפול» queue opens directly,
    instead of the four large panels.
    - The panels screen still opens from «Inventory Planner».
    - Its checkbox is reversed. It used to read «לפתוח תמיד ישר לרשימה»; it now
      reads «לפתוח את המסך הזה בכל טעינת דוח», for anyone who wants the panels
      on every load (`planner_doors_onload_v1`). The old key
      `planner_doors_skip_v1` is no longer read.
  - **Above the list** there are four tabs by action, in the tool's own look:
    the surface, the tokens, and the area colour on the active tab's underline
    only.
    - The tabs are «לטפל בחריגים | לעקוב אחרי רכש | לעדכן פרמטרים | לבדוק
      עודפים».
    - They lead to the same four destinations as the panels (home · follow ·
      month · cap), with the same counts (navCount).
    - A click calls setMode and switches the list in the same screen.
    - A sub-route stays under its tab, for example a list inside «מלאי עודף
      ומת».
    - The rail stays as it was.
  - **The first tab is «לטפל בחריגים»,** not «לטפל בחוסרים» as proposed. The
    rail already has «חוסרים ולקוחות» (another list, 172 in the demo), and
    the same word on two different lists would confuse.
  - **Tests:**
    - New: today1.test.js (16 checks).
    - home-doors.test.js and recrit.test.js were updated to the approved behaviour. After loading,
      the list is open and the panels are closed. The panels open from
      «Inventory Planner». The reversed checkbox persists. No check was
      removed.
  - **Unchanged:** every calculation, classification, count, list and export.
- **2026-12-03 · «למה דחוף» and «מה לעשות» side by side in the row (WHY1).**
  Step 1 of the «לטיפול היום» proposal. Two answers from the planner: «להוריד
  את «סיווג» (מומלץ)» and «כן, להזיז (מומלץ)».
  - **The «חריגים לטיפול» list** now reads מק״ט · דגם · תיאור · **למה דחוף** ·
    **הפעולה הבאה**, then the numbers (מלאי · דרישת לקוח · בדרך · חוסר חזוי ·
    שווי · ותק).
  - **«למה דחוף»** is the first line of `r.why`. It is what the engine already
    wrote for the item, and the same line that heads the card. For example:
    «הזמנת לקוח 5 מול מלאי 0 — אין הזמנת רכש». No new calculation.
    - It is on screen only (`noX`). It is not in the Excel file, following the
      1.11 decision of no new columns in Excel.
    - It is up to 300px wide at 1366. «הפעולה הבאה» gives up 50px here only
      (min-width 180 → 130). The table does not overflow at 1366 / 1440 /
      1920, with or without the card open.
    - With the card open, the column hides, as «סיווג» did before, because
      the same sentence heads the card.
  - **«סיווג»** left the default columns of this list. The group header already
    says it, and the column was empty to the eye in most rows. It is still in
    the column picker, in the card, and in the «נתונים עיקריים» and «פירוט
    מלא» sheets.
  - **«חוסר חזוי»** in this list is grey and regular weight instead of bold red,
    so that it does not compete with the recommendation. Other screens are
    unchanged.
  - **Approved Excel change, this screen only:** in the «חריגים לטיפול» export,
    the «התצוגה» sheet changes in two ways:
    - The «סיווג» column is gone.
    - «הפעולה הבאה» moved from after «שווי» to right after «תיאור».
    - Rows, row order and every value are unchanged. The «סיכום», «נתונים
      עיקריים» and «פירוט מלא» sheets, the SAP files, and every other screen's
      export are unchanged.
    - `business-golden.json` changed in one hash only: home → excel → התצוגה.
  - **Tests:**
    - New: why1.test.js (14 checks).
    - open7.test.js now adds «סיווג» back to this list through the column
      picker, as a user would, before checking how it behaves in a grouped
      list. It resets the picker at the end. No check was removed.
  - **Unchanged:** every calculation, classification, count, list and SAP file.
- **2026-12-04 · Each list remembers where you left it (POS1).** Step 2 of the
  «לטיפול היום» proposal: «הכרטיס נשאר; נסגר במעבר תור, והסינון והמיקום
  נשמרים כשחוזרים לתור».
  - **Measured before the change:**
    - The card already closed on a list switch.
    - Search and filters (drawer, columns) already apply across the whole tool
      and are not reset on a switch.
    - What was lost was the position: on return the list jumped to the top and
      the row you were on was forgotten.
    - A new list opened mid-way. The box kept the previous list's scroll; for
      example, «עודפים» opened at 516px after «חריגים» had been scrolled to
      900.
    - A second report opened at the first report's scroll.
  - **Now:**
    - On return, the same row is at the top of the window (same part number,
      same offset), and the row you were on is marked. Enter opens it, and the
      rail arrow keys return to it, including after the card was closed with ✕
      or Esc.
    - Someone who scrolled far from that row comes back to where they
      scrolled, not to the row.
    - A first visit, a new report, or a row that has since left the list
      (marked handled, another filter) starts from the top.
    - The memory is per screen, held in the page only, and cleared on a report
      load.
  - **Unchanged, by the planner's choice:** the list chips («מאז הדוח הקודם»,
    «סיבה») still reset when you leave the screen, as decided in UX4 and
    CRIT-7 and tested in routes and crit5. Asked whether to keep them as well,
    the planner answered «להשאיר את האיפוס (מומלץ)». When you come back, the
    tab's number matches the list.
  - **Tests:** new pos1.test.js (18 checks). Against main, 11 of them fail, so
    the test measures the change. No check was removed or changed.
  - **Unchanged:** every calculation, classification, count, list and export.
    Display and navigation only.
- **2026-12-04 · Red only where the engine says severity 3 (COLOR1).** Step 3
  of the «לטיפול היום» proposal: «אדום רק כשלקוח ממתין בלי כיסוי; כתום לסיכון
  עתידי; אפור לנתון חסר».
  - **Measured before the change, on the synthetic fixture:**
    - A gap number (חוסר חזוי, פער, חוסר מול ROP) was red in every row that had
      one, whatever the engine had decided. 386 rows on 8 screens were red
      although the engine rated them below severity 3. For example, 87 rows at
      severity 0 in «הזמנות רכש פתוחות».
    - In «מלאי עודף», the rank pills above the 80% line and the line itself were
      red: 212 rows over the four views. No customer is waiting there; the line
      marks money.
    - The «לקוח ממתין ואין מלאי» group header was red also in «לעקוב אחרי רכש»,
      where every item in it has a PO that covers it (severity 1).
    - «חסר» in the lead-time column, which is missing data, was red.
  - **Now:**
    - A gap number takes the engine's verdict on the row, as the category label
      and the rank pill already did: red at severity 3, orange at severity 2,
      ink otherwise.
    - Severity 3 is «אין מה למכור מחר בבוקר». Most of these rows are a customer
      waiting with no cover. It also includes «אוזל החודש» with zero free stock,
      even when no customer is waiting without cover. On the real report these
      are about 25 items, 18 of them with a customer waiting for a shipment.
      Asked whether they should be orange, the planner answered «אדום, כמו היום
      (מומלץ)».
    - In «מלאי עודף», the rank pills above the 80% line are ink on grey and
      still differ from the pills below it. The 80% line is grey and dashed.
    - The «לקוח ממתין ואין מלאי» header is red only when the group holds a
      severity 3 item. Otherwise it is orange, or grey when the group is empty.
    - In the card, «פער» follows the item's severity (red, orange, ink), and
      «▲ להעלות» is orange.
    - «חסר» in the lead-time column is grey.
    - Contrast is at least 4.5:1. Light: orange 6.1, orange on its background
      5.5, red 5.9, grey 6.9. Dark: 8.9, 7.5, 7.4, 6.7.
  - **Unchanged:** the «חריגים לטיפול» list, whose «חוסר חזוי» is already grey
    (WHY1), the rail, the category labels, the rank pill at severity 3, and the
    home panels.
  - **Tests:** new color1.test.js (18 checks). It scans every row of every
    screen, not only the visible window. Against main, 9 of them fail. No check
    was removed or changed.
  - **Unchanged:** every calculation, classification, count, list and export.
    Display only.
- **2026-12-04 · «חסר ETA» is not «0» (ETA0).** Step 4 of the «לטיפול היום»
  proposal: «אפור כשחסר נתון. למשל, "חסר ETA" הוא לא "0 איחורים"».
  - **Measured before the change:** in the full tool, «הזמנות רכש באיחור»
    already shows «—» without an ETA report (CRIT-5, 2.12). Columns that need
    ETA are hidden or show «—» without it, and the exports leave them empty.
    One place still showed
    a zero: in the 4-topics view, «ייגמר לפני האספקה הבאה» showed 0 when no ETA
    report was loaded. That sub-category compares the day stock runs out with
    the next delivery date in the ETA report, so without the report there is
    nothing to compare, and 0 read as «no item will run out».
  - **Now, without an ETA report:**
    - «ייגמר לפני האספקה הבאה» shows «—» in grey (`--ink-3`), on the overview
      and on the tile in the «מלאי 0 / צפוי להיגמר» tab. A tooltip and the
      screen-reader text say: «אין דוח ETA — אין מועד אספקה להשוות אליו. זה
      נתון חסר, לא «אפס».»
    - Clicking the tile shows that sentence with a link to upload the ETA
      report, instead of «אין שורות בסינון הנוכחי».
    - With an ETA report the real number shows, as before.
  - **The planner chose this one of four (4.12).** Three were offered and not
    chosen, so they stay as they are:
    - «אין דוח ETA» and «בלי מחיר» in the «מעקב הזמנות רכש» band stay orange.
    - «← LT חסר» in the ROP/SS columns stays red.
    - The top file chip does not show an ETA status; it stays in the menu.
  - **Unchanged:** the lists, the tab counts, a real zero in every other
    sub-category, the 4-topics CSV, and every calculation, classification,
    count and export of the full tool.
  - **Tests:** new eta0.test.js (17 checks). Against main, 6 of them fail. No
    check was removed or changed. topics.test.js and topics-home.test.js read
    the chip and tile numbers as digits; «—» reads as 0, which is still the
    length of the empty list, so they pass unchanged.
- **2026-12-04 · FIX4: «טופל» per topic, «לזרז ספקים», the card closes on a
  queue switch, and a simpler 4-topics view.** The planner's request of 4.12,
  in four sections. The one behaviour change asked for is the scope of «טופל»
  in the 4-topics view (§1). Everything else is display and navigation.
  - **§1 · «טופל» per topic (4-topics view; the approved behaviour change).**
    - **Before:** «טופל» was one mark per item, the full tool's `handled`
      (`setMark`). Marking an item in one topic removed it from every topic and
      from the full tool's work queue.
    - **Now, the default is «טופל בנושא הזה».** The item leaves only that
      topic and stays in the others. The full tool does not see the mark.
      - The marks are stored per topic in `planner_tpmarks_v1` (`TPMK`,
        `{markKey:{topic:{ts,note,snap}}}`).
      - They are part of the state backup (`STATE_KEYS`) and are synced
        between tabs.
      - In demo mode they live in memory only.
    - **«טופל בכל הנושאים» is a second, explicit button.** It sets the
      existing `handled` mark, unchanged.
    - **What both marks keep:**
      - the optional note;
      - the return after 7 days (`MARK_TTL.handled`);
      - the early return when the item gets worse (the same `markWorse` rule);
      - undo from «טופלו», which lists both kinds, labelled «בנושא הזה» or
        «בכל הנושאים».
    - **An existing «טופל» keeps its meaning:** it stays a mark in all topics
      and in both tools.
    - **Keys:** the D key, and Enter in the popover, give «בנושא הזה».
    - **Counters:** only the counts of the topic the mark was given in move.
      That is the tab, the tiles, the overview, and the «בוער עכשיו» strip
      when the topic is «הזמנות לקוח».
    - **Acceptance, on the demo:**
      - DEMO-1007 marked in «הזמנות לקוח ללא כיסוי» leaves only that list and
        stays in «מלאי 0 / צפוי להיגמר».
      - Only that counter changes (10 → 9), and undo restores it.
      - «בכל הנושאים» removes the item from both topics and from the full
        tool, and undo restores it.
  - **§2 · Main dashboard: «לזרז ספקים» is not «רכש פתוח».**
    - **The second top tab is renamed «לזרז ספקים».** It opens the
      expediting queue (`follow`), but it was named «לעקוב אחרי רכש». The
      target and the counter are the same.
    - **«רכש פתוח»** (open POs, `line`) stays a separate view with its own
      counter.
    - **An empty expediting queue shows two separate lines:**
      - «אין פריטים לזירוז»;
      - without an ETA report, also «לא ניתן לבדוק איחורים בלי דוח ETA», with
        the upload button.
      - With an ETA report, only the first line shows.
    - The two group headers with «אין פריטים» are no longer drawn when the
      queue is empty.
    - **No counting rule changed.** The demo shows 0 to expedite and 23 open
      POs.
  - **§3 · Main dashboard: the item card closes on a tab or queue switch.**
    - **What changed:** `setMode` now also empties the closed drawer and
      resets `CURRENT_DETAIL` (`detailClear`).
    - **The bug it fixes:** the previous queue's card, with its «1 מתוך 24»,
      stayed in the off-screen drawer. A screen reader read it, and the
      dark-mode toggle reopened it.
    - **What is kept:** the queue's filter, search and saved position (POS1).
      ✕ and Esc inside the same queue work as before.
  - **§4 · 4-topics view: simpler, with no information lost.**
    - **«בוער עכשיו»:**
      - **Full strip,** with the item shortcuts and the money, on the
        overview, «הזמנות לקוח» and «מלאי 0».
      - **Compact strip** in «חריגת צריכה» and «טיוב נתונים»: the count, «בלי
        רכש» and «לכל ההזמנות ←».
      - The compact strip keeps the money and the three most urgent items in
        its title and its screen-reader text.
    - **«טיוב נתונים»:**
      - **The action cell** shows a short wording derived from the same data:
        - «לעדכן ROP ו-SS», «לעדכן ROP» or «לעדכן SS»;
        - «להזין LT ב-SAP»;
        - «להעלות פרופיל ל-ZM-C»;
        - «לבדוק מעבר ל-ZM-C».

        The full sentence stays in the title, in the card and in the CSV
        («פעולה בנושא»).
      - **ROP/SS cells** show «ב-SAP N» and «מוצע M» instead of «N ← M». M is
        bold when it differs. The headers are «נק׳ הזמנה (ROP)» and «מלאי
        ביטחון (SS)».
      - **«סוג MRP»,** for a profile change, shows «ב-SAP PD · מוצע ZM-C»
        instead of «PD ← ZM-C».
      - **Hidden by default, in the «עמודות» menu:** the FOB price, «מה קבע את
        מלאי הביטחון» and «קצב לחודש». LT and service level stay visible. FOB
        stays visible in the other three topics.
    - **Colours:**
      - **Red only for a customer waiting without cover:** «אין רכש כלל» and
        its tab badge.
      - **Orange for future risk or missing data:**
        - «מלאי 0 עכשיו» and «נתונים שבורים», with their badges and overview
          chips;
        - «להעלות ROP/SS»;
        - «LT חסר», «ריק», «חסרה»;
        - in the card, the «אזהרת זמן אספקה» and «רמת שירות חסרה» sections.
      - **Grey for the rest:** «ביקוש יורד», «צריכה ראשונה», «שינוי פרופיל
        MRP», «להוריד ROP/SS», «מעורב». They were blue or violet.
      - **Blue (`--mark`) only for selection:** the active tab, the selected
        tile and the open row.
      - The nav stays dark and the table light. The line under the nav is
        neutral.
    - **This reverses one ETA0 choice.** «LT חסר» in the ROP/SS columns stayed
      red there. Under the new rule (missing data is orange) it is orange now.
  - **Unchanged:**
    - every formula, recommendation rule, classification, count and export
      (SAP, Excel, CSV);
    - the 4-topics CSV, which is byte-identical to main in 18 files (each topic
      and sub-category), on the synthetic fixture with and without ETA, and on
      the real report;
    - business-guard on the real report: 0 differences.
  - **Tests:**
    - **New:**
      - tpdone-topic.test.js (35 checks);
      - fix4-main.test.js (18 checks);
      - fix4-topics.test.js (30 checks).
    - **Against main:**
      - fix4-main: 10 of 18 checks fail;
      - fix4-topics: 22 of 30 checks fail;
      - tpdone-topic stops, because `TPMK` does not exist there.
    - **Updated, as strict or stricter, where the old check asserted the
      behaviour that was asked to change:**
      - topics-donenext, topics-ux, topics-round2 and handled-worse: the
        «טופל» scope;
      - today1: the tab name;
      - topics-burn: the compact strip;
      - topics-ux: the short action, the badge colour and the labels;
      - topics-short-fob: FOB hidden in «טיוב נתונים».
- **2026-12-04 · Shortage cost: more than a quarter of the item's value.
  Alternative C is not adopted, and the SAP floors stay.** The planner's answer
  of 4.12 to open question 1 in `docs/ROP-SS-POLICY.md` §6.
  - **The question:** what a shortage costs the business, as a share of the
    item's value. It decides whether to remove the `ssMin` floor in «dormant»
    items (alternative C, §3 there).
  - **What C would have done, as measured there:**
    - about $93K and ₪22K less target inventory;
    - about 75 more short units a quarter, in about 26 more items, worth about
      $22K and ₪8K at cost;
    - at a 25% yearly holding cost, it pays only if a shortage costs the
      business less than about a quarter of the item's value.
  - **The answer:** more than a quarter. C is not adopted, and the floors stay
    as they are.
  - **Nothing changes in the tool:** no formula, recommendation, count or
    export. This entry records the decision only.
- **2026-12-05 · A stale SAP floor no longer holds the Safety Stock
  (STALE_FLOOR).** Section 1 of the floor proposal, approved by the planner:
  «את סעיף 1 בלי סף».
  - **The planner's reasoning:** «אולי עכשיו זה 7 פריטים, אבל אם עכשיו אני נגיד
    טוען 80,000 מקטים עם מותג שיש לו קצת יותר היסטוריה, אז יהיו הרבה יותר. אז
    אני חושב שאם הרצפה מיושנת וגבוהה ומכניסה אותי למצב של עודף מלאי, אז אין טעם
    להחזיק אותה.»
  - **The rule:** an item that sold in the past and hardly sells now — the
    three-year-rate path (3 units or fewer in 11 months, rate from the
    three-year history) — no longer keeps the SAP `ssMin` floor. SS =
    max(statistical, low-demand policy floor), and the ROP follows. It is the
    SS_STAT structure (19.11). RATE_DECAY, ROP_MIN_ACT, SS ≤ ROP and
    R3Y_NORAISE apply as before.
  - **No money threshold.** The $250 threshold proposed earlier is dropped.
  - **The SAP update file:** when the suggested SS is below `ssMin`, the
    minimum column gets the suggested SS (`sapSsMin`, as in SS_STAT). Every row
    keeps SS ≥ its minimum.
  - **Not applied (the SAP floor stays):**
    - a sale in the current month;
    - annual and monthly columns that do not reconcile (`decayDataOK`).

    These are the RATE_DECAY guards, following the standing principle «נתונים
    חסרים או סותרים אינם אפס ביקוש». **Approved by the planner on 5.12**
    («מאשר את שני התנאים»). On the real report they keep the floor in 17 items
    (16 and 1).
  - **Unchanged:** items with no rate at all keep the floor (4.12, alternative
    C not adopted); `rate`, coverage and the classification rules.
  - **Card:** the «פוטנציאל הפחתה» line (10.11) is replaced by «רצפה מיושנת»:
    what sold in three years and in 11 months, the SAP floor, the suggested SS
    and the minimum the SAP file will propose. Card only — not in «למה», not in
    exports, not counted. The old line ignored the low-demand policy floor (one
    item read «ROP 3» where the tool's ROP without the floor was 4). The line
    names the SAP file minimum only when the item is really in the file;
    otherwise it says the item is not in the file, and why. On the real report
    36 of the 38 lines are in the file; the other 2 have a 0/0 recommendation.
  - **Measured on the real report, against main:**
    - 85 items on the path with a SAP floor; the rule applies to 68.
    - SS down in 38 items: −250 units, about −$4,400 and −₪17,500.
    - ROP down in 31 items: −223 units, about −$2,700 and −₪14,000.
    - No SS or ROP rises, and no order quantity moves.
    - 11 items move to «עדכון פרמטרים» (10 from «תקין», 1 from «הפרש קטן מכדי
      לתקן»).
    - SAP update file: 228 → 238 rows (11 in; 1 out, because its
      recommendation becomes 0/0 and such a row is never written). Slow-stock
      file: 4 rows change.
    - 21 items with no sale at all in 11 months get SS 0; 2 of them also get
      ROP 0.
    - Doors: «מלאי ביטחון מינימלי מעל הצורך» 38 → 11; «ללא ביקוש מדיד» 1,851 →
      1,830. All 11 items left in the first door are guard items (10 sold in
      the current month, 1 has columns that don't reconcile).
    - Excess-stock doors: 14 items move from «אין פרמטר לשנות» to «הקטנת נקודת
      הזמנה» (634 → 648). Total excess value rises by about $10 only: 4 slow-stock
      items whose suggested ROP dropped.
    - On the synthetic report nothing moves: almost every item on the path
      sold in the current month there.
  - **21 «מלאי איטי» items enter the SAP file (approved 5.12, «ותכניס גם את
    ה-21 לקובץ»).** Their SS drops (88 units, about $2,800 and ₪11,000), but
    they were not in the file: the slow-stock rule flagged an item only when its
    SAP ROP or SS is above both its three-year sales and 3 units, and in none of
    the 21 is it. Without a row, SAP kept the floor until a manual change.
    - **The change:** the slow-stock rung also sets `paramFix` on an excess item
      with a stale floor (`staleFloor` and `ssMin` above the suggested SS). The
      item goes to the «מלאי איטי ל-SAP» file, with the minimum = the suggested
      SS. The card gets an action: «לעדכן ב-SAP מלאי ביטחון ומינימום ל-X (ונקודת
      הזמנה ל-Y) — הרצפה ב-SAP (Z) מיושנת». The rung's two «why» lines («SAP
      will order back») stay only for a parameter that is really above sales.
    - **Measured against the previous commit:** 21 items flagged; the
      «מלאי איטי ל-SAP» file 484 → 504 rows (20 in). One stays out: its
      recommendation is 0/0, and such a row is never written (SAP-EXPORT §2).
      No queue, door, counter or screen moves; the monthly file is unchanged.
    - **Test:** a synthetic «מלאי איטי» item with a stale floor (DECAY-SLOW in
      tests/lib/decay-fixture.js) — flagged, only in the slow-stock file, minimum
      = suggested SS, and the card action. The checks fail on the previous code.
  - **The 0/0 rule stays (5.12, «להשאיר את הכלל»).** A row whose SS and ROP
    are both 0 is still never written. 0/0 means «stop ordering the item», a
    capital and service decision made item by item, not through a file row.
    On the real report this leaves 2 stale-floor items out of the files (one
    of the 21, and one that left the monthly file); SAP keeps their floor
    until a manual change.
  - **Tests:** ss-stat, rate-decay and rate-decay-export updated to the new
    rule, as strict or stricter, with new checks for both guards, the SAP file
    minimum, «מאחורי החישוב», the 4-topics card and the card line.

- **2026-12-05 · A new design line for the full tool, starting with the
  loading screen (LOADER2, display only).**
  - **The planner's answers:** the line «more bold», «more animations», the
    loading screen «into the tool now», and light/dark «follows the computer».
    The prototype (graphite, amber for actions, animations, both modes) lives
    outside the repo as a design canvas.
  - **The loading screen:** percent, a filling bar and the four real stages
    (read from disk, parse, read the sheet, calculate), each ticked when done.
  - **Honest percent:** each stage owns a slice of the bar; inside a stage the
    bar approaches the slice's end and never crosses it until the stage is
    done. 100% appears only in «הדוח מוכן», after the calculation finished, in
    a separate box that hides by itself (#loadbox still closes the moment the
    load ends). During the calculation the page is busy, so the number stands
    still until the end — splitting the pipeline was offered, not done.
  - **Unchanged:** every number, queue, screen and export (business-guard on
    the real report: 0 differences); the export box keeps its look.
  - **One line, not patches:** the planner approved the bold version («נראה
    טוב») and asked that everything look uniform from start to end. The line
    now lives as one set of `--bl-*` variables (gradient amber→orange→pink,
    glow, glass, radii, easing), documented in `docs/DESIGN-LINE.md`; the
    loading screen is the first component on it. The approved order: loading
    screen, top cards, background and colors, table and rows, rail and item
    card — one merge request each.
  - **Top cards (BOLD2):** the planner chose «turn the tabs into cards» and
    «no chart, only real numbers» (a one-day report has no history, so a
    sparkline would be invented). The four tabs keep their targets and counts
    and the row stays ≤36px; they gain the glass look, a rolling counter (the
    real number stays in `.n` at all times), a hover lift and a gradient mark
    that slides to the active card.
  - **Background and colors (BOLD3):** the planner chose «orange only for the
    primary button» (amber already means «runs out this month») and «subtle
    background patches». Warm paper, a warm-dark top bar with a thin gradient
    line, three faint drifting patches behind everything; the table and panels
    stay opaque. Only «ייצוא לאקסל» gets the gradient, with dark ink on a solid
    base colour so contrast is measurable. `?topics` is untouched.
  - **Table and rows (BOLD4):** when a different list opens, its first ten
    rows fade in one after another, opacity only so restoring the scroll position stays exact (done within ~0.4s; not on every redraw, so
    the table does not flicker while working). Hover draws a thin orange
    stripe; the selected row's stripe becomes the line's gradient, while a row
    checked for SAP keeps its blue stripe (a state, not a highlight). The
    sketch's coverage bars were left out: the table has no coverage column,
    and adding one changes what data is shown.
  - **Rail and item card (BOLD5), the last step:** the rail's current-area
    highlight is one surface that springs from the previous area to the new
    one; the area-colour stripe stays on the selected item itself (OPEN7). The item card opens on the line's
    spring curve, with a thin gradient line that draws itself once along its
    top edge. No looping motion.

- **2026-12-06 · Current-month peak (PEAKNOW, approved 6.12).** The planner
  asked whether the tool flags a peak in the current month; it did not — the
  current month («צר.החודש») was read but excluded from every calculation, and
  peaks were detected only in the 11 full months. Display only: the rate, the
  recommendation, the classification, the work queues and the SAP file are
  unchanged (a partial month is not enough to change a parameter).
  - **The rule (the planner's answers):** at least 3 units sold in the current
    month, and more than the monthly average of the last 3 full months. An item
    with no consumption in those 3 months (average 0) is included.
  - **No conversion to a rate:** the report does not carry the day it was
    exported, so how much of the month has passed is unknown. The partial
    month is compared with a full-month average — if part of a month already
    exceeds it, it is a peak for sure. The 3-unit minimum keeps one unit
    against an average of 0.3 from counting as a peak.
  - **Measured on the real report (6.12):** 324 items exceed the average with
    no minimum; 105 with the minimum (17 of them with no consumption in the 3
    months). 61 of the 105 were not in topic 2 before (not rising, declining
    or first consumption). Demo: 359.
  - **Full tool:** a door «פיק החודש» in «planning and MRP», right after «first
    consumption», with a counter; the list shows the current month, the
    3-month average and «×N» (or «no consumption in the 3 months»), free stock,
    open purchase and arrival; largest excess in units first. The three new
    columns are screen only (noX), like «first consumption». A line in the
    item card. The full tool now has 26 screens.
  - **4-topics view:** a sub-category «פיק החודש» (amber) in topic 2
    («חריגת צריכה»), a «current month (partial)» column on screen (not in the
    CSV), the two numbers in the card, and for a peak-only item the action
    «check whether stock and purchase will hold if the pace continues».
    When a sub-category is selected, every row in it shows that sub-category's
    status (before: the first matching one, so peak rows showed «demand
    declining»); the peak sub-category sorts by excess in units.

- **2026-12-07 · Exclusions file (EXCL_FILE, the planner's request 7.12).** The
  planner loads an Excel file with two columns: part number and exclusion
  reason. Every listed part number is excluded from all of the tool's
  calculations and the tool remembers it. The planner's answers:
  - **Behaves like neutralization:** out of all work queues, the four topics,
    «בוער עכשיו», the counters, the SAP update file and the profile
    recommendation, in both tools. It stays visible in «כל הפריטים» with the
    tag «מוחרג» and the reason.
  - **A new file replaces the list.** Before replacing, a window shows how
    many were added, how many dropped (they return to the calculation), how
    many stayed and how many changed reason; the planner confirms or cancels.
  - **Both tools,** the same list.
  - **Undo from inside the tool too:** a «מוחרגים» list with «בטל החרגה» per
    item and «בטל את כל ההחרגות», and «בטל החרגה» in the item card.
  - **Details:** matched by part number only (same cleaning as the ETA
    report). The exclusion wins over a manual mark on the same item; the mark
    is kept and comes back when the exclusion is undone. A duplicate part
    number takes the last reason. Without a header row, the first column is
    read as the part number (with a warning). Stored in the browser
    (`planner_excl_v1`), not in the work-state backup file.
  - **No file — no change:** business-guard on the real report shows 0
    differences.

- **2026-12-12 · Status 04/14 out of «first consumption» and «current-month
  peak» (NOSTOCK_TREND, approved 12.12).** The standing rule is that an item
  with material status 04 or 14 («לא פעיל» / «גמר המלאי», `noStock`) is fully
  excluded. The two rules `tpFirst` («צריכה ראשונה») and `peakNow` («פיק
  החודש») did not check it, so a closed item could get «לבדוק אם להגדיר תכנון
  לפריט». Found in the tool review of 11.12.
  - **The change:** both rules return false for `noStock`. The same two
    functions feed topic 2 in the 4-topics view and the two doors and the card
    line in the full tool, so both tools change together.
  - **Measured on the real report (11.12):** «צריכה ראשונה» 162 → 157 (5
    closed items out); «פיק החודש» 180 → 180 (0); topic 2
    («חריגת צריכה») 499 → 494. Demo: 108 → 56 and
    359 → 180.
  - **Not changed:** rate, recommendation, classification, work queues and the
    SAP file. «ביקוש עולה» and «ביקוש יורד» already had no closed items.

- **2026-12-12 · Trend action wording measured against SAP (TREND_SAP, approved
  12.12, including Excel/CSV).** In «חריגת צריכה» the action sentence says
  «העלאה» or «הורדה» by comparing the advisory ROP with the ROP in SAP today,
  not with the recommendation. Before, «לבחון העלאת נק׳ הזמנה ל-5» could
  appear while SAP held 12 (real report: 13 items). The sentence always shows
  the SAP value; when they are equal it reads «נק׳ הזמנה ב-SAP מתאימה גם אם …
  תימשך». The CSV column «פעולה בנושא» carries the same full sentence. The
  table cell shows only the direction (TREND_SHORT). No change to rate,
  recommendation, classification, counts or the SAP file.
- **2026-12-12 · Display only: empty-shelf tag and one shortage number
  (SHELF_LOW, CARD_ONEGAP).** A «להוריד» recommendation while the shelf is
  empty gets an amber «מדף ריק» tag and a card line (real report: 5 items).
  When a customer order has a gap, the card shows one shortage number and
  hides the rate-based «יח׳ לא יסופקו החודש» next to it. CSV and the full
  tool unchanged.

- **2026-12-12 · Low-demand SS floor stays as is (LOWDEM_KEEP, decided 12.12).**
  The rule «עד 3 יח׳ בשנה אינן בסיס למלאי» does not block a parameter
  raise produced by the low-demand floor (`lowDemFloor`, 1–3 units in 12
  months, by price band). The rule means stock is not built from such
  consumption; the floor is a deliberate minimum for cheap items. Measured
  on the real report: 2 items in «להעלות ROP/SS», +1–2 units of SS each,
  one of them with a waiting customer. No change to code, counts or exports.

- **2026-12-12 · «חריגת צריכה» defaults to rise and fall (TREND_MAIN,
  approved 12.12, counter change).** The topic's default view, its tab count
  and its overview count include only items with a rise or fall gap
  (`riseGap>0 || trendGap>0`). «צריכה ראשונה» and «פיק החודש» are check-only
  items with no number; they remain sub-categories reached by a click, with
  their own counts, and the «גם ב…» tag in other topics is unchanged. The
  first tile is renamed «עולה ויורד» (was «הכול»). Measured on the real
  report: 494 → 238 (121 rise, 117 fall); 256 items are only first or peak.
  Demo: 343 → 193. The tab's CSV without a sub-category exports the same 238
  rows. No change to rate, recommendation, classification or the SAP file.

- **2026-12-12 · Display only: topics view look (ETA_ONE, TOP_MORE,
  NEU_MENU).** The order-value label in «בוער עכשיו»; the percent in the card
  sentence and the model are direction-isolated (SIGNFIX, #251, already fixed
  the column sign and put the description first); the ETA state is shown only in the header
  button; neutralized, excluded and dark mode are under «עוד ▾»; the seven
  neutralize buttons in the card are under «נטרול ▾». The «בוער עכשיו» strip
  stays compact in «חריגת צריכה» and «טיוב נתונים» (FIX4 §4 kept, decided
  12.12). No change to calculations, classification, counts or exports.

- **2026-12-26 · New design behind a menu entry, in trial (VEHICLE_UI,
  approved 26.12, display only).** «עזרה ועוד» ← «תצוגות» ← «עיצוב חדש,
  בבדיקה» opens a second presentation of the extended tool, on the same page,
  with the same loaded report and the same marks. The tool always opens in the
  existing design; the choice is not remembered. The new design lives in its
  own file, `vehicle-ui.js`, fetched only on that click, so the existing tool
  does not change for anyone who does not click. `?topics` has no entry and is
  unchanged. Shown there and not in the existing design: «לקוח מחכה» lists
  every item whose customer order exceeds free stock, including items whose
  open purchase order already covers it; it is an extra list, no existing
  count changes. No change to calculations, classification, counts or exports
  (business-guard on the real report: 0 differences).

- **2026-12-30 · New design: navigation of the 4 topics (NAV_TOPICS,
  chosen by the planner, display only).** In `vehicle-ui.js` the bottom bar
  of nine screens is replaced by a top tab bar like `?topics`: overview, the
  four topics, all items. Names, sub-categories and counts are read from
  `TOPICS` and equal `?topics`, with and without an ETA report. Open POs,
  excess and applied are under «עוד». Lists that `?topics` does not have
  stay as extra filters inside the topics. The SAP file is unchanged and is
  in topic 4. Excel from topics 1–4 is the file of the list on screen. Also:
  the browser Back button returns to the previous screen, and Tab no longer
  enters the existing design behind the page. `index.html` is not changed.

- **2026-12-30 · New design: value of the shortage (MISS_VALUE, approved by
  the planner: «צריך לתקן את זה»).** In `vehicle-ui.js` the column «שווי
  החוסר» and the sums next to the three urgent groups are now the quantity
  shown under «חסר» times the unit price. Before, the column and part of the
  sums used the monthly forecast quantity («חוסר חזוי») next to the full
  missing quantity. The quantities, lists, order of urgency, classification,
  Excel and the SAP file did not change. In the existing design «שווי» stands
  next to «חוסר חזוי» and matches it, so `index.html` is not changed.

- **2026-12-30 · New design: the list first, on every screen (VEH_LOOK,
  display only; the planner asked to improve the look and the use of the new
  design, availability before money, no new notes).** In `vehicle-ui.js`:
  - Every screen opens on the item list, in the same place and width, with
    the vehicle beside it. Before, the topics opened on the vehicle and a
    calendar, and the list needed another click.
  - Each row says what to do (the action text of the 4 topics, or the tool's
    own action where there is no topic), the state, the arrival date when
    there is one, and the supplier. In topic 2 the action names its subject:
    «לבחון העלאת נק׳ הזמנה».
  - Marking «טופל» keeps the place in the list; before, it jumped to the
    top. The browser Back button from an item keeps the rows, the place and
    the filter, and a filtered list (system, supplier, day) is a step of its
    own.
  - An item opened from search opens over the list, and closing it returns to
    the same rows, place and filter. Before, search cleared the filter, and the
    amount at the top of the item page depended on the topic behind it. The
    arrows and «טופל» move inside the search results.
  - A mark saved on an item outside the current filter is now shown on the
    item page, and a second press turns it off. Before, it was saved but not
    seen.
  - Opening the search closes an open window of an item. Before, the «סימון
    והחרגה» window of one item stayed open over another item opened from
    search, and the mark was saved on that other item.
  - A long Hebrew description is cut between words. Before, it could be cut
    inside a number and show only its end («דגם 298» looked like «דגם 8»).
  - Long names and large numbers, as in a real report. A long English supplier
    name is cut at its end; before, its beginning was hidden. A number of
    thousands has a separator and no longer runs into «טופל». As a list title,
    a long supplier name no longer covers the buttons. The default columns of
    the table fit the screen width. A long English item name that ends in a
    mark of up to 3 letters is cut before it, so the side (RH or LH) is always
    seen.
    The full text shows on hover, only when it is cut.
  - The sub-lists are shown in «לוח וספקים» too, and a filtered list says which
    sub-list it is from. Going back several steps at once also restores the
    filter of that step.
  - In the table, «הגעה» is a default column only when the first rows have a
    date, and «שווי החוסר» is last. The Excel columns are a fixed list and do
    not change.
  - No change to calculations, counts, lists, their order, classification,
    Excel or the SAP file. `index.html` is not changed.

- **2027-01-01 · Safety stock by consumption frequency (SS_FREQ) and manual
  months (SS_MAN), approved by the planner: «יאללה בוא נצא לדרך».** The
  planner asked for it in their own words: «כל פריט מתנהג שונה […] פילטרים,
  פלאגים וכו' שנצרכים באופן תדיר ובכמויות גדולות. המלאי ביטחון שלהם צריך
  להיות לפחות חודשיים, לפחות אפילו 3 חודשים. מחיר לא אמור להיות פה שיקול»,
  and «פריטים נדירים להשאיר כמו היום». Availability before money; the worry
  they raised is excess stock, less so for items consumed every month.
  - **The five rules, as approved:** (1) an item consumed in all 11 months
    holds 3 months of safety stock; each month without consumption takes off a
    quarter of a month (11 → 3, 10 → 2.75, 9 → 2.5, 8 → 2.25, 7 → 2, 6 → 1.75);
    5 months or fewer stay as before. (2) The average is the higher of the last
    6 and the last 3 months, without trimming high months. (3) No item gets less
    than the regular calculation gives. (4) A new item is measured from its
    first sale. (5) Months entered by hand for an item override everything.
    ROP = average × lead time + safety stock. Both tools, one engine.
  - **Item card:** one new line, «נצרך ב-11 מתוך 11 חודשים · חודשי ביטחון
    [3]», with the number open to change. No new screen and no new column.
  - **SAP file:** same button and same structure. It now also includes matrix
    items that are already in other treatment (waiting for a delivery, running
    out this month), when their order point has to go up by a month of
    consumption or more. The list of «פרמטרי תכנון» keeps the rule of 21.11
    (no follow-up items), so the file has more rows than the list, and the
    preview says how many came «מרשימות אחרות».
  - **Measured on the real report (31.12, against main):** 390 items in the
    matrix; safety stock up in 304 and the order point up in 356, none down,
    and no other item changed. File 82 → 292 rows: 100 joined the list and 110
    come from other lists; 16 more stay out because the gap is smaller than one
    month. Backtest at three dates, items that ran out within the lead time:
    90 → 46, 101 → 48, 127 → 59; the price is stock above one year in 52 items
    instead of 33 on average.
  - **Accepted by the planner on 2027-01-01, after a summary of the result on
    the real report, with approval to change the site:** «השינוי של המטריצה
    מבחינתי מקובל, ואפשר לעבוד עם זה מעכשיו». Details decided while building
    that were in that summary: manual months from 0 to 12, kept for the next
    report and overriding everything; items whose gap is under a month of
    consumption stay out of the file; the suggested purchase quantity completes
    to the new order point (7 items, 41 units); the SAP button on screens that
    had almost no file now gives a file with the matrix items shown there.
  - **Details not raised one by one with the planner:** manual months go in
    quarters, are kept by part number and also apply to rare items; «לא מעלים
    כשהמלאי מכסה שנה» still applies to automatic items; «N לעדכון ב-SAP» in the
    tooltip is still the number of rows in the file, so it is now higher than
    the count of the list.
  - **Together with it, display only:** the arrow in the big line of the item
    card was reversed (the suggested value stood on the right); now today's
    value is on the right and the suggested one on the left.

- **2027-01-01 · A report produced in January (JAN_WINDOW) and new items in
  the slow-stock rule (SLOW_NEW), approved by the planner: «כן».** The question
  was: «לתקן את שתי התקלות יחד, ינואר ופריטים חדשים, בבקשת מיזוג אחת אחרי
  המטריצה?». Both are faults in the number of months the sales are divided by.
  - **January:** the «this year» column belongs to the year of the current
    month. In a report produced in January it is already the new year, so the
    report holds 24 full months, and the tool divided by 36. Healthy items came
    out as «מלאי איטי». Fixed also in the decay check, in the one-time-order
    mark of PD items, and in the years shown in the item card of the 4-topics
    view. Reports of the other months do not change.
  - **New items:** an item sold only in the last months was divided by almost 3
    years and came out as «מלאי איטי», and so stayed out of the SAP update file.
    It is now measured from its first sale, with the rule approved for the
    matrix (SS_FREQ, rule 4): no sales before the 11 months, at least 3 months
    since the first sale and at least 3 months with sales.
  - **Measured on the real report (31.12):** «מלאי איטי» 1,286 → 1,246 items,
    SAP update file 292 → 317 rows, slow-stock file 474 → 463. No order point
    and no safety stock changes. The same report converted to early January:
    1,179 → 900, 352 → 434, 480 → 394; the order point changes in 45 items and
    the safety stock in 30.
  - **Details not raised one by one with the planner:** the higher of the two
    rates decides, because the current month is counted only in the 3 years;
    for a new item that stays slow, the excess and the reason use the same
    rate; the weighted rate (RATE_W, 70/20/10) was left as it is in January.

- **2027-01-02 · Price in the safety-stock matrix (MX_COST), table approved by
  the planner: «נראה טוב. לא הייתי משנה. אבחן תוך כדי תנועה».** The planner
  asked for it: «השלב הבא שאני בונה בראשי הוא לשלב מחירים במטריצה», then asked
  for something better than a quick rule («יש לבנות משהו חכם ומתוחכם בנושא
  המחירים») and decided on the currency: «חייבת להיות המרה לש"ח. אין ברירה
  אחרת».
  - **The rule, as approved:** the measure is what one month of stock of the
    item costs in shekels (monthly average × FOB price × rate). Under 200: 3
    more months on top of the frequency step. 200 to 1,000: 1 more month. From
    1,000: as before. So an item consumed in all 11 months holds 6, 4 or 3
    months. No item goes down. Rare items and months entered by hand do not
    change.
  - **Why the month and not the unit price:** a cheap unit that sells by the
    hundreds is expensive to hold. The first version, one more month for cheap
    units, reached 136 in the same backtest, against 101 for this rule.
  - **The rate comes from the report itself,** not from the code: selling price
    in shekels ÷ multiplier ÷ FOB price, the median of each currency. The
    planner confirmed («כן») that the rates it gives are the company's rates.
    They are not written in this public repo.
  - **This replaces two standing rules, only here:** «no currency conversions»
    and «BX is not used». Every other amount stays in its own currency.
  - **Item card:** one more figure in the existing line, «חודש מלאי עולה ₪80»,
    and one row in «מאחורי החישוב». No new column, screen or counter.
  - **Measured on the real report (31.12, against main):** 223 items change,
    about 2,400 more units of safety stock, worth about 4% of the safety stock
    of the matrix. None goes down and no item outside the matrix changes. SAP
    update file 317 → 331 rows. Backtest at three dates, items that ran out
    within the lead time: 153 → 101. The numbers were chosen on that same
    backtest, so the real gain may be smaller; the planner was told.
  - **Measured and not chosen:** 2 months instead of 3 for the lightest group
    (117); 3 and 2 months (92, for about 70% more money); half a month more for
    1,000 to 5,000 (23 → 17, for more money than the whole rule); half a month
    less above 5,000, which would free money but takes items down.
  - **Details not raised one by one with the planner:** at least 3 items per
    currency, and at least half of them must agree with the median, or there is
    no rate; a currency without a rate stays on the frequency steps, with a
    warning in the file menu; there is no field for typing a rate, so the krona
    will also come from the report once it has such items.
