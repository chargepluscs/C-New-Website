import * as migration_20261207_230637_initial from './20261207_230637_initial';
import * as migration_20261208_185742_phase2_cms from './20261208_185742_phase2_cms';
import * as migration_20261209_205406_careers_switch from './20261209_205406_careers_switch';
import * as migration_20261209_210637_form_foundation from './20261209_210637_form_foundation';

export const migrations = [
  {
    up: migration_20261207_230637_initial.up,
    down: migration_20261207_230637_initial.down,
    name: '20261207_230637_initial',
  },
  {
    up: migration_20261208_185742_phase2_cms.up,
    down: migration_20261208_185742_phase2_cms.down,
    name: '20261208_185742_phase2_cms',
  },
  {
    up: migration_20261209_205406_careers_switch.up,
    down: migration_20261209_205406_careers_switch.down,
    name: '20261209_205406_careers_switch',
  },
  {
    up: migration_20261209_210637_form_foundation.up,
    down: migration_20261209_210637_form_foundation.down,
    name: '20261209_210637_form_foundation'
  },
];
