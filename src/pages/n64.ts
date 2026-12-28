import { N64_GAMES } from '../emulators/n64';
import { startLibrary } from '../library';

startLibrary({
  id: 'n64',
  libraryTitle: 'N64 Games Library',
  ejsCoreName: 'mupen64plus_next',
  games: N64_GAMES,
});
