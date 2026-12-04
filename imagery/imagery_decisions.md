# Imagery Decisions for a Design System

What you need to understand to choose a project's imagery: whether it
is a real decision, what you decide, what is decided for you, and how
to pick. Compare the choices on the sample projects in `index.html`.

## Is imagery a real decision?

**Yes, but not one the system can make for you.** Every other tool
here turns a choice into values: a radius, a shadow, a duration.
Imagery can't, because the system doesn't make the pictures.
Photographers, illustrators, stock libraries, AI tools and your users
do. So the imagery tool does three jobs:

1. **Helps you decide what the imagery should be.** A short brief that
   anyone who supplies images can follow.
2. **Makes images from any source look like one set.** Cropping,
   framing and colour treatment, mostly as CSS.
3. **Makes images behave.** Loading, missing images, text over
   images, dark mode and accessibility.

Most people think of the first job when they hear "imagery". In a
product, the other two decide whether images look intentional or
pasted in, and they are where a design system helps most.

**You can't opt out completely.** A product with no pictures of its
own still shows people's avatars and other companies' logos. So every
project uses this tool, even one that answers "none" to every choice.

### Three kinds of image

Images differ by **who controls them**, and that decides which rules
apply. Every image in a project is one of these:

| Kind | What it is | Who controls it |
|------|------------|-----------------|
| Brand | Heroes, backgrounds, spot illustrations | You |
| Content | The subject itself | You choose; you show it as it is |
| Supplied | Avatars, logos, user uploads | Nobody |

- **Brand** images exist to set a mood: a hero photo, an illustration
  in an empty state, a pattern on a sign-in page. The brief, colour
  treatment and framing all apply.
- **Content** images are what the page is about: the car in a review,
  the animal in a field guide, a product, a screenshot of your app, a
  customer in a testimonial. You choose them, but changing their
  colours would misrepresent them, so only framing applies. **Content
  is never recoloured or dimmed.**
- **Supplied** images arrive from outside: people's avatars, company
  logos, photos users upload. Only framing and fallbacks apply.

The rest of this document says which kind each rule is for.

## 1. Medium: what is the Brand imagery made of?

**Question:** For each place Brand imagery appears, is it a photo, an
illustration, a generated pattern, or nothing?

Content and Supplied images don't need this question: a car review
shows photos of cars because that's what the subject is.

**Choices:**

| Medium | Covers | Feel |
|--------|--------|------|
| none | Type, colour and icons only | Plain, tool-like |
| photography | Real scenes, people, places | Real, specific |
| illustration | Drawn things, 3D that depicts things | Friendly |
| abstract | Generated patterns and gradients | Atmospheric |

| Medium | Examples |
|--------|----------|
| none | Linear's app, GitHub, most admin tools |
| photography | Airbnb, Apple product pages, magazines |
| illustration | Slack, Mailchimp, Duolingo |
| abstract | Stripe's gradients, Vercel's grids |

**Stock is a source, not a medium.** Stock photos are photography,
and stock illustrations are illustration; the same rules apply.

### Placements: where Brand imagery goes

Brand imagery turns up in the same places in almost every product.
This checklist is fixed; your project says which medium, if any, fills
each one. A placement with no medium uses the right-hand column.

| Placement | Where | Without Brand imagery |
|-----------|-------|-----------------------|
| empty | An empty list, inbox, search | Large icon and text |
| error | 404, 500, offline pages | Icon and text |
| onboarding | First run, setup steps | Text and icons |
| success | Done, reward, celebration | Icon and motion |
| hero | Top of a landing page | Type alone |
| opener | Start of a section | Type alone |
| explainer | Feature explanation | Screenshot or icon |
| sign-in | Sign-in panel, splash screen | Plain surface |

Marketing pages also show Content images (product screenshots,
device mockups, testimonial portraits) and Supplied ones (a wall of
customer logos). Those follow their kind's rules, not this list.

**The answer** is a section per medium listing its placements:

    photography:
      placements: [hero, opener]
    illustration:
      placements: [empty, error, onboarding, success]

**Rules:**

1. **One illustration style per project.** Two styles look like two
   products, the same way two icon families do.
2. **Mediums mix only when each has its own job.** Photos for heroes
   and illustrations for empty states is fine; a photo hero on one
   page and an illustrated hero on the next is not. The build stops
   when a placement is listed under two mediums.
3. **Illustrations use the palette's colours only**, are drawn with
   the same line weight as the borders (`lines:`), and have corners
   that agree with `roundness:`. Like icons, they should look drawn
   with the same pen as everything else.
