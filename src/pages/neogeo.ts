import { NEOGEO_GAMES } from '../emulators/neogeo';
import { startLibrary } from '../library';

startLibrary({
  id: 'neogeo',
  libraryTitle: 'NEO GEO Games Library',
  ejsCoreName: 'fbneo',
  games: NEOGEO_GAMES,
});
