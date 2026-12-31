/** Shared user-facing strings — one tagline, no repeated pitch copy. */

export const SITE_NAME = 'ObscuraVT'

export const SITE_TAGLINE = 'The interactive archive for VTubers and fans.'

/** Default page title (browser tab + link previews). */
export const SITE_TITLE = `${SITE_NAME} — The interactive archive for VTubers and fans`

export const SITE_HERO = 'The interactive archive for VTubers and fans.'

export const SITE_DESCRIPTION =
  'Fans: discover small VTubers, file their best moments, and play along. VTubers: a new way to interact with your fans. Free. No cut.'


/** Public X account for feedback and profile-link requests. Handle is the single source. */
const X_HANDLE = 'blujayrx'
const X_AT_HANDLE = `@${X_HANDLE}`

export const SITE_CONTACT = {
  handle: X_HANDLE,
  atHandle: X_AT_HANDLE,
  url: `https://x.com/${X_HANDLE}`,
} as const

export const TESTING_BANNER = {
  label: '◈ EARLY TESTING',
  body: 'ObscuraVT is currently in early testing. Things may break.',
  feedback: `Report feedback to ${X_AT_HANDLE} on X`,
} as const

export const EMPTY = {
  clips: 'No clips on file yet.',
  circle: 'Follow creators from Discover to track their activity here.',
  circleQuiet: 'Nothing new in your Circle.',
  schedule: 'No schedule on file.',
  bets: 'No open predictions.',
  cmdmi: 'No active goal on file.',
  notifications: 'All quiet. No notifications.',
  weekly: 'Loading digest…',
  digestOffline: 'Digest unavailable.',
} as const
/** Dossier folio controls and honest empty states; no invented world records. */
export const DOSSIER = {
  open: 'Open dossier',
  close: 'Close dossier',
  pages: 'Dossier pages',
  profile: 'Profile',
  subjectArchive: 'ObscuraVT / Subject Archive',
  archiveTab: 'Subject Archive',
  codename: 'Codename',
  handle: 'Handle',
  filedUnder: 'Filed under',
  platform: 'Platform',
  partOf: 'Part of',
  snapshot: 'Subject snapshot',
  noSnapshot: 'No subject snapshot on file.',
  onRecord: 'FILE ON RECORD',
  subjectRecord: 'Subject record / 01',
  previous: '← Previous',
  next: 'Next →',
  swipeHint: 'Swipe left for the next page · right to go back',
  world: 'World',
  clips: 'Clips',
  art: 'Art',
  lore: 'Lore',
  characters: 'Characters',
  noLore: 'No world lore on file.',
  noCharacters: 'No characters on file.',
  collective: 'Collective on file',
  members: 'Members',
  artEmpty: 'No art on file.',
  artUnavailable: 'Art is temporarily unavailable.',
  artTitle: 'Collected art',
  artImage: 'Fan art',
  artExpand: 'Expand artwork',
  artSource: 'View source',
  submittedBy: 'Submitted by',
  artAll: 'Gallery →',
  clipsAll: 'All clips →',
  claimed: '● CLAIMED FILE',
  unclaimed: '● UNCLAIMED FILE',
  requestLink: `Is this you? Message ${X_AT_HANDLE} on X to get this profile linked to your account.`,
  /** Dossier button to the /claim page (CMO spec, Nov 16 2026). */
  claimCta: 'CLAIM THIS FILE →',
  pictures: 'Pictures',
  picturesOpen: 'Open post on X',
} as const

/** Add-a-VTuber form — paste a profile link, then edit anything that was pulled. */
/** One line on /bets. Scraps only come from site activity (see /shop restock copy) and only
 * buy site titles; there is no payment or cash-out path in the app. */
export const BETS_SCRAPS_NOTE =
  "Scraps are ObscuraVT's own play currency. You earn them on the site, they only work here, and they can't be bought or cashed out."

