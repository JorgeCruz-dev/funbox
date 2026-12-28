import { SNES_GAMES } from '../emulators/snes';
import { startLibrary } from '../library';

startLibrary({
  id: 'snes',
  libraryTitle: 'SNES Games Library',
  ejsCoreName: 'snes9x',
  games: SNES_GAMES,
});
