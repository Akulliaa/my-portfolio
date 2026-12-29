/**
 * Structured, language-independent portfolio data.
 *
 * Only non-translatable values live here: dates, URLs, images, technology
 * names and figures. Every visible sentence is stored in `src/locales/*.json`
 * and looked up through the id of each entry.
 *
 * Accuracy rules this file follows, and that any edit must keep:
 *   - Nothing is claimed that is not in the CVs, the project briefs or the repos.
 *   - The Tale of Immortal mod states openly that the C# was written by an AI
 *     coding agent under Lou's direction.
 *   - Freelance quotes were issued but no client work was ever delivered, so no
 *     client engagement appears anywhere.
 *   - Every technology in INSTRUMENTS carries the `from` list of the projects
 *     that actually used it. No `from`, no entry.
 */

/**
 * Each project carries its image's intrinsic size. Without it a lazily loaded
 * screenshot reports zero height until it is fetched, which is fine in a
 * vertical page and wrecks the layout of a horizontal one.
 */
import noitaImg from '../assets/work/noita-kirja.webp'
import toiImg from '../assets/work/tale-of-immortal.webp'
import holoreedImg from '../assets/work/holoreed.webp'
import atimImg from '../assets/work/atim.webp'
import pianoImg from '../assets/work/piano-roll.webp'

export const PROFILE = {
  name: 'Lou Fugier',
  email: 'fugierlou@gmail.com',
  phone: '+33 7 82 67 32 72',
  phoneHref: '+33782673272',
  location: 'Villard-de-Lans, France',
  /** The SIREN is its first nine digits. */
  siret: '102 637 691 00019',
  github: 'https://github.com/Akulliaa',
  githubLabel: 'github.com/Akulliaa',
  linkedin: 'https://www.linkedin.com/in/lou-fugier-828b8a268/',
  linkedinLabel: 'in/lou-fugier',
  website: 'https://akulliaa.github.io/my-portfolio/',
}

/**
 * The six chapters of the page, in order. `tone` picks the accent each chapter
 * biases towards, so the whole document reads as one modulating score.
 */
export const CHAPTERS = [
  { id: 'hero', num: '01', tone: 'gold' },
  { id: 'thesis', num: '02', tone: 'violet' },
  { id: 'work', num: '03', tone: 'gold' },
  { id: 'trace', num: '04', tone: 'cinnabar' },
  { id: 'instruments', num: '05', tone: 'violet' },
  { id: 'signal', num: '06', tone: 'gold' },
]

/** The three pieces of evidence behind the "opaque to legible" thesis. */
export const EVIDENCE = [
  { id: 'binary', from: 'toi' },
  { id: 'alphabet', from: 'noita' },
  { id: 'audio', from: 'piano' },
]

/**
 * Projects, strongest first. The first two are `feature: true` and get a
 * full-bleed case study; the rest share the smaller grid.
 *
 * `specs` is the only place figures are allowed to appear. Keeping them in one
 * quiet block is deliberate: prose that is 40% digits stops being readable.
 */
