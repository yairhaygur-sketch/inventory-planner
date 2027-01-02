# DATA-MAPPING.md

Version: 1.0
Status: Verified against the production ZMRP export (114 columns, 2026-08-29)
Owner: Yair Gur

# Purpose

This document defines how Inventory Planner maps ZMRP fields into business logic.

Relationship to other documents:

- BUSINESS-DECISIONS.md explains WHY a field is used.
- DATA-MAPPING.md explains WHERE a field comes from.
- DECISION-RULES.md explains HOW the field is used.

This document is the single source of truth for ZMRP field mapping.

## Financial Fields

| Column | Field | Purpose |
|---------|---------|---------|
| BE | מטבע FOB | Currency |
| BZ | מחיר FOB | Financial Source of Truth |
| BX | מחיר מכירה | Exchange rate of the matrix only (MX_COST, 2027-01-02) |
| BY | כפלן | Exchange rate of the matrix only (MX_COST, 2027-01-02) |
| BD | מטבע | Currency of BX; exchange rate of the matrix only (MX_COST, 2027-01-02) |

## Approved Rules

- BZ is the only financial source of truth.
- BE is used as the currency field.
- BX is not used in inventory planning decisions. It is read only to work out the
  exchange rate to the shekel: BX ÷ BY ÷ BZ, for rows whose BD is ILS, the median of each
  BE currency (`fxOf`).

# Inventory Fields

| Column | Field | Purpose |
|----------|----------|----------|
| CA | סה"כ מלאי | Total Stock |
| DC | מלאי פנוי | Available Stock |
| CH | הז. רכש | Open Purchase Orders |

# Verification

All mappings below were checked character-by-character against the production
ZMRP export column list. 30 of 34 code lookups match the export header
directly; 2 resolve through a documented alternate name; 2 refer to columns
the export does not contain.

| Column | Field | Status |
|----------|----------|----------|
| BI | רמת שרות | **Verified.** Present in the export. |
| U | היררכייה3 | **Verified.** Accessories are identified by this description; the export has no separate "אביזרים" column. |
| CK | בהעברה | **Verified.** Now counted toward availability alongside open purchase orders. |
| I | סוג חומר | **Verified.** Z001 = import, Z004 = local. Filter and display only — no effect on any calculation. |
| AG | סוג MRP | **Verified.** `PD` marks items bought to order and not held in running stock — 1,749 of 7,566 (23%). `isPD()` suppresses their safety-stock and reorder-point recommendations. |

## Observed value ranges (production export, 7,566 items)

| Column | Values | Consequence |
|----------|----------|----------|
| BI רמת שרות | 50 · 80 · 95 only — no blanks | All three are pinned legacy Z values, so the `zFor()` fix changes nothing on today's data. It is insurance: a service level set to 97 or 98 in SAP would previously have received 90%-level protection. |
| AG סוג MRP | `PD` on every item at service level 50 | The two markers agree; on-demand items are consistently flagged. |

## Columns the export does not contain

| Field | Consequence |
|----------|----------|
| הזמנות לקוח חסומות | Blocked customer orders are not excluded from coverage. |
| תיאור קבוצת חומרים | Resolved through `תיא.קבוצ.חומרים` (L). |
| ETA · MOQ | Not computed. |

# Planning Parameters

| Column | Field | Purpose |
|----------|----------|----------|
| BI | רמת שרות | Service Level |
| BJ | מלאי בטחון | Current Safety Stock |
| BK | נק.הז.מחדש | Current Reorder Point |
| BL | אספ.מתוכנ. | Lead Time |
| BN | מל.בט.מינ. | Minimum Safety Stock |

# Demand History

| Column | Field | Purpose |
|----------|----------|----------|
| CL | צר.השנה | Current Year Demand |
| CM | צר.שנה-1 | Previous Year Demand |
| CN | צר.שנה-2 | Two Years Ago Demand |

# Monthly Consumption Pattern

| Columns | Purpose |
|----------|----------|
| CO-CZ | Last 12 Months Consumption History |

# Customer Demand

| Column | Field | Purpose |
|----------|----------|----------|
| DA | כמות בהז.פ | Open Customer Orders |
| DB | אספקות פת. | **Customer delivery not yet issued.** Neither customer demand nor open purchase orders (11.11, corrected 15.11). Shown as an info line in the item card. |

When a customer delivery is opened in SAP, its quantity leaves «כמות בהז.פ»
and appears in «אספקות פת.» until it is issued. The goods are already
assigned to the delivery from stock, so they are no longer in «מלאי פנוי»
(DC): in the report uploaded on 15.11, for 779 of the 786 items with DB, total stock −
free stock equals DB exactly (2 more: it covers it). The customer is already
served from the shelf. DB is therefore neither demand nor supply:

- **Until 11.11** the tool added DB to the open purchase orders — a delivery
  to a customer counted as stock on its way in (coverage, «purchase in transit
  toward surplus», the ETA report).
- **11.11–15.11** it was added to customer demand instead (DA + DB). That
  counted the same units twice: 664 items in that report showed «non-free
  stock against the order — check» for an order that was already picked.
- **From 15.11** customer demand is DA only, open purchase is CH only.

# Document Status

## Completed

- Financial Fields
- Inventory Fields
- Planning Parameters
- Demand History
- Monthly Consumption Pattern
- Customer Demand

## Pending Validation

- Service Level (BI)
- Additional ZMRP fields not yet documented

## Next Step

Compare all documented fields against the current ZMRP export and verify field names and business meaning.