/** Discover map first-visit hint, second line. The niche line restates the Add VTuber
 * niche step (VTUBER_SUBMIT.steps.niche.instruction) for people browsing. */
export const DISCOVER_MAP_HINT = {
  vibe: 'Personality constellations — not genre buckets.',
  niche: 'Niche rooms — find creators by exactly what makes them different.',
}

export const VTUBER_SUBMIT = {
  pasteLink: 'Paste an X, YouTube, or Twitch profile link',
  linkPlaceholder: 'twitch.tv/name',
  lookingUp: 'Pulling the profile…',
  lookupFailed: "Couldn't pull the profile. The link is saved — fill in the rest on the next step.",
  lookupX: 'Saved the X link and handle. Add the name, bio, and a picture on the next step.',
  alreadyInVault: (name: string) => `${name} is already in the Vault.`,
  alreadyNominated: (name: string) =>
    `${name} has already been nominated and is waiting for approval.`,
  alreadyUnsure: 'That handle already matches more than one creator. An admin will sort it out.',
  steps: {
    signin: {
      title: 'Sign in to nominate',
      instruction: "We'll bring you back here to finish the form.",
    },
    link: {
      title: 'Profile link',
      instruction:
        "Paste the creator's X, YouTube, or Twitch profile link and we'll pull in what we can. You can also skip this and enter the details yourself.",
    },
    details: {
      title: 'Details',
      instruction: "Check the name, handle, platform, bio, and picture. Edit anything that's wrong or missing.",
    },
    tags: {
      title: 'Vibe tags',
      instruction: "Add a few that fit, or skip if you're not sure.",
    },
    niche: {
      title: "What's your niche?",
      instruction: 'Pick the room that matches what makes you different, so fans looking for exactly that can find you.',
    },
    constellation: {
      title: 'Which constellation fits your vibe?',
      instruction: 'This is what puts you on the constellation pages and in Find My Oshi results.',
    },
    review: {
      title: 'Review',
      instruction: "Look over the nomination, then submit it. It stays off the maps until it's approved.",
    },
  },
  skipLink: 'Enter details by hand',
  skipTags: 'Skip',
  constellationLabel: 'Constellation',
  noNiche: 'No niche was picked.',
  noConstellation: 'No constellation was picked.',
  addCategory: 'Add a new category',
  addCategoryButton: 'Add',
  addCategoryHint: 'New categories are reviewed before they appear on the site.',
  categoryNew: 'New',
  closeMatch: (name: string) => `Did you mean ${name}? That's already on the list.`,
  customLimit: 'You can suggest up to 3 new categories.',
  reviewNiche: 'Niche',
  reviewConstellation: 'Constellation',
  reviewNewCategories: 'New categories',
  next: 'Next',
  back: 'Back',
  signIn: 'Sign in',
  stepOf: (current: number, total: number) => `Step ${current} of ${total}`,
  submittedTitle: 'Submitted for review!',
  submittedBody: 'Your VTuber will appear on the maps once approved.',
  reviewedBeforeMaps: "We check each nomination to make sure it's a real VTuber channel that isn't already on the map.",
} as const

/** Homepage hero (CMO spec, Nov 16 2026). */
export const HOME_HERO = {
  title: 'The interactive archive for VTubers and fans.',
  sub: {
    fans: { label: 'Fans:', text: 'discover small VTubers, file their best moments, and play along.' },
    creators: { label: 'VTubers:', text: 'a new way to interact with your fans. Free. No cut.' },
  },
  findOshi: 'FIND MY OSHI →',
  nominate: 'NOMINATE A SUBJECT →',
  fileClip: '+ FILE A CLIP',
  joinVault: '+ JOIN THE VAULT',
} as const

/** Homepage share card lines (CMO spec). The second line is the site tagline. */
export const HOME_SHARE_LINE = 'YOU FOUND THEM FIRST.'

/** Find My Oshi results + share (CMO spec). */
export const OSHI_SHARE = {
  resultHeading: 'YOUR OSHI FILE',
  shareLabel: 'SHARE MY FILE',
} as const

