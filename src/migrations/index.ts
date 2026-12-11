import * as migration_20261207_230637_initial from './20261207_230637_initial';
import * as migration_20261208_185742_phase2_cms from './20261208_185742_phase2_cms';
import * as migration_20261209_205406_careers_switch from './20261209_205406_careers_switch';
import * as migration_20261209_210637_form_foundation from './20261209_210637_form_foundation';
import * as migration_20261209_211807_email_verification from './20261209_211807_email_verification';
import * as migration_20261209_212859_contact_form from './20261209_212859_contact_form';
import * as migration_20261209_214240_service_requests from './20261209_214240_service_requests';
import * as migration_20261209_221724_product_categories from './20261209_221724_product_categories';
import * as migration_20261209_230500_youtube_videos from './20261209_230500_youtube_videos';
import * as migration_20261209_233252_video_links from './20261209_233252_video_links';
import * as migration_20261210_153021_product_condition from './20261210_153021_product_condition';
import * as migration_20261210_154546_nav_product_categories from './20261210_154546_nav_product_categories';
import * as migration_20261211_161637_spec_option_groups from './20261211_161637_spec_option_groups';
import * as migration_20261211_164520_egypt_only from './20261211_164520_egypt_only';
import * as migration_20261211_171854_free_it_assessment from './20261211_171854_free_it_assessment';
import * as migration_20261211_172756_health_check_quiz from './20261211_172756_health_check_quiz';
import * as migration_20261211_173411_crm_sync from './20261211_173411_crm_sync';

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
    name: '20261209_210637_form_foundation',
  },
  {
    up: migration_20261209_211807_email_verification.up,
    down: migration_20261209_211807_email_verification.down,
    name: '20261209_211807_email_verification',
  },
  {
    up: migration_20261209_212859_contact_form.up,
    down: migration_20261209_212859_contact_form.down,
    name: '20261209_212859_contact_form',
  },
  {
    up: migration_20261209_214240_service_requests.up,
    down: migration_20261209_214240_service_requests.down,
    name: '20261209_214240_service_requests',
  },
  {
    up: migration_20261209_221724_product_categories.up,
    down: migration_20261209_221724_product_categories.down,
    name: '20261209_221724_product_categories',
  },
  {
    up: migration_20261209_230500_youtube_videos.up,
    down: migration_20261209_230500_youtube_videos.down,
    name: '20261209_230500_youtube_videos',
  },
  {
    up: migration_20261209_233252_video_links.up,
    down: migration_20261209_233252_video_links.down,
    name: '20261209_233252_video_links',
  },
  {
    up: migration_20261210_153021_product_condition.up,
    down: migration_20261210_153021_product_condition.down,
    name: '20261210_153021_product_condition',
  },
  {
    up: migration_20261210_154546_nav_product_categories.up,
    down: migration_20261210_154546_nav_product_categories.down,
    name: '20261210_154546_nav_product_categories',
  },
  {
    up: migration_20261211_161637_spec_option_groups.up,
    down: migration_20261211_161637_spec_option_groups.down,
    name: '20261211_161637_spec_option_groups',
  },
  {
    up: migration_20261211_164520_egypt_only.up,
    down: migration_20261211_164520_egypt_only.down,
    name: '20261211_164520_egypt_only',
  },
  {
    up: migration_20261211_171854_free_it_assessment.up,
    down: migration_20261211_171854_free_it_assessment.down,
    name: '20261211_171854_free_it_assessment',
  },
  {
    up: migration_20261211_172756_health_check_quiz.up,
    down: migration_20261211_172756_health_check_quiz.down,
    name: '20261211_172756_health_check_quiz',
  },
  {
    up: migration_20261211_173411_crm_sync.up,
    down: migration_20261211_173411_crm_sync.down,
    name: '20261211_173411_crm_sync'
  },
];
