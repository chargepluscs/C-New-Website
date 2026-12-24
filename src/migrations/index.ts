import * as migration_20261214_224851_initial from './20261214_224851_initial';
import * as migration_20261215_183154_case_study_drafts from './20261215_183154_case_study_drafts';
import * as migration_20261216_132106_assistant from './20261216_132106_assistant';
import * as migration_20261217_195043_case_study_presentation from './20261217_195043_case_study_presentation';
import * as migration_20261217_214453_dprs from './20261217_214453_dprs';
import * as migration_20261217_222846_remove_case_study_presentation from './20261217_222846_remove_case_study_presentation';
import * as migration_20261218_120000_client_logos from './20261218_120000_client_logos';
import * as migration_20261219_214603_software_catalogue from './20261219_214603_software_catalogue';
import * as migration_20261219_223341_plans_visits from './20261219_223341_plans_visits';
import * as migration_20261219_225511_post_video from './20261219_225511_post_video';
import * as migration_20261220_203000_caefs_client from './20261220_203000_caefs_client';
import * as migration_20261220_210000_caefs_case_study from './20261220_210000_caefs_case_study';
import * as migration_20261220_214500_caefs_case_study_ar from './20261220_214500_caefs_case_study_ar';
import * as migration_20261221_161047_mcp_api_keys from './20261221_161047_mcp_api_keys';
import * as migration_20261221_190000_fra_fintech_insight from './20261221_190000_fra_fintech_insight';
import * as migration_20261223_163029_mcp_oauth from './20261223_163029_mcp_oauth';
import * as migration_20261223_170606_mcp_leads from './20261223_170606_mcp_leads';
import * as migration_20261223_230502_promo_popup from './20261223_230502_promo_popup';
import * as migration_20261224_124532_mcp_promo_popup from './20261224_124532_mcp_promo_popup';
import * as migration_20261224_135031_promo_popup_design from './20261224_135031_promo_popup_design';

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
    name: '20261216_132106_assistant',
  },
  {
    up: migration_20261217_195043_case_study_presentation.up,
    down: migration_20261217_195043_case_study_presentation.down,
    name: '20261217_195043_case_study_presentation',
  },
  {
    up: migration_20261217_214453_dprs.up,
    down: migration_20261217_214453_dprs.down,
    name: '20261217_214453_dprs',
  },
  {
    up: migration_20261217_222846_remove_case_study_presentation.up,
    down: migration_20261217_222846_remove_case_study_presentation.down,
    name: '20261217_222846_remove_case_study_presentation',
  },
  {
    up: migration_20261218_120000_client_logos.up,
    down: migration_20261218_120000_client_logos.down,
    name: '20261218_120000_client_logos',
  },
  {
    up: migration_20261219_214603_software_catalogue.up,
    down: migration_20261219_214603_software_catalogue.down,
    name: '20261219_214603_software_catalogue',
  },
  {
    up: migration_20261219_223341_plans_visits.up,
    down: migration_20261219_223341_plans_visits.down,
    name: '20261219_223341_plans_visits',
  },
  {
    up: migration_20261219_225511_post_video.up,
    down: migration_20261219_225511_post_video.down,
    name: '20261219_225511_post_video',
  },
  {
    up: migration_20261220_203000_caefs_client.up,
    down: migration_20261220_203000_caefs_client.down,
    name: '20261220_203000_caefs_client',
  },
  {
    up: migration_20261220_210000_caefs_case_study.up,
    down: migration_20261220_210000_caefs_case_study.down,
    name: '20261220_210000_caefs_case_study',
  },
  {
    up: migration_20261220_214500_caefs_case_study_ar.up,
    down: migration_20261220_214500_caefs_case_study_ar.down,
    name: '20261220_214500_caefs_case_study_ar',
  },
  {
    up: migration_20261221_161047_mcp_api_keys.up,
    down: migration_20261221_161047_mcp_api_keys.down,
    name: '20261221_161047_mcp_api_keys',
  },
  {
    up: migration_20261221_190000_fra_fintech_insight.up,
    down: migration_20261221_190000_fra_fintech_insight.down,
    name: '20261221_190000_fra_fintech_insight',
  },
  {
    up: migration_20261223_163029_mcp_oauth.up,
    down: migration_20261223_163029_mcp_oauth.down,
    name: '20261223_163029_mcp_oauth',
  },
  {
    up: migration_20261223_170606_mcp_leads.up,
    down: migration_20261223_170606_mcp_leads.down,
    name: '20261223_170606_mcp_leads',
  },
  {
    up: migration_20261223_230502_promo_popup.up,
    down: migration_20261223_230502_promo_popup.down,
    name: '20261223_230502_promo_popup',
  },
  {
    up: migration_20261224_124532_mcp_promo_popup.up,
    down: migration_20261224_124532_mcp_promo_popup.down,
    name: '20261224_124532_mcp_promo_popup',
  },
  {
    up: migration_20261224_135031_promo_popup_design.up,
    down: migration_20261224_135031_promo_popup_design.down,
    name: '20261224_135031_promo_popup_design'
  },
];