/** Claim request form (CMO copy, Nov 16 2026). */
export const CLAIM_FORM = {
  heading: 'FILE A CLAIM',
  submit: 'SUBMIT CLAIM →',
  sentTitle: 'REQUEST ON FILE.',
  sentBody: 'Pending review.',
} as const

/** Badge on the i-th quiz result: how closely it fits your answers, not a ranking of creators. */
export function oshiMatchBadge(i: number): string {
  return `MATCH ${String(i + 1).padStart(2, '0')}`
}

export function oshiShareText(topMatch: string): string {
  return `My oshi file came back: ${topMatch}. Matched by vibe, not sub count. Find yours →`
}

/** Per-page titles/descriptions (CMO spec). Find My Oshi's question count is filled in from the quiz data. */
export const PAGE_META = {
  findMyOshi: {
    title: 'Find My Oshi — VTuber vibe quiz · ObscuraVT',
    description: (questionCount: number) =>
      `${questionCount} questions. No follower counts. Get matched to VTubers by vibe.`,
  },
  discover: { title: 'Vibe Map — browse VTubers by personality · ObscuraVT' },
  clips: { title: 'Raw Clips — every clip links back to the creator · ObscuraVT' },
  /** Per-route titles/descriptions, Dec 11 2026 (CMO punch list, each line checked against the code). */
  search: { title: `Search the Archive · ${SITE_NAME}`, description: "Search small VTubers by name, vibe tag or constellation." },
  schedule: { title: `Stream Schedule · ${SITE_NAME}`, description: "See when VTubers on file go live." },
  leaderboard: { title: `Leaderboard · ${SITE_NAME}`, description: "Fans ranked by Scraps and prediction accuracy." },
  help: { title: `Help · ${SITE_NAME}`, description: "How ObscuraVT works, from finding VTubers to claiming your file." },
  resources: { title: `Creator Resources · ${SITE_NAME}`, description: "Chat-integrated games, setup tools and a debut checklist for VTubers." },
  bets: { title: `Bets · ${SITE_NAME}`, description: "Play predictions with Scraps, ObscuraVT's free play currency. No real money involved." },
  forums: { title: `Forums · ${SITE_NAME}`, description: "Talk VTubers with other fans." },
  weekly: { title: `The Weekly · ${SITE_NAME}`, description: "This week's new clips and bets on ObscuraVT." },
  fanArt: { title: `Fan Art · ${SITE_NAME}`, description: "Fan art of small VTubers, shared by fans." },
  discoveryGames: { title: `Discovery Games · ${SITE_NAME}`, description: "Quick games for finding your next oshi." },
  nominator: {
    title: 'Nominate a VTuber · ObscuraVT',
    description: 'Know a small VTuber who belongs on file? Nominate them. We verify, then file them.',
  },
} as const

/**
 * /claim page (CMO spec, Nov 16 2026). "What claiming does" lists only abilities that
 * owner-gated code grants today (ownsVtuber checks in app/api/schedule, cmdmi set_goal, qa,
 * karaoke status, stream-predictions, analytics, discovery-games/silhouette, collab/request,
 * vtubers/owner-edit).
 * The footer promise about take-downs is held until Jacob confirms it.
 */
export const CLAIM_PAGE = {
  title: 'CLAIM YOUR FILE',
  body: ['Your file is on record. Claiming it is free.', 'No agency. No exclusivity. No revenue split.'],
  doesTitle: 'What claiming does',
  doesIntro: 'Your file gets marked as yours ("Your dossier") and you unlock the Creator Dashboard:',
  does: [
    'Edit your file: change your bio and picture from the Creator Dashboard.',
    'Stream schedule: set your weekly stream slots.',
    'Chat Made Me Do It: run the stream ideas fans pitch and pledge scraps to.',
    'Fan Corner controls: host Q&A sessions, manage the karaoke queue, post stream predictions.',
    'Analytics: your Circle size and fan submissions on ObscuraVT.',
    'Silhouette game: set up your silhouette for the guessing game.',
    'Collab requests: send and get collab requests from other claimed creators who share a tag.',
    'Your file shows CLAIMED FILE instead of UNCLAIMED.',
  ],
  stepsTitle: 'How to claim',
  steps: [
    'Make a free ObscuraVT account.',
    'Send the request below with a link that proves the channel is yours.',
    'We check that your channel and socials link to each other, then hand you the keys.',
  ],
} as const

