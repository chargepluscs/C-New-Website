import type { QuizCopy } from './quiz'

/** IT health check wording, English. DRAFT: to be reviewed by Charge+. */
export const en: QuizCopy = {
  areas: {
    backup: {
      title: 'Backup and recovery',
      priority: 'Set up automatic backups with a copy kept offsite or in the cloud, and test a restore every few months.',
      service: 'Backup & recovery',
    },
    security: {
      title: 'Security',
      priority: 'Put managed endpoint protection on every computer and turn on two-step login for email and key systems.',
      service: 'Cybersecurity & data protection',
    },
    devices: {
      title: 'Devices and updates',
      priority: 'Manage Windows and software updates centrally, and plan which computers to replace and when.',
      service: 'Managed IT',
    },
    network: {
      title: 'Network and Wi-Fi',
      priority: 'Stabilise your internet and Wi-Fi, add a backup line, and keep guests off the company network.',
      service: 'Network services',
    },
    support: {
      title: 'Support and documentation',
      priority: 'Get a support plan with response times, and write down passwords, licences and the network in one safe place.',
      service: 'Managed support plan',
    },
    continuity: {
      title: 'Email, cloud and continuity',
      priority: 'Move to business email with security and backup, and agree a plan for working through a power or internet cut.',
      service: 'Managed IT',
    },
  },
  questions: {
    q1: {
      text: 'How are your important files backed up?',
      why: 'A broken disk or ransomware can wipe out years of work in minutes.',
      options: [
        "Not really",
        'Someone copies them by hand',
        'Automatic backup in one place',
        'Automatic, with a copy offsite or in the cloud',
      ],
    },
    q2: {
      text: 'When did you last test restoring a file from backup?',
      why: "A backup you've never restored from is a hope, not a plan.",
      options: ['Never', 'Over a year ago', 'Within the last year', 'In the last 3 months'],
    },
    q3: {
      text: 'Do all computers have managed antivirus or endpoint protection?',
      why: 'One unprotected laptop is often all an attacker needs.',
      options: ['No', 'Some do, with free versions', "Yes, but no one watches it", 'Yes, centrally managed'],
    },
    q4: {
      text: 'Do staff use two-step login (MFA) for email and key systems?',
      why: 'Two-step login stops most stolen-password break-ins.',
      options: ['No', 'A few people', 'Most people', 'Everyone, and it is enforced'],
    },
    q5: {
      text: 'How are Windows and software updates handled?',
      why: 'Most attacks use holes that already have a fix waiting.',
      options: [
        'When someone remembers',
        'Users do it themselves',
        'Set to automatic',
        'Managed and reported centrally',
      ],
    },
    q6: {
      text: 'How old are most of your computers?',
      why: 'Old machines slow people down and break more often.',
      options: ['5 years or more', '3 to 5 years', 'Under 3 years', 'We replace them on a plan'],
    },
    q7: {
      text: 'How reliable is your internet and Wi-Fi during the work day?',
      why: 'Every drop stops calls, sales and shared files.',
      options: ['It drops often', 'Problems every week', 'Rare problems', 'Solid, with a backup line'],
    },
    q8: {
      text: 'Is guest Wi-Fi separate from the company network?',
      why: "Visitors' phones shouldn't sit next to your files and servers.",
      options: ['No', 'Not sure', 'Yes', "Yes, plus a firewall that's managed"],
    },
    q9: {
      text: 'When something breaks, how fast is it fixed?',
      why: 'Slow fixes add up to days of lost work each year.',
      options: ['Days', 'About a day', 'The same day', 'Within hours, with a ticket'],
    },
    q10: {
      text: 'Is your IT documented (password vault, network map, licences, devices)?',
      why: "If it's only in one person's head, you're one resignation away from trouble.",
      options: ['No', "It's in someone's head", 'Partly', 'Fully, and kept up to date'],
    },
    q11: {
      text: 'What email do you use?',
      why: 'Business email with security keeps out spoofing and keeps your history safe.',
      options: [
        'Free Gmail or Hotmail',
        "Our hosting company's email",
        'Microsoft 365 or Google Workspace',
        'The same, plus security and backup',
      ],
    },
    q12: {
      text: 'If your main office lost power or internet for a day, could people keep working?',
      why: 'A simple plan turns a lost day into a short pause.',
      options: ['No', 'Barely', 'Mostly', 'Yes, we have a plan'],
    },
  },
  bands: {
    strong: { name: 'Strong', summary: "Your IT is in good shape. Let's keep it that way." },
    steady: { name: 'Steady, with gaps', summary: 'Solid basics, with a few gaps worth closing.' },
    'at-risk': { name: 'At risk', summary: 'Some areas could cause real downtime or data loss.' },
    attention: { name: 'Needs attention now', summary: 'The good news: these are fixable, and quickly.' },
  },
}
