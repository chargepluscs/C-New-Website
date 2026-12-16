import * as migration_20261214_224851_initial from './20261214_224851_initial';
import * as migration_20261215_183154_case_study_drafts from './20261215_183154_case_study_drafts';
import * as migration_20261216_132106_assistant from './20261216_132106_assistant';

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
  {
    up: migration_20261216_132106_assistant.up,
    down: migration_20261216_132106_assistant.down,
    name: '20261216_132106_assistant'
  },
];