export const PROJECTS = [
  {
    id: 'toi',
    feature: true,
    tone: 'gold',
    image: toiImg,
    imageSize: { w: 1000, h: 600 },
    period: { start: '2026-06', end: null },
    role: 'solo',
    links: [{ id: 'nexus', href: 'https://www.nexusmods.com/taleofimmortal/mods/87' }],
    specs: [
      { id: 'csharp', value: '~105k' },
      { id: 'patches', value: '~160' },
      { id: 'protocol', value: '54' },
      { id: 'releases', value: '11' },
      { id: 'locales', value: '4' },
    ],
    tech: [
      'C#',
      '.NET 4.7.2',
      'Unity IL2CPP',
      'MelonLoader',
      'HarmonyX',
      'Ghidra',
      'TCP/UDP',
      'Python',
      'Claude Code',
    ],
    /** Rendered as a standing disclosure, not a footnote. */
    disclosure: 'ai',
  },
  {
    id: 'noita',
    feature: true,
    tone: 'violet',
    image: noitaImg,
    imageSize: { w: 1600, h: 754 },
    period: { start: '2026-11', end: '2026-12' },
    role: 'solo',
    links: [{ id: 'live', href: 'https://akulliaa.github.io/noita-kirja/' }],
    specs: [
      { id: 'lines', value: '~14.5k' },
      { id: 'pages', value: '15' },
      { id: 'migrations', value: '15' },
      { id: 'weeks', value: '2.5' },
      { id: 'cost', value: '0 €' },
    ],
    tech: [
      'Svelte 5',
      'TypeScript',
      'Supabase',
      'PostgreSQL',
      'Row Level Security',
      'PL/pgSQL',
      'Canvas 2D',
      'Web Audio',
      'Lua',
      'GitHub Actions',
    ],
  },
  {
    id: 'holoreed',
    tone: 'cinnabar',
    image: holoreedImg,
    imageSize: { w: 1058, h: 323 },
    period: { start: '2023-09', end: '2024-06' },
    role: 'team',
    award: true,
    links: [{ id: 'code', href: 'https://github.com/Akulliaa/HoloReed' }],
    specs: [{ id: 'award', value: '2024' }],
    tech: ['Python', 'REST API', 'MySQL', 'JavaScript', 'HTML5', 'CSS3'],
  },
  {
    id: 'atim',
    tone: 'gold',
    image: atimImg,
    imageSize: { w: 1400, h: 663 },
    period: { start: '2023-06', end: '2023-09' },
    role: 'intern',
    context: 'atim',
    links: [{ id: 'live', href: 'https://www.atim.com/acw-battery-life/' }],
    specs: [{ id: 'ranges', value: '7' }],
    tech: ['JavaScript', 'Node.js', 'C++', 'Qt', 'MySQL'],
  },
  {
    id: 'piano',
    tone: 'violet',
    image: pianoImg,
    imageSize: { w: 1400, h: 745 },
    period: { start: '2023', end: '2023' },
    role: 'solo',
    links: [{ id: 'code', href: 'https://github.com/Akulliaa/Piano-Roll-App' }],
    specs: [],
    tech: ['Python', 'MIDI'],
  },
]

/**
 * One continuous trace from prépa to today, drawn as a timeline.
 *
 * `lane` groups rows vertically: school, work, build, life.
 * `end: null` means ongoing. Dates are YYYY or YYYY-MM.
 */
export const TRACE = [
  { id: 'cpge', lane: 'school', start: '2019-09', end: '2021-06', place: 'Grenoble' },
  { id: 'esigelec', lane: 'school', start: '2021-09', end: '2026-03', place: 'Rouen' },
  { id: 'bde', lane: 'life', start: '2022-09', end: '2023-06', place: 'Rouen' },
  { id: 'atim', lane: 'work', start: '2023-06', end: '2023-09', place: 'Villefontaine' },
  { id: 'holoreed', lane: 'build', start: '2023-09', end: '2024-06', place: 'Rouen', award: true },
  { id: 'reekon', lane: 'work', start: '2025-09', end: '2025-12', place: 'Taipei' },
  { id: 'diploma', lane: 'school', start: '2026-03', end: '2026-03', place: 'Rouen', point: true },
  { id: 'micro', lane: 'work', start: '2026-04', end: null, place: 'France', point: true },
  { id: 'toi', lane: 'build', start: '2026-06', end: null, place: 'Remote' },
  { id: 'noita', lane: 'build', start: '2026-11', end: '2026-12', place: 'Remote' },
]

/**
 * Bounds of the trace axis, with a pivot: everything before June 2023 is
 * compressed into the first third of the width. Two years of preparatory
 * classes do not need a quarter of the chart, and the last eighteen months do.
 */
export const TRACE_RANGE = {
  start: '2019-09',
  end: '2027-01',
  pivot: '2023-06',
  pivotAt: 0.32,
}

/** The two professional experiences, expanded under the trace. */
export const EXPERIENCES = [
  {
    id: 'reekon',
    start: '2025-09',
    end: '2025-12',
    tech: ['Python', 'Svelte', 'Open WebUI', 'LLM APIs', 'SQLite', 'Docker', 'AWS', 'Headscale'],
  },
  {
    id: 'atim',
    start: '2023-06',
    end: '2023-09',
    tech: ['JavaScript', 'Node.js', 'C++', 'Qt', 'MySQL'],
  },
]

/**
 * The stack, grouped by what it is for. Every item names the projects it was
 * actually used on, and the UI shows them — a skill with no evidence is not
 * listed. `note` flags anything that would otherwise be read as more than it is.
 */
