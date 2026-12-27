// The tour's script: seven chapters, each a few stops. A stop names the page it happens on (a route, with {track},
// {lesson} and {boss} filled in from the learner's own content when the tour starts), the thing Inky stands beside
// (a `data-tour` attribute on that page), what Inky says and what it does with its hands. Pure data: the layer
// (TourLayer.svelte) does the walking, and the store (tour.svelte.ts) keeps the place.

export type TourGesture = 'wave' | 'point' | 'talk' | 'cheer';

export interface TourStep {
  /** Hash route without the '#', e.g. '/track?track={track}'. */
  route: string;
  /**
   * The `data-tour` value to stand beside (or `testid:<id>` for a thing that only has a test id); without one, or if
   * it never shows up, Inky speaks centre-stage.
   */
  anchor?: string;
  /** This stop happens inside the Settings dialog: the tour opens it on the way in and closes it on the way out. */
  settings?: boolean;
  say: string;
  gesture: TourGesture;
}

export interface TourChapter {
  id: string;
  title: string;
  /** One line for the chapter list. */
  blurb: string;
  /** An extra: the tour proper ends before it and offers it; still replayable on its own. */
  optional?: boolean;
  steps: TourStep[];
}

/** What the routes are filled in with: the learner's track, a lesson and a boss from it (null when it has none). */
export interface TourContext {
  track: string;
  lesson: string | null;
  boss: string | null;
}

export const CHAPTERS: readonly TourChapter[] = [
  {
    id: 'map',
    title: 'The map',
    blurb: 'Islands, plates and what to do next',
    steps: [
      { route: '/', anchor: 'map', gesture: 'wave', say: "Hello. I'm Inky. This is the map: one island per language, and every one of them is open." },
      { route: '/', anchor: 'plate-{track}', gesture: 'point', say: 'Each island wears a plate. It shows how far you have got, and the flag beside it keeps score of the stages.' },
      { route: '/', anchor: 'strip', gesture: 'point', say: 'Up here is what to do next: carry on where you stopped, the reviews that are due, and the daily challenge.' },
      { route: '/', anchor: 'drops', gesture: 'point', say: 'Ink Drops. You earn one for every ten XP, and they buy hats. More on hats later.' },
      { route: '/', anchor: 'settings', gesture: 'point', say: 'The cog has the colour themes and dark mode. Eight themes, since you ask.' },
    ],
  },
  {
    id: 'island',
    title: 'An island',
    blurb: "A language's home page, top to bottom",
    steps: [
      { route: '/track?track={track}', anchor: 'track-head', gesture: 'wave', say: "This is an island's home page. Everything for one language lives here." },
      { route: '/track?track={track}', anchor: 'track-continue', gesture: 'point', say: 'Continue always knows your next lesson. When in doubt, press the big button.' },
      { route: '/track?track={track}', anchor: 'track-path', gesture: 'point', say: 'Stage 1: the concepts. Lessons come in chapters, and a chapter ends in a checkpoint. New to code? Chapter 0 starts with a primer.' },
      { route: '/track?track={track}', anchor: 'track-today', gesture: 'point', say: 'Today: a lesson, the daily challenge, and whatever reviews are due. Tick all three and feel smug.' },
      { route: '/track?track={track}', anchor: 'track-bosses', gesture: 'point', say: 'The bosses wait at the end, in Stage 4, under Coming up. They open once the stages before them are cleared.' },
      { route: '/track?track={track}', anchor: 'track-coming', gesture: 'talk', say: 'After the concepts, Stages 2 and 3 move into The Study: whole files, then small codebases, with the questions answered right in the code.' },
    ],
  },
  {
    id: 'lesson',
    title: 'A lesson',
    blurb: 'Guess, explain, watch, gotcha, recap',
    steps: [
      { route: '/lesson?id={lesson}', anchor: 'lesson-head', gesture: 'wave', say: 'A lesson teaches one idea, in five moves.' },
      { route: '/lesson?id={lesson}', anchor: 'lesson-guess', gesture: 'point', say: 'First you guess. It is not scored, and you will probably be wrong. That is the point.' },
      { route: '/lesson?id={lesson}', anchor: 'lesson-steps', gesture: 'talk', say: 'Then: how it works, watching it run line by line, the gotcha, and a recap. Read at your own pace; it remembers where you were.' },
      { route: '/lesson?id={lesson}', anchor: 'lesson-checks', gesture: 'point', say: 'The checks are the part that counts: predict the output, spot the error, fill the blank, put the steps in order.' },
      { route: '/lesson?id={lesson}', anchor: 'lesson-progress', gesture: 'point', say: 'Solve them and the lesson is done. Stuck? There are hints, and nobody is counting how long you stare.' },
    ],
  },
  {
    id: 'back',
    title: 'Coming back',
    blurb: 'Reviews, the daily, streaks and XP',
    steps: [
      { route: '/review?track={track}', anchor: 'review-head', gesture: 'wave', say: 'Reviews bring old questions back just before you would forget them. Nothing due means nothing to do.' },
      { route: '/track?track={track}', anchor: 'track-today', gesture: 'point', say: 'The daily challenge lives in Today: one question a day, with bonus XP. It opens once you have started a lesson.' },
      { route: '/track?track={track}', anchor: 'stats', gesture: 'point', say: 'XP, your level and your streak ride along up here. Any answer keeps the streak alive, and one freeze a week covers a day off.' },
      { route: '/skills?track={track}', anchor: 'skills-concepts', gesture: 'talk', say: 'The skill map: every concept on the island and how well it has stuck. Achievements are underneath.' },
    ],
  },
  {
    id: 'bosses',
    title: 'Bosses',
    blurb: 'HP, lives, objectives and ranks',
    steps: [
      { route: '/track?track={track}', anchor: 'track-bosses', gesture: 'wave', say: 'Stage 4 is the boss floor, at the far end of an island. A boss is a bug report about a codebase you have never seen.' },
      { route: '/boss?id={boss}', anchor: 'boss-hero', gesture: 'point', say: 'Meet one. It has 100 HP, and you take it down by investigating, not by typing fast.' },
      { route: '/boss?id={boss}', anchor: 'boss-intro', gesture: 'talk', say: 'Find where it goes wrong, trace how the bad value travels, then explain the cause, plan the fix and describe a test. Each objective takes a bite out of it.' },
      { route: '/boss?id={boss}', anchor: 'boss-intro', gesture: 'talk', say: 'You get three lives. A pin in the wrong place costs one. Hints are free to read, but they cost you rank.' },
      { route: '/boss?id={boss}', anchor: 'boss-hero', gesture: 'cheer', say: 'Ranks run S, A, B, C. S means you barely needed help. C means you won, and nobody needs to know how.' },
    ],
  },
  {
    id: 'wardrobe',
    title: 'Wardrobe and Market',
    blurb: 'Ink Drops, outfits and the other one',
    optional: true,
    steps: [
      { route: '/wardrobe', anchor: 'wardrobe-preview', gesture: 'wave', say: 'The Wardrobe. That is me in there. Try anything on before you buy it: looking is free.' },
      { route: '/wardrobe', anchor: 'wardrobe-characters', gesture: 'point', say: 'There are two of us. Shadow is the moody one, with the armour sets and the mounts.' },
      { route: '/wardrobe', anchor: 'market', gesture: 'point', say: 'The Market. Everything is priced in Ink Drops, and a few things can only be earned.' },
      { route: '/wardrobe', anchor: 'market-balance', gesture: 'cheer', say: 'Your balance. One Drop for every ten XP, so the quickest way to a hat is a lesson.' },
    ],
  },
  {
    id: 'housekeeping',
    title: 'Housekeeping',
    blurb: 'What gets downloaded, and how to clear it',
    optional: true,
    steps: [
      { route: '/', anchor: 'settings', gesture: 'point', say: 'One last thing, and it is housekeeping. It lives behind the cog. Allow me.' },
      {
        route: '/',
        anchor: 'clear-cache',
        settings: true,
        gesture: 'talk',
        say: 'The first time you run Python, the app downloads Python itself: about 12 MB. The first C or C++ run fetches a whole compiler, about 100 MB, once for both. They are kept in this browser, so the next run starts at once.',
      },
      {
        route: '/',
        anchor: 'testid:clear-cache',
        settings: true,
        gesture: 'cheer',
        say: 'Clear cache frees that space any time you like. It costs one download the next time you run code, and nothing else: your progress, wardrobe and settings stay put. That is the tour.',
      },
    ],
  },
];