4. **Abstract is the one medium the system makes itself**, from the
   palette, the line weight and the space scale. It is the cheapest
   choice for a project with no image budget.

**How to pick:** ask these in order.

1. Is the product a tool people use all day, where pictures would get
   in the way? None in the app. Its empty states and error pages use
   a large icon and a plain sentence.
2. Is the subject itself visual (cars, food, places, fashion)?
   Photography, so Brand images match the Content around them.
3. Does the product need to explain ideas or feel friendly, for
   children or for a broad audience? Illustration.
4. Does the brand want atmosphere without a subject, or is there no
   budget for photos or drawings? Abstract.

A product and its marketing site often answer differently: a plain
app with a photographic site is common. List each medium with the
placements it fills.

**Why it matters:** the medium sets the voice of every page it
appears on. A wrong one makes a serious tool look childish or a
friendly one look cold.

**Sample projects:**

- **Corpo** (an internal tool for brokers, plus a staff portal): none
  in the app. The portal uses an abstract contour pattern on its
  sign-in panel and tinted stock photos for its hero and openers.
- **Playground** (a nature app for kids, plus a site for parents and
  teachers): illustrated critters for empty, error, onboarding and
  success; photos of kids outdoors for the site's hero and openers.
- **Automotive blog** (reviews, road trips, restorations): photography
  for heroes and openers, beside the cars in every article.

### Error pages need no server

A 500 or offline page appears when something is down, so its image
can't depend on a server or a CDN. Put it inline as SVG, or embed it
in the page.

## 2. Treatment: how are Brand photos coloured?

Only asked when a project has Brand photography. Illustrations are
already drawn in the palette's colours, abstract imagery is generated
from them, and **Content and Supplied images are never treated**.

**Two different things get called "treatment":**

- **The look:** warm or cool, contrasty or soft, bright or moody. This
  is **grading**, done when the photos are edited, and described in
  the brief (decision 4). CSS filters such as `contrast()` on every
  image look cheap and can't fix a badly lit photo.
- **Recolouring:** laying the palette's colours over every photo.
  CSS does this well, and it is what makes photos from different
  shoots and different stock libraries look like one set. This is
  what the setting controls.

**Question:** Are Brand photos shown as they are, or recoloured?

**Choices:**

| Treatment | What happens | Feel |
|-----------|--------------|------|
| natural | Shown as edited | Honest, real |
| tinted | The primary colour laid over the photo | Branded |
| mono | Greyscale | Editorial, serious |
| duotone | Darks become one colour, lights another | Graphic, loud |

**Duotone** turns a photo into two colours: its shadows take one
palette colour and its highlights another, like a two-ink print.
Spotify's 2015 campaign made it famous.

| Treatment | Examples |
|-----------|----------|
| natural | Most sites |
| tinted | Many corporate and university sites |
| mono | News, fashion, portfolios |
| duotone | Spotify (2015), music and event posters |

**Natural is the default.** Leave `treatment:` out unless the project
needs its photos pulled together.

**Colours are worked out for you:** tinted uses the primary colour;
duotone uses the darkest brand colour for darks and the primary for
lights. To choose others, name palette colours after the treatment:

    photography:
      treatment: duotone violet coral

The colours stay the same in dark mode. A duotone whose dark colour
turned light in dark mode would turn the photo into a negative.

**Grain** (`grain: yes`) adds a fine film-grain texture over treated
photos and abstract patterns. It suits retro or tactile brands. Leave
it out for none.

**How to pick:**

1. Do the photos sit next to Content photos that must stay true (a
   car's paint, a product's colour)? Natural, or treated photos will
   clash with untreated ones.
2. Do the photos come from many sources (stock, several shoots) and
   look like it? Tinted for a calm brand, mono for a serious one.
3. Is the brand loud and graphic on purpose? Duotone.

**Why it matters:** on a marketing site, treatment is one of the
strongest ways to make images look like yours rather than like
stock.

**Sample projects:** Corpo's portal: tinted in its primary, denim, to
pull stock photos together. Playground's site: duotone in violet and
coral, so kids' photos sit beside the bright critters. Automotive
blog: natural, because readers care about real paint colours and its
photos sit beside untreated press photos.

## 3. Abstract pattern: which pattern is generated?

Only asked when a project uses the abstract medium.

**Question:** Which pattern fills the project's abstract placements?

**Choices:**

| Pattern | What you see | Feel |
|---------|--------------|------|
| grid | Fine lines at even spacing | Precise, technical |
| dots | An even dot field | Light, modern |
| contour | Wavy lines like a map's contours | Calm, organic |
| gradient | Soft blend of palette colours | Atmospheric, warm |

