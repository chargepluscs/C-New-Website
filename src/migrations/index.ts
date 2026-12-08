import * as migration_20261207_230637_initial from './20261207_230637_initial';
import * as migration_20261208_185742_phase2_cms from './20261208_185742_phase2_cms';

export const migrations = [
  {
    up: migration_20261207_230637_initial.up,
    down: migration_20261207_230637_initial.down,
    name: '20261207_230637_initial',
  },
  {
    up: migration_20261208_185742_phase2_cms.up,
    down: migration_20261208_185742_phase2_cms.down,
    name: '20261208_185742_phase2_cms'
  },
];
