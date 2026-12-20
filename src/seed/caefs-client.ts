/**
 * Applies the 20261220 CAEFS migrations (client logo, then case study) to the laptop database.
 * Dev uses schema push, so migrations don't run there on their own. Idempotent.
 *   npx payload run src/seed/caefs-client.ts
 */
import { getPayload } from 'payload'

import config from '../payload.config'
import { up as client } from '../migrations/20261220_203000_caefs_client'
import { up as caseStudy } from '../migrations/20261220_210000_caefs_case_study'
import { up as caseStudyAr } from '../migrations/20261220_214500_caefs_case_study_ar'

const payload = await getPayload({ config })
await client({ payload } as never)
await caseStudy({ payload } as never)
await caseStudyAr({ payload } as never)
const cs = (await payload.find({ collection: 'case-studies', where: { slug: { equals: 'caefs' } }, depth: 0 })).docs[0]
console.log(cs ? `ok: case study ${cs.id} "${cs.title}"` : 'missing')
process.exit(0)