| Pattern | Examples |
|---------|----------|
| grid | Vercel, Linear's docs, graph paper |
| dots | Many software company heroes |
| contour | Finance, mapping and outdoor brands |
| gradient | Stripe's colour fields |

**Grid is the default**, the quietest.

Everything else is worked out: lines are as thick as the borders'
lines, colours come from the palette, the spacing between lines comes
from the space scale, and the pattern stays faint enough that text on
top of it still passes contrast (the build checks this).

Shapes, blobs and 3D renders are not patterns: they need drawing, so
they are illustration.

**How to pick:** grid for a precise, technical brand; dots for a
lighter one; contour when the brand deals with data, land or nature
and wants something calmer than a grid; gradient for warmth and
atmosphere with no lines at all.

**Sample projects:** Corpo's portal uses contour: faint lines on its
sign-in panel that feel like a chart without being one.

## 4. The brief: what should the images look like?

This is the part no code can check against a photo. It still needs a
structure, or every brief becomes a page of adjectives nobody can
compare. So each medium has a few traits, each with a fixed set of
words, and the build checks the words.

**Photography:**

| Trait | Words | Means |
|-------|-------|-------|
| realism | documentary, staged | Caught or set up |
| light | natural, studio, dramatic | Where the light comes from |
| colour | muted, natural, vivid | How strong colours are |
| framing | detail, subject, scene | How close (several allowed) |
| people | none, secondary, central | How much people feature |
| energy | still, motion | Calm or moving |

**Illustration:**

| Trait | Words | Means |
|-------|-------|-------|
| geometry | geometric, organic | Ruled shapes or hand-drawn |
| fill | flat, shaded, textured | How surfaces are coloured |
| detail | minimal, medium, detailed | How much is drawn |
| dimension | flat, isometric, 3d | Depth |
| character | objects, characters | Things, or creatures with faces |

Line weight, corners and colour are not traits: they come from
`lines:`, `roundness:` and the palette.

Each brief also has:

- **`references:`**: three to five images to aim for (paths or
  links). One picture says more than all the traits.
- **`avoid:`**: what not to use. Stock photos have well-known
  clichés (handshakes, people pointing at screens, laughing at salad);
  name the ones your brand must never show.

**Sample projects:**

- **Corpo** stock photos: documentary, natural light, muted colour,
  subject framing, people secondary, still. Avoid handshakes, people
  pointing at screens, staged laughter.
- **Playground** illustrations: organic, flat, medium detail, flat,
  characters. Its photos: documentary, natural light, vivid colour,
  scene framing, people central, motion.
- **Automotive blog** photos: documentary, natural light, natural
  colour, detail and subject and scene, people secondary (a hand on
  the wheel), motion (panning shots). Avoid cars on white studio
  backgrounds, which is how manufacturers' press photos look.

## 5. Blurred preview: does the page show a preview while loading?

**Question:** Will your publishing system make a tiny blurred copy of
each Content image to show while the full one loads?

Medium and Unsplash do this: a blurry version of the photo, or its
main colour, appears at once and sharpens when the image arrives. It
makes image-heavy pages feel faster. It can't be done in CSS: the
system that publishes your images has to make the previews.

**Choices:** `blur preview: yes` or leave it out (no).

**How to pick:** yes when images are what people come for and your
publishing system can make previews (most can: Next.js, Astro,
Eleventy and image CDNs do). Otherwise no; the flat placeholder
(below) is enough.

**Sample projects:** the automotive blog says yes. Corpo and
Playground don't need it.

## Settings at a glance

    photography:                   # one section per medium used
      placements: [hero, opener]   # where it goes
      treatment: tinted            # natural, tinted, mono or duotone
                                   # leave out for natural
      light: natural               # the brief: <trait>: word
    illustration:
      placements: [empty, error]
      fill: flat
    abstract:
      placements: [sign-in]
      pattern: contour             # grid, dots, contour or gradient
                                   # leave out for grid
    grain: yes                     # leave out for no
    blur preview: yes              # leave out for no
    references:                    # 3 to 5
      - samples/ref-1.jpg
    avoid:                         # as many as needed
      - handshakes

## Decided for you

### Aspect ratios

**Answer: one fixed set of six, for every project.** Cameras, stock
libraries and press kits deliver standard shapes; ratios worked out
from anything else force awkward crops.

| Token | Ratio | Typical use |
|-------|-------|-------------|
| square | 1:1 | Avatars, logos, thumbnails, cards |
| portrait | 4:5 | People, heroes on phones |
| standard | 4:3 | Screenshots, cards |
| photo | 3:2 | What most cameras shoot; articles |
| wide | 16:9 | Video, marketing heroes |
| cinema | 21:9 | Banner heroes, section openers |

