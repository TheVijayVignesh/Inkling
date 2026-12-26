// Starting the tour from a page: works out which track, lesson and boss the stops will use (the page's own where it
// has them, else the learner's track and its first stepped lesson and first boss), then hands over to the store.
import { FIRST_ISLANDS } from '../home/world/model';
import { progress } from '../progress/progress.svelte';
import { router } from '../router.svelte';
import { track } from '../track.svelte';
import type { Language } from '../types';
import { tour, type TourIntro } from './tour.svelte';

/**
 * Start the tour at chapter `chapterId` (the first by default); `preferTrack` is the island to show, if it is in this
 * build, and `intro` is the home card's hand-over (Inky steps out of the card first). Does nothing while one runs.
 */
export async function launchTour(chapterId?: string, preferTrack?: string | null, intro: TourIntro | null = null): Promise<void> {
  if (tour.active) return;
  await progress.ensure();
  const live = progress.tracks as string[];
  const want = preferTrack ?? track.current;
  const t = live.includes(want) ? want : (FIRST_ISLANDS.find((id) => live.includes(id)) ?? live[0] ?? 'js');
  const pack = progress.packs[t as Language];
  const lesson = router.path === '/lesson' && router.query.id ? router.query.id : ((pack?.lessons.find((l) => l.steps?.length) ?? pack?.lessons[0])?.id ?? null);
  const boss = router.path === '/boss' && router.query.id ? router.query.id : (pack?.issues[0]?.id ?? null);
  tour.intro = intro;
  tour.start(chapterId, { track: t, lesson, boss }, location.hash || '#/');
}