/** The tour proper (what "Start the tour" runs), and what Inky says when it ends and the extras are on offer. */
export const CORE: readonly TourChapter[] = CHAPTERS.filter((c) => !c.optional);
export const EXTRAS_OFFER = 'That is everything you need. Two extras if you fancy them: the Wardrobe, and a bit of housekeeping. Or we can stop here.';

/** A route or anchor with its {track}, {lesson} and {boss} filled in; null when it needs one the context lacks. */
export function fill(text: string, ctx: TourContext): string | null {
  let missing = false;
  const out = text.replace(/\{(track|lesson|boss)\}/g, (_, k: keyof TourContext) => {
    const v = ctx[k];
    if (!v) missing = true;
    return v ?? '';
  });
  return missing ? null : out;
}

/** A chapter's stops for this learner: routes and anchors filled in, stops whose page they do not have left out. */
export function stepsFor(chapter: TourChapter, ctx: TourContext): TourStep[] {
  return chapter.steps.flatMap((s) => {
    const route = fill(s.route, ctx);
    if (!route) return [];
    return [{ ...s, route, anchor: s.anchor ? (fill(s.anchor, ctx) ?? undefined) : undefined }];
  });
}

/** The chapter a page's Tutorial button opens, by route path (and the stage number, for stage pages). */
export function chapterForPath(path: string, query: Record<string, string> = {}): string | null {
  if (path === '/track') return 'island';
  if (path === '/stage') return query.n === '4' ? 'bosses' : 'island';
  if (path === '/lesson' || path === '/primer') return 'lesson';
  if (path === '/review' || path === '/daily' || path === '/skills') return 'back';
  if (path === '/boss') return 'bosses';
  if (path === '/wardrobe' || path === '/market') return 'wardrobe';
  return null;
}