Layouts and components choose which to use. For consistency, give
each kind of image one main ratio: the automotive blog uses 3:2 in
articles and 21:9 for openers, Playground 1:1 for critter cards,
Corpo 4:3 for screenshots.

**Rules:**

1. **Wide crops change on phones.** A 21:9 hero is a thin strip at
   360px, so it switches to 4:5 or 1:1 (with `<picture>`).
2. **Each image can have a focal point**: the spot that must stay in
   view however the image is cropped, such as a face or a car's front
   wheel. It is two CSS variables, `--image-focus-x` and
   `--image-focus-y`, set on the image.
3. **Logos are never cropped**: scaled to fit inside their box.
4. **Content images whose whole subject must show are fitted, not
   cropped.** A car cut off at the bumper misrepresents it.

The layout patterns that apply these (Every Layout's Frame for
cropping, Cover for heroes, Reel for galleries, Imposter for panels
over images) belong to a separate layout layer. Imagery supplies the
ratios and focal points they read.

### Frames: corners, edges and shadows

**Corners** follow `../radius`: see its "Meaning" table and its
"Edges" rule rather than this summary.

| Image | Corners |
|-------|---------|
| Reaches the screen edge | Square on that side |
| Flush at the top of a card | The card clips it (`overflow: clip`) |
| On its own (article photo, screenshot) | `--radius-container` |
| Person avatar | Circle |
| Organisation logo | Container radius, at most 25%: never a circle |

**The edge.** A faint line just inside the image stops a pale photo,
or a logo on white, from melting into a white page. It is 1px of the
text colour at 12% opacity, so it follows dark mode. In projects
whose borders are bold or heavy **and** whose cards have lines
(`depth: outlined` or `hard` in `../elevation`), images get the
project's full line instead, so photos look outlined with the same
pen as the cards. Avatars 24px and under keep the faint edge
(the `small` class), because a thick line would swallow them.

| Project | lines | depth | Image edge |
|---------|-------|-------|------------|
| Corpo | thin | outlined | faint |
| Playground | bold | hard | full 2px line |
| Automotive blog | thin | outlined | faint |

An image filling the top of a card takes the card's line, not an
extra one.

**Shadows:** images have none of their own; they are content, not
objects you pick up. The exception is a product screenshot or device
mockup on a marketing page, which floats like a window: it uses
elevation's floating level (`--floating-shadow`, `--floating-border`).

Masks (blob shapes, circular crops of photos, slanted edges) are
flourishes for a brand or a component, not system rules.

### Loading

1. **Space is kept for every image before it arrives**, from its ratio
   or its width and height, so the page doesn't jump.
2. **While loading, the box is a flat fill** in the palette's surface
   colour. No shimmer: on a page of thumbnails it's noise.