/**
 * Producer files (music producers who aren't VTubers). CMO copy, Nov 17 2026.
 * `section` is the directory name; rename here only. No prices, commission
 * status or rights claims anywhere: the commission page link covers those.
 */
export const PRODUCERS = {
  section: 'The Booth',
  stamp: 'PRODUCER FILE',
  archiveLabel: 'ObscuraVT / The Booth',
  kicker: 'Producer record / 01',
  name: 'Producer',
  photoCaption: 'FIG. 1 — PRODUCER',
  /** Header fields, mirroring the dossier's CLUSTER / FILED UNDER row. */
  sectionField: 'SECTION',
  filedUnderValue: 'FILED UNDER',
  creditsField: 'CREDITS',
  fieldNotes: 'FIELD NOTES',
  noBio: 'No field notes on file.',
  soundProfile: 'SOUND PROFILE',
  noSoundProfile: 'No sound profile on file.',
  servicesOnRecord: 'SERVICES ON RECORD',
  noServices: 'No services on file.',
  creditsOnRecord: 'CREDITS ON RECORD',
  noCredits: 'No public credits on record yet.',
  commission: 'OPEN COMMISSION PAGE',
  portfolio: 'Portfolio',
  linksLabel: 'Links',
  source: 'Source',
  musicBy: 'Music by',
  /** "[role] for [VTuber], [song]" — the page renders the VTuber as a link. */
  creditFor: 'for',
  share: 'Share',
  shareAria: (name: string) => `Share ${name}'s producer file`,
  backToBooth: 'Back to The Booth',
  /** Directory page (/producers). */
  directoryTitle: 'The Booth',
  directoryIntro: 'Producers who make music for VTubers. Every credit links to the release that names them.',
  directoryEmpty: 'No producers on file yet.',
  directoryNoMatch: 'No producers match that filter.',
  filterGenre: 'Sound',
  filterService: 'Service',
  filterAll: 'All',
  clearFilters: 'Clear filters',
  creditCount: (n: number) => (n === 1 ? '1 credit' : `${n} credits`),
  /** Door into The Booth from The Studio's creators' files. */
  studioDoor: 'Producers behind the music: The Booth →',
  shareTagline: 'Producers who make music for VTubers.',
  services: {
    original_songs: 'Original songs',
    stream_bgm: 'Stream BGM',
    covers_instrumentals: 'Covers & instrumentals',
    mixing_mastering: 'Mixing & mastering',
    jingles_alerts: 'Jingles & alerts',
  },
  roles: {
    produced: 'Produced',
    composed: 'Composed',
    mixed: 'Mixed',
    lyrics: 'Lyrics',
    bgm: 'BGM',
  },
  links: {
    youtube: 'YouTube',
    twitch: 'Twitch',
    x: 'X',
    bluesky: 'Bluesky',
    soundcloud: 'SoundCloud',
  },
} as const


/** Creator-side calls to action (CMO copy, Dec 1 2026). Claims are checked by hand; free, no agency, no cut. */
export const CREATOR_WAY_IN = {
  homeLine: 'VTuber? Your file may already be on record.',
  homeLink: 'Claim it, free.',
  navLabel: 'Claim your file',
  claimTop: 'THIS IS MY FILE: CLAIM IT',
  ownerDashboard: 'YOUR FILE: Open Creator Dashboard →',
} as const
