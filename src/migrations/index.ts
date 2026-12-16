import * as migration_20261214_224851_initial from './20261214_224851_initial';
import * as migration_20261215_183154_case_study_drafts from './20261215_183154_case_study_drafts';

export const migrations = [
  {
    up: migration_20261214_224851_initial.up,
    down: migration_20261214_224851_initial.down,
    name: '20261214_224851_initial',
  },
  {
    up: migration_20261215_183154_case_study_drafts.up,
    down: migration_20261215_183154_case_study_drafts.down,
    name: '20261215_183154_case_study_drafts',
  },
];