3. **Images fade in** with motion's slow entrance (`--duration-slow`,
   `--ease-enter`, opacity only), because a fast fade across a large
   photo reads as a flash. Cached images appear at once. Under
   reduced motion the fade stays but is short (motion's rule).
4. **With `blur preview: yes`**, the preview fills the box instead of
   the flat colour.

### Missing images

| Kind | What shows instead |
|------|--------------------|
| Brand | Nothing: the placement uses its "without" column |
| Content | Flat fill, the `image` icon and the alt text |
| Person avatar | Initials on a category colour, or the `user` icon |
| Organisation logo | Initials in the logo's rounded square |

The `image` and `user` icons come from the project's icon sprite
(`../icons`) and have the same names in every icon family. Category
colours come from `../color_palettes`.

### Text over images

**A photo can be pure white anywhere**, so text on a photo is only
safe if something darkens the area under it. That something is a
**scrim**: a dark, partly see-through layer between the photo and
the text.

Three ways to do it; each component picks the one that fits:

| Method | What you see | Best for |
|--------|--------------|----------|
| gradient | Dark rising from the bottom | Editorial heroes, captions |
| flat | The whole photo evenly darker | Short centred headlines |
| panel | Text on a solid box over the image | Long text |

**Rules:**

1. **Text over photos is always light, and the scrim always dark**, in
   both light and dark mode. It is built from the palette's black.
2. **Under the text, the scrim is at least 55% black**, which gives
   white text 4.5:1 even over a pure white pixel. The build works the
   number out from the palette's actual black: a palette with a
   lighter black gets a stronger scrim.
3. **Content images get a gradient or a panel, never a flat scrim.**
   Darkening the whole subject changes how it looks.
4. **Text never sits on a face or on the subject.** Crop and set the
   focal point so it doesn't.
5. **Abstract patterns stay faint enough** that text on them passes
   against both the background and the lines (the build checks this).

**Sample projects:** the automotive blog uses gradients on its heroes
with the headline at the bottom. Playground's site uses panels,
because its bright duotone photos are too light for text. Corpo's
portal puts text straight on its contour pattern, and panels on its
tinted photos.

### Dark mode

| Kind | In dark mode |
|------|--------------|
| Illustration | Inline SVG in palette tokens, so it switches itself |
| Abstract | Generated from tokens, so it switches itself |
| Brand photo | Slightly darker, so it doesn't glare |
| Content photo | Untouched |
| Screenshot | The product's dark-mode screenshot, if there is one |
| Logo | On a light plate, in both modes |
| Avatar | Unchanged |

**Illustrators deliver SVG in the palette's colours.** That is what
lets an illustration switch with the mode. A raster illustration
needs a second, dark version.

**Logos sit on a light plate in both modes.** A dark logo on a
see-through background vanishes on a dark page, and you can't count
on every company supplying a light version. A plate in both modes
keeps a wall of logos consistent when someone switches.

## Rules components follow

- **Alt text does the image's job.** A Content image says what
  matters ("2026 Miata RF in Soul Red, front three-quarter view", not
  "red car"). A Brand image that only sets a mood is decorative:
  `alt=""`, so screen readers skip it. So is an empty-state or error
  illustration when the text beside it says the same thing (WCAG
  1.1.1).
- **Avatars next to a name are decorative**; the name says who it is.
  **Logos say the organisation's name**, not "logo".
- **No text inside images.** Text in a picture can't be translated,
  resized or read aloud. Diagrams keep their labels as live SVG text.
- **Moving imagery** (animated illustrations, video heroes) follows
  `../motion`'s reduced-motion rules and has a pause control if it
  runs more than 5 seconds (WCAG 2.2.2).
- **The first large image loads first.** The hero gets
  `fetchpriority="high"`; images further down get `loading="lazy"`.
  This is what Google's Largest Contentful Paint measures.
- **Serve several sizes** with `srcset` and `sizes`, so phones don't
  download desktop images, in AVIF or WebP with a JPEG fallback.
  Illustrations and logos are SVG.
- **Crops that change on phones** use `<picture>`.

The tool writes the rules and the CSS. Resizing images, converting
formats and making blurred previews is the job of each project's
framework or image service, which all do it well.

## Not decided here

**Icons** belong to `../icons`. The line between them: **an icon
labels, an illustration depicts.** An icon is one glyph that names a
thing, beside text or in a control. An illustration fills a placement
with a scene or a character. For empty, error, onboarding and success
placements, a project with illustration uses one; a project without uses
a large icon, no bigger than icons' "Largest size" (four times the
standalone size). An illustration of a bird is drawn, never the bird
icon enlarged.

**Layout patterns** (Frame, Cover, Reel, Imposter) belong to the
layout layer, which reads imagery's ratios and focal points.

**Glass, blur and video** are later decisions. Video follows the same
kinds and ratios, but its controls belong to a component.

## Who owns what

| Part | Owner |
|------|-------|
| Kinds, placements, medium, brief, treatment | imagery |
| Ratios, focal point, image edge, scrims over photos | imagery |
| Loading, missing images, dark-mode image rules | imagery |
| Abstract patterns | imagery |
| Corner tokens; avatar and logo shapes | `../radius` |
| Line width and colour the edge reads | `../borders` |
| Floating level for screenshots; depth | `../elevation` |
| Palette, black, surfaces, category colours | `../color_palettes` |
| Fade timing, reduced motion | `../motion` |
| Icons, the `image` and `user` icons, Largest size | `../icons` |
| Space scale for patterns | `../spacing` |
| Frame, Cover, Reel, Imposter | layout layer |

## Sources

- Heydon Pickering and Andy Bell, Every Layout: "Frame", "Cover",
  "Reel", "Imposter".
- WCAG 2.2: 1.1.1 Non-text Content; 1.4.3 Contrast (Minimum); 1.4.11
  Non-text Contrast; 2.2.2 Pause, Stop, Hide.
- web.dev, "prefers-color-scheme": dimming images in dark mode.
- web.dev, "Optimize Largest Contentful Paint" and "Optimizing
  resource loading with the Fetch Priority API".
- Unsplash License and Pexels License: free use without attribution.
- Slack, Mailchimp and Atlassian illustration guidelines; IBM Design
  Language, "Photography": examples of briefs organised by traits.
