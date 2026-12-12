# The 12 Typography Decisions for a Design System

A typography system defines how text communicates hierarchy, meaning, personality, and structure across an interface. These twelve decision areas move from foundational choices to practical implementation.

## 1. Typeface selection

**Question:** Which typefaces will the system use?

- Classification: grotesque, neo-grotesque, geometric, humanist, serif, etc.
- One family versus multiple families
- Display versus text typefaces
- Variable versus static fonts
- Fallback font stack
- Licensing and language coverage

**Why it matters:** Typeface selection establishes much of the system's visual personality.

## 2. Type scale

**Question:** What font sizes are available, and how do they relate?

- Base font size (often 16px for web interfaces)
- Modular ratio, such as 1.125, 1.2, 1.25, or 1.333
- Number of scale steps
- Smaller sizes for captions and metadata
- Responsive scaling

**Why it matters:** The scale establishes hierarchy. It is a starting point, not a requirement that every element use a mathematically derived size.

## 3. Font weights

**Question:** Which weights are permitted, and what do they communicate?

- Regular (400) for body text
- Medium (500) for emphasis and controls
- Semibold (600) for headings
- Bold (700) for strong emphasis
- Whether light and black weights are needed

**Why it matters:** Too many weights can weaken hierarchy rather than improve it.

## 4. Line height

**Question:** How much vertical space should exist between lines?

- Tight for large display headings
- Moderate for UI labels and controls
- Generous for paragraphs
- Unitless ratios versus fixed line heights
- Relationship to vertical rhythm

**Why it matters:** Line height should respond to font size, typeface metrics, and expected line length.

## 5. Letter spacing

**Question:** How tightly or loosely are characters spaced?

- Negative tracking for large headlines
- Default spacing for body text
- Positive tracking for small uppercase labels
- Whether optical adjustments are needed

**Why it matters:** Different typefaces require different tracking adjustments, even at identical sizes.

## 6. Text color and contrast

**Question:** How does color reinforce typography?

- Primary text
- Secondary and muted text
- Disabled text
- Links and interactive text
- Error, success, warning, and informational text
- Light and dark theme behavior
- Accessibility contrast requirements

**Why it matters:** Color creates another level of hierarchy without changing size or weight.

## 7. Semantic typography roles

**Question:** Which reusable text styles does the system provide?

- Display and page headings
- Section headings
- Body text
- Supporting text
- Labels
- Captions
- Button text
- Data and numeric text
- Code and monospace text

**Why it matters:** This is where foundational decisions become practical design-system styles.

## 8. Alignment and text layout

**Question:** How should text occupy space?

- Left, center, or right alignment
- Maximum paragraph width
- Heading wrapping
- Hyphenation
- Truncation and ellipsis
- Line-clamping rules
- Wrapping long words and identifiers

**Why it matters:** These decisions are especially important for responsive interfaces.

## 9. Capitalization and text treatment

**Question:** What typographic conventions should the interface follow?

- Sentence case versus title case
- Uppercase labels and overlines
- Italics and underlines
- Bold emphasis
- Link decoration
- Abbreviations and acronyms

**Why it matters:** Consistent conventions help establish a recognizable interface voice.

## 10. Numerals and OpenType features

**Question:** How should special characters and numbers behave?

- Tabular versus proportional numerals
- Lining versus oldstyle numerals
- Ligatures
- Fractions
- Stylistic alternates
- Optical sizing
- Variable font axes

**Why it matters:** These choices are particularly important for dashboards, financial data, tables, and productivity software.

## 11. Responsive typography and accessibility

**Question:** How does the system adapt to different users and devices?

- Mobile versus desktop typography
- Fluid font sizes using `clamp()`
- Browser zoom and text scaling
- User font-size preferences
- Minimum readable sizes
- Localization and text expansion
- Accessibility and readability

**Why it matters:** Responsive typography must preserve hierarchy and usability.

## 12. Typography tokens and implementation

**Question:** How are these decisions encoded and maintained?

- Primitive tokens for font families, sizes, weights, line heights, and spacing
- Semantic tokens for heading, body, caption, etc.
- CSS custom properties
- Font loading and performance
- Documentation and usage guidelines
- Rules for exceptions and overrides

**Why it matters:** The objective is a consistent, reusable system rather than unrelated CSS declarations.
