# Lou Fugier, portfolio

**[akulliaa.github.io/my-portfolio](https://akulliaa.github.io/my-portfolio/)**

I reverse-engineer closed systems to work out how they run. This site shows the
projects that came out of it, in English and French.

## Two versions of the same site

Same content, two ways to go through it. The switch is in the header.

**Travel** ("Voyage" in French) is the one you land on. There is no page to
scroll: ten stops sit on a line through a 3D landscape, one per project, and a
camera flies between them. Each stop has its own object, and two of them are
pianos you can play. Wheel, arrow keys, swipe, or a click on the line at the
bottom. Reaching the end of a long text stops there; it takes a separate push to
move on.

**Score** ("Partition") is a document, read top to bottom, with a piano roll
running behind the name.

Both have a dark and a light theme. Dark is the default.

## Built with

React 19, Vite, Sass and i18next. Travel adds three.js, through React Three
Fiber and drei, in a separate file that Score never downloads. The contact form
goes through EmailJS.

The piano roll, the sync diagram and the fog of war are drawn by hand in Canvas
2D. The sound is a small Web Audio synth: no audio files, and off until you ask
for it.

## Keeping the 3D smooth

- **Two shaders for every object.** Each extra kind of material is another
  shader to compile, and each compile froze the page. See
  `src/stage/materials.js` before adding one.
- **The scene stays hidden until its shaders are ready.** The other stops then
  load one at a time behind it, starting with the one you are heading for.
- **Model parts that share a material are merged**, so each model takes a
  handful of draw calls instead of up to 143.
- **Sharpness steps down** on machines that cannot keep up.

## Accessibility

- `prefers-reduced-motion` gets still frames and no camera flight.
- Every stop is one click away, and the keyboard works everywhere.
- Text that starts scrambled is always in the page in full for screen readers.

## What the content has to respect

- Nothing is claimed that is not in my CV, the project notes or the code.
- The C# of the Tale of Immortal mod was written by an AI coding agent (Claude
  Code) under my direction, and the site says so. What I claim is the
  architecture, the reverse engineering, the testing and the agent workflow.
- Every technology in the Stack chapter lists the projects it was used on.
  Things I only saw in class are listed separately.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173/my-portfolio/
npm run build
npm run deploy   # builds, then publishes dist/ to GitHub Pages
```

## Where things are

```
src/
  data/        projects, dates, links, stops, the two versions
  locales/     every visible sentence, in English and French
  shells/      one file per version: TravelShell, ScoreShell
  sections/    one file per chapter, shared by both
  stage/       the 3D world, its objects and its two materials
  components/  reusable parts, including the 2D canvases
  hooks/       travel gestures, theme, canvas wiring, reduced motion
  lib/         synth, generated score, palette, dates
  assets/      CVs, screenshots, 3D models
  styles/      tokens, base, one file per chapter
```

To change a stop's 3D object, drop a `<stop>.glb` in `src/assets/models`. The
names are in the README there.