export const INSTRUMENTS = [
  {
    id: 'languages',
    items: [
      { name: 'Python', from: ['reekon', 'holoreed', 'piano', 'toi'] },
      { name: 'TypeScript', from: ['noita'] },
      { name: 'JavaScript', from: ['atim', 'holoreed', 'site'] },
      { name: 'SQL', from: ['noita', 'holoreed', 'atim'] },
      { name: 'C#', from: ['toi'], note: 'ai' },
      { name: 'Lua', from: ['noita'] },
      { name: 'C++', from: ['atim'] },
      { name: 'Bash', from: ['toi', 'reekon'] },
    ],
  },
  {
    id: 'backend',
    items: [
      { name: 'REST APIs', from: ['holoreed', 'atim', 'reekon'] },
      { name: 'Node.js', from: ['atim'] },
      { name: 'PostgreSQL', from: ['noita'] },
      { name: 'Row Level Security', from: ['noita'] },
      { name: 'PL/pgSQL', from: ['noita'] },
      { name: 'Supabase', from: ['noita'] },
      { name: 'MySQL', from: ['holoreed', 'atim'] },
      { name: 'SQLite', from: ['reekon'] },
      { name: 'TCP / UDP protocols', from: ['toi'] },
    ],
  },
  {
    id: 'frontend',
    items: [
      { name: 'Svelte 5', from: ['noita', 'reekon'] },
      { name: 'React', from: ['site'] },
      { name: 'Vite', from: ['noita', 'site'] },
      { name: 'Sass', from: ['site'] },
      { name: 'Canvas 2D', from: ['noita', 'site'] },
      { name: 'Web Audio', from: ['noita', 'site'] },
      { name: 'HTML5 / CSS3', from: ['holoreed', 'atim', 'site'] },
    ],
  },
  {
    id: 'infra',
    items: [
      { name: 'Docker', from: ['reekon'] },
      { name: 'AWS (EC2, VPC)', from: ['reekon'] },
      { name: 'Headscale / WireGuard', from: ['reekon'] },
      { name: 'Linux', from: ['reekon', 'atim'] },
      { name: 'GitHub Actions', from: ['noita', 'site'] },
      { name: 'Git', from: ['toi', 'noita', 'reekon', 'atim', 'site'] },
    ],
  },
  {
    id: 'reversing',
    items: [
      { name: 'Ghidra', from: ['toi'] },
      { name: 'Unity IL2CPP', from: ['toi'] },
      { name: 'HarmonyX patching', from: ['toi'] },
      { name: 'MelonLoader', from: ['toi'] },
      { name: 'Protocol design', from: ['toi'] },
      { name: 'Log-evidence debugging', from: ['toi', 'noita'] },
    ],
  },
  {
    id: 'ai',
    items: [
      { name: 'LLM API integration', from: ['reekon'] },
      { name: 'Response streaming', from: ['reekon'] },
      { name: 'Dynamic system prompts', from: ['reekon'] },
      { name: 'Open WebUI', from: ['reekon'] },
      { name: 'Agent workflows', from: ['toi', 'noita'] },
      { name: 'Guard hooks & regression gates', from: ['toi'] },
    ],
  },
]

/** Studied, not yet shipped. Listed separately rather than mixed in above. */
export const ALSO_STUDIED = ['FastAPI', 'Django', 'Next.js', 'Java', 'PHP', 'Active Directory']

/** Short names used by the `from` lists above. */
export const SOURCE_LABELS = {
  toi: 'Tale of Immortal',
  noita: 'Noita Kirja',
  reekon: 'Reekon Security',
  atim: 'ATIM',
  holoreed: 'Holo’Réed',
  piano: 'Piano Roll',
  site: 'This site',
}

/**
 * "Playable in four languages", in the four languages the Tale of Immortal mod
 * ships in. Same text whatever language the page is in, so not in the locales.
 */
export const TOI_LANGUAGES = [
  { lang: 'en', text: 'Playable in four languages' },
  { lang: 'zh-Hans', text: '支持四种语言' },
  { lang: 'zh-Hant', text: '支援四種語言' },
  { lang: 'ko', text: '4개 언어 지원' },
]

/** Spoken languages. Levels are i18n keys, not ratings. */
export const LANGUAGES = ['french', 'english']

/** Current availability. Drives the status pill and the contact chapter. */
export const STATUS = {
  open: ['cdi', 'vie', 'freelance'],
  /** Registered micro-entreprise — he can invoice today. No client work yet. */
  microSince: '2026-04',
  regions: ['europe', 'asia'],
}
