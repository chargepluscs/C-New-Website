import * as migration_20261214_224851_initial from './20261214_224851_initial';

export const migrations = [
  {
    up: migration_20261214_224851_initial.up,
    down: migration_20261214_224851_initial.down,
    name: '20261214_224851_initial'
  },
];
