# Typography Semantic Roles

## Purpose

This document defines the available semantic typography roles for the design system. The roles describe recurring purposes of text, while their Large (L), Medium (M), and Small (S) variants provide different levels of visual emphasis.

The system has three configurations:

- **Maximum:** The complete permitted vocabulary: 15 styles across five families.
- **Default:** The starter selection available to a new project: 9 styles across four families.
- **Minimum:** A smaller starter selection for simpler projects: 5 styles across three families.

**Availability does not imply usage.** A project uses only the styles it needs. A project can enable additional styles from Maximum without inventing new roles. Minimum is always a subset of Default, and Default is always a subset of Maximum.

## Role inventory

| Family | Maximum | Default | Minimum |
|---|---|---|---|
| Display | L, M, S | L, M | — |
| Headline | L, M, S | L, M, S | L, M |
| Title | L, M, S | — | — |
| Body | L, M, S | M, S | M, S |
| Label | L, M, S | M, S | M |
| **Total** | **15** | **9** | **5** |

## Maximum: all permitted roles

### 1. Display

**Purpose:** The largest text on the screen, used for high-impact, short statements, hero banners, or bold marketing numerals.

- **Display L:** A massive “40% OFF” landing-page hero header.
- **Display M:** A large weather temperature, such as “72°”, on a dashboard.
- **Display S:** A key statistic or metric callout on a landing page.

### 2. Headline

**Purpose:** High-priority section headers that break up content and introduce major views or modules.

- **Headline L:** Main page title inside a settings or profile screen.
- **Headline M:** Section header such as “Recent Transactions” or “Payment Methods”.
- **Headline S:** Subsection title inside a card or modal dialog.

### 3. Title

**Purpose:** Medium-emphasis headers used for medium-sized components, list items, or card headers.

- **Title L:** Title of an individual notification card or an email subject line.
- **Title M:** Subheader above a form input group or a table column header.
- **Title S:** Compact list-item title, such as a contact name in a chat list.

### 4. Body

**Purpose:** Long-form text blocks, primary descriptions, and reading content designed for comfort over extended periods.

- **Body L:** Extended blog-post paragraphs, article copy, or policy documents.
- **Body M:** Default paragraph text in a card, description below a headline, or message bubbles.
- **Body S:** Secondary explanatory copy, helper text, or dense data-table cell contents.

### 5. Label

**Purpose:** Small, functional text attached to UI controls, interactive elements, or micro-metadata.

- **Label L:** Primary action-button text, such as “Submit Order”.
- **Label M:** Floating form-field labels or secondary button text, such as “Cancel”.
- **Label S:** Micro-captions, status badges, timestamps, or input helper errors.

## Default: starter styles

Default includes the following nine styles:

- **Display:** L, M
- **Headline:** L, M, S
- **Body:** M, S
- **Label:** M, S

The **Title** family is not enabled initially, but all three Title styles remain available in Maximum. Similarly, Display S, Body L, and Label L can be enabled when a project needs them.

### Why these choices?

- **Display L and M** make expressive typography available for projects that need hero statements or prominent numerals, without requiring any project to use them.
- **Headline L, M, and S** provide a full starter hierarchy for pages, sections, and subsections.
- **Body M and S** support ordinary content and smaller supporting or dense text; Body L remains available for projects emphasizing longer-form reading.
- **Label M and S** support common controls and small interface labels; Label L remains available for more prominent actions.
- **Title is omitted from Default** to avoid requiring a separate component-title hierarchy at project creation. Projects can enable it when distinguishing content-object titles from structural headlines becomes useful.

These rationales explain the practical consequences of the selected subset; they do not impose mandatory usage patterns.

## Minimum: smaller starter styles

Minimum includes the following five styles:

- **Headline:** L, M
- **Body:** M, S
- **Label:** M

Display, Title, Headline S, and Label S are not enabled initially, but all remain available in Default and Maximum.

### Why these choices?

- **Headline L and M** cover a page title and a section heading.
- **Body M and S** support ordinary content and smaller supporting text.
- **Label M** covers buttons, form labels, and small interface text.
- **Display is omitted** because expressive statements are a choice, not a basic need.
- **Headline S and Label S are omitted** because Body S can cover small text until a project needs a third heading level or a separate small label.

As with Default, these rationales do not impose mandatory usage patterns.

## Usage rules

1. **Maximum defines the boundary.** A project chooses from the 15 permitted styles.
2. **Default defines initial availability.** New projects start with nine styles, or with Minimum's five when a smaller set fits.
3. **No style is mandatory in a design.** Enabled styles can remain unused.
4. **Expansion is selective.** Additional styles are enabled from Maximum as needed.
5. **Roles and components are distinct.** A button, table, card, or navigation item consumes an available typography style; each does not automatically require its own semantic role.
6. **Style names do not prescribe numeric values.** Typeface, font size, weight, line height, and letter spacing are specified separately for each project or typography theme.
7. **Visual properties may overlap.** Two semantic roles may share identical typographic values while serving different purposes.

## What remains to be decided

This role vocabulary does not yet specify typefaces, font sizes, weights, line heights, letter spacing, color, responsive behavior, or component mappings. Those decisions belong to subsequent typography specification work.
