import { GBA_GAMES } from '../emulators/gba';
import { startLibrary } from '../library';

startLibrary({
  id: 'gba',
  libraryTitle: 'GBA Games Library',
  ejsCoreName: 'mgba',
  games: GBA_GAMES,
});
