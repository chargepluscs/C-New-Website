/**
 * Case studies from the Drive client folders (CHARGE+/SFA and CHARGE+/MALAZ), 19 Dec 2026:
 * - SFA: rewritten from the Core+ service proposal (May 2026), the support contract (from 1 Jul 2026)
 *   and its appendix. Keeps the website, hosting and mail work; corrects the cameras (8 existing IP
 *   cameras + NVR brought under monitoring, not newly installed) and adds the VPN, dual-ISP failover,
 *   QNAP, printers and the Core+ SLA.
 * - Malaz Consumer Finance (new): from the IT Department delivery report, the meeting conclusion
 *   report and the FRA compliance trackers; it links to the CPFM announcement for attendance.
 * - CPFM (new, a solution announcement listed with the case studies): C+ Finger Manager, the Charge+
 *   ADMS server that manages ZKTeco fingerprint terminals at every site from head office over 5G
 *   routers, with no landlines and no VPN. Live at Euronox and Malaz.
 * - Euronox: its solution gets a short CPFM paragraph (from data/old-site/stories/euronox.*.html).
 *
 * No prices, IP addresses, credentials or vendor names of Malaz's core system are published.
 *
 *   npm run seed:case-studies
 *
 * Safe to re-run: it writes the same content each time (overwriting admin edits to these fields).
 * Back up first: node scripts/backup-db.mjs <db file> <folder>
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

import { JSDOM } from 'jsdom'
import { getPayload } from 'payload'
import { convertHTMLToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'

import config from '../payload.config'
import { splitStory } from '../old-site/stories'

const ctx = { disableRevalidate: true }
type L = 'en' | 'ar'
type Bi = Record<L, string>
type Study = {
  slug: string
  title: Bi
  client: Bi
  metric: Bi
  metricLabel: Bi
  detail: Bi
  summary: Bi
  challenge: Bi
  solution: Bi
  results: Bi
  metrics: { value: Bi; label: Bi }[]
  metaTitle: Bi
  services: string[]
  industry?: string
  clientSlug?: string
  order?: number
}

/* ------------------------------------------------------------------ SFA */

const sfa: Study = {
  slug: 'sfa',
  industry: 'financial-services',
  clientSlug: 'sfa--strategy-financial-advisors',
  services: ['managed-it', 'help-desk', 'network', 'cybersecurity', 'surveillance'],
  title: {
    en: 'One partner for the website, hosting, network and security',
    ar: 'شريك واحد للموقع والاستضافة والشبكة والأمان',
  },
  client: { en: 'SFA', ar: 'SFA' },
  metric: { en: '1', ar: '1' },
  metricLabel: {
    en: 'partner for the website, hosting, mail, network and security',
    ar: 'شريك للموقع والاستضافة والبريد والشبكة والأمان',
  },
  detail: {
    en: 'Website · hosting · mail · network · VPN · cameras · Core+ support',
    ar: 'موقع · استضافة · بريد · شبكة · VPN · كاميرات · دعم Core+',
  },
  summary: {
    en: 'SFA moved from shared hosting and unmanaged office IT to one managed setup: a new website on a dedicated server, migrated mail, two internet lines with automatic failover, secure VPN access, managed file storage and monitored cameras, all under a Core+ support plan.',
    ar: 'انتقلت SFA من استضافة مشتركة وتقنية مكتبية غير مُدارة إلى منظومة واحدة مُدارة: موقع جديد على خادم مخصص، ونقل البريد، وخطا إنترنت مع تحويل تلقائي عند الأعطال، ووصول آمن عبر VPN، وتخزين ملفات مُدار، وكاميرات تحت المتابعة، وكلها ضمن خطة دعم Core+.',
  },
  metaTitle: { en: 'SFA case study: website, hosting and office IT | Charge+', ar: 'دراسة حالة SFA: الموقع والاستضافة وتقنية المكتب | Charge+' },
  challenge: {
    en: `<p>SFA (Strategy Financial Advisors) is a financial advisory firm whose work depends on a reliable office, secure access to government portals and a professional web presence. Before Charge+, no one owned the whole picture.</p>
<p>The website and corporate mail ran on a shared hosting plan with a local provider. Shared resources limited page speed, there was no dedicated IP address and little isolation from other tenants, and nobody watched the reputation of the IP address their email was sent from. The website, the server and the mailboxes were handled by different parties, so when something broke nobody owned the problem.</p>
<p>Our free IT assessment of the office found the same pattern:</p>
<ul>
<li>Two internet lines on a MikroTik router, but no load balancing or failover: when one line dropped, the users on it were cut off.</li>
<li>No central VPN for secure remote access to UAE government portals.</li>
<li>A QNAP NAS in place, but without managed access, a backup policy or cloud sync.</li>
<li>8 IP cameras and an NVR installed, with no monitoring or maintenance programme.</li>
<li>Two network printers needing driver and connectivity management.</li>
<li>No managed IT support plan and no ticketing system.</li>
</ul>`,
    ar: `<p>SFA (Strategy Financial Advisors) شركة استشارات مالية يعتمد عملها على مكتب مستقر، ووصول آمن إلى البوابات الحكومية، وحضور رقمي احترافي. وقبل Charge+ لم تكن هناك جهة مسؤولة عن الصورة كاملة.</p>
<p>كان الموقع والبريد المؤسسي يعملان على استضافة مشتركة لدى مزوّد محلي. الموارد المشتركة كانت تحدّ من سرعة الصفحات، ولم يكن هناك عنوان IP مخصص ولا عزل كافٍ عن المستخدمين الآخرين على الخادم نفسه، ولم يكن أحد يتابع سمعة عنوان IP الذي يُرسل منه البريد. وكان الموقع والخادم وصناديق البريد بيد جهات مختلفة، فإذا تعطل شيء لم يتحمل أحد المسؤولية.</p>
<p>وكشف تقييمنا المجاني لتقنية المكتب النمط نفسه:</p>
<ul>
<li>خطا إنترنت على راوتر MikroTik، دون موازنة أحمال أو تحويل تلقائي: إذا انقطع خط انقطع المستخدمون عليه.</li>
<li>لا يوجد VPN مركزي للوصول الآمن إلى البوابات الحكومية الإماراتية.</li>
<li>جهاز QNAP NAS موجود، لكن دون إدارة للصلاحيات أو سياسة نسخ احتياطي أو مزامنة سحابية.</li>
<li>8 كاميرات IP وجهاز تسجيل NVR مركّبة، دون برنامج متابعة أو صيانة.</li>
<li>طابعتا شبكة تحتاجان إلى إدارة التعريفات والاتصال.</li>
<li>لا توجد خطة دعم فني مُدارة ولا نظام تذاكر.</li>
</ul>`,
  },
  solution: {
    en: `<p>Charge+ took ownership of the whole picture, from the website and the server to the office network, storage, cameras and day-to-day support.</p>
<p><strong>Modern corporate website.</strong> A new fully responsive website built on Next.js and React and delivered as pre-rendered pages, so every page loads almost instantly and stays fast during traffic spikes. Semantic markup, metadata, an XML sitemap and structured data are built in, and SFA's team publishes news and insights themselves with a draft-to-publish workflow. Source code and full ownership were handed to SFA, with no vendor lock-in.</p>
<p><strong>Hosting and mail migration.</strong> SFA moved from shared hosting to a dedicated VPS with its own IP address at a Tier-rated Egyptian data center, hardened before go-live with firewall rules, an enforced SSL certificate and automated backups. Every mailbox moved with its address and history intact, with SPF, DKIM and DMARC configured for the new IP. The cut-over ran outside business hours, after a full inventory and backup, with a rollback plan ready.</p>
<p><strong>Two lines, one resilient connection.</strong> Dual-WAN load balancing and failover on the existing MikroTik router, with policy-based routing, bandwidth monitoring and full documentation. If one line fails, traffic moves to the other and the office stays online.</p>
<p><strong>Secure VPN access.</strong> A VPN deployed and configured on every user device, set up for reliable access to UAE government portals.</p>
<p><strong>Managed file storage.</strong> The QNAP NAS was audited and configured with user access control, a backup policy, cloud sync and remote access over VPN, so company files live in one managed place.</p>
<p><strong>Cameras under watch.</strong> The 8 IP cameras and the NVR are now monitored: recording configuration, firmware updates, health checks and incident review.</p>
<p><strong>Printing.</strong> Both network printers set up for shared printing, with drivers and connectivity managed.</p>
<p><strong>Core+ managed support.</strong> Since July 2026 SFA runs on our Core+ plan: 2 scheduled and 2 on-call visits a month, remote support Sunday to Thursday, tickets through our help desk, and a monthly IT health report. Response times are written into the contract: 20 minutes for emergencies, 60 minutes for normal requests, and an engineer on site within 24 hours.</p>`,
    ar: `<p>تولّت Charge+ مسؤولية الصورة كاملة، من الموقع والخادم إلى شبكة المكتب والتخزين والكاميرات والدعم اليومي.</p>
<p><strong>موقع مؤسسي حديث.</strong> موقع جديد متجاوب بالكامل مبني على Next.js وReact ويُقدَّم كصفحات مُجهّزة مسبقًا، فتُحمَّل كل صفحة فورًا تقريبًا وتبقى سريعة وقت الذروة. يتضمن ترميزًا دلاليًا وبيانات وصفية وخريطة موقع XML وبيانات منظّمة، ويستطيع فريق SFA نشر الأخبار والمقالات بنفسه عبر مسار مسودة ثم نشر. وسُلّم الكود المصدري والملكية الكاملة إلى SFA دون أي ارتباط إلزامي بمورّد.</p>
<p><strong>نقل الاستضافة والبريد.</strong> انتقلت SFA من الاستضافة المشتركة إلى خادم VPS مخصص بعنوان IP خاص في مركز بيانات مصري مُصنّف، تم تأمينه قبل التشغيل بقواعد جدار حماية وشهادة SSL إلزامية ونسخ احتياطي تلقائي. ونُقل كل صندوق بريد بعنوانه وسجله كاملًا، مع ضبط SPF وDKIM وDMARC للعنوان الجديد. وتم التحويل خارج ساعات العمل بعد جرد ونسخ احتياطي كامل، مع خطة تراجع جاهزة.</p>
<p><strong>خطان واتصال واحد موثوق.</strong> موازنة أحمال وتحويل تلقائي بين الخطين على راوتر MikroTik الحالي، مع توجيه حسب السياسات ومراقبة لاستهلاك السعة وتوثيق كامل. إذا تعطل خط ينتقل الاتصال إلى الآخر ويبقى المكتب متصلًا.</p>
<p><strong>وصول آمن عبر VPN.</strong> تركيب وضبط VPN على جميع أجهزة المستخدمين، ومُهيّأ للوصول المستقر إلى البوابات الحكومية الإماراتية.</p>
<p><strong>تخزين ملفات مُدار.</strong> تمت مراجعة جهاز QNAP NAS وضبطه بصلاحيات للمستخدمين وسياسة نسخ احتياطي ومزامنة سحابية ووصول عن بُعد عبر VPN، فأصبحت ملفات الشركة في مكان واحد مُدار.</p>
<p><strong>كاميرات تحت المتابعة.</strong> أصبحت الكاميرات الثماني وجهاز NVR تحت المتابعة: ضبط التسجيل، وتحديث البرامج الثابتة، وفحص الحالة، ومراجعة الحوادث.</p>
<p><strong>الطباعة.</strong> تجهيز طابعتي الشبكة للطباعة المشتركة مع إدارة التعريفات والاتصال.</p>
<p><strong>دعم مُدار ضمن Core+.</strong> منذ يوليو 2026 تعمل SFA على خطة Core+: زيارتان دوريتان وزيارتان عند الطلب شهريًا، ودعم عن بُعد من الأحد إلى الخميس، وتذاكر عبر نظام الدعم الفني، وتقرير شهري عن حالة التقنية. وأزمنة الاستجابة مكتوبة في العقد: 20 دقيقة للطوارئ، و60 دقيقة للطلبات العادية، ومهندس في الموقع خلال 24 ساعة.</p>`,
  },
  results: {
    en: `<ul>
<li><strong>A faster web presence:</strong> pages that load almost instantly, a search-friendly structure and a design that works on every screen.</li>
<li><strong>Full control of the infrastructure:</strong> a dedicated server and IP address replace shared resources, with protected email reputation.</li>
<li><strong>An office that stays online:</strong> automatic failover between the two internet lines means one outage no longer stops the workday.</li>
<li><strong>Secure access where it matters:</strong> every device reaches the government portals SFA works with over a configured VPN.</li>
<li><strong>Files and cameras under management:</strong> the NAS has access rules and backups, and the cameras are monitored instead of forgotten.</li>
<li><strong>Support with a clock on it:</strong> tickets, scheduled visits and contractual response times replace ad-hoc calls.</li>
<li><strong>One accountable partner:</strong> one team and one agreement for the site, the server, the mail and the office.</li>
</ul>
<h3>What this project proves</h3>
<p>When the website, the hosting, the mail, the network and the security are handled by different parties, small problems turn into long outages and finger-pointing. SFA gave Charge+ the whole picture: build the site, move the foundation, fix the office and stay on as the one team responsible for all of it.</p>
<p>If your IT is spread across different providers and no one owns the whole picture, that's exactly what we fix.</p>`,
    ar: `<ul>
<li><strong>حضور رقمي أسرع:</strong> صفحات تُحمَّل فورًا تقريبًا، وبنية صديقة لمحركات البحث، وتصميم يعمل على كل الشاشات.</li>
<li><strong>تحكم كامل في البنية التقنية:</strong> خادم وعنوان IP مخصصان بدل الموارد المشتركة، مع حماية سمعة البريد.</li>
<li><strong>مكتب يبقى متصلًا:</strong> التحويل التلقائي بين خطي الإنترنت يعني أن انقطاع خط واحد لم يعد يوقف العمل.</li>
<li><strong>وصول آمن حيث يهم:</strong> كل جهاز يصل إلى البوابات الحكومية التي تتعامل معها SFA عبر VPN مضبوط.</li>
<li><strong>ملفات وكاميرات تحت الإدارة:</strong> جهاز التخزين له صلاحيات ونسخ احتياطي، والكاميرات تحت المتابعة بدل أن تُنسى.</li>
<li><strong>دعم بأزمنة محددة:</strong> تذاكر وزيارات مجدولة وأزمنة استجابة تعاقدية بدل الاتصالات العشوائية.</li>
<li><strong>شريك واحد مسؤول:</strong> فريق واحد واتفاق واحد للموقع والخادم والبريد والمكتب.</li>
</ul>
<h3>ما يثبته هذا المشروع</h3>
<p>عندما تتوزع مسؤولية الموقع والاستضافة والبريد والشبكة والأمان على جهات مختلفة، تتحول المشكلات الصغيرة إلى انقطاعات طويلة وتبادل للاتهامات. أعطت SFA الصورة كاملة لـ Charge+: بناء الموقع، ونقل الأساس، وإصلاح المكتب، والبقاء كفريق واحد مسؤول عن كل ذلك.</p>
<p>إذا كانت تقنيتك موزعة على مزودين مختلفين ولا أحد يملك الصورة كاملة، فهذا بالضبط ما نصلحه.</p>`,
  },
  metrics: [
    { value: { en: '2', ar: '2' }, label: { en: 'internet lines, one connection with automatic failover', ar: 'خطا إنترنت في اتصال واحد مع تحويل تلقائي' } },
    { value: { en: '20 min', ar: '20 دقيقة' }, label: { en: 'contractual response to emergencies', ar: 'زمن استجابة تعاقدي للطوارئ' } },
    { value: { en: '100%', ar: '100%' }, label: { en: 'of mailboxes moved with their history intact', ar: 'من صناديق البريد انتقلت بسجلها كاملاً' } },
  ],
}

/* ---------------------------------------------------------------- Malaz */

const malaz: Study = {
  slug: 'malaz',
  industry: 'financial-services',
  clientSlug: 'malaz-consumer-finance',
  services: ['managed-it', 'cybersecurity', 'network', 'help-desk', 'surveillance'],
  order: 4,
  title: {
    en: 'A consumer finance office, stabilised, secured and documented',
    ar: 'مكتب تمويل استهلاكي أصبح مستقرًا وآمنًا وموثّقًا',
  },
  client: { en: 'Malaz Consumer Finance', ar: 'ملاذ للتمويل الاستهلاكي' },
  metric: { en: '22', ar: '22' },
  metricLabel: { en: 'issues found in discovery, every one addressed', ar: 'مشكلة اكتُشفت في التقييم، وتمت معالجتها كلها' },
  detail: {
    en: 'Firewall · VPN · domain · server rebuild · DPRS · Core+ support',
    ar: 'جدار حماية · VPN · دومين · إعادة بناء الخادم · DPRS · دعم Core+',
  },
  summary: {
    en: 'Malaz Consumer Finance went from an exposed, undocumented office to a hardened firewall, a rebuilt server, a clean domain and 50+ assets tracked in DPRS, with Core+ managed support on top.',
    ar: 'انتقلت ملاذ للتمويل الاستهلاكي من مكتب مكشوف وغير موثّق إلى جدار حماية مؤمَّن، وخادم أُعيد بناؤه، ودومين منظّم، وأكثر من 50 أصلًا تقنيًا مسجّلًا في DPRS، مع دعم Core+ مُدار ومستمر.',
  },
  metaTitle: { en: 'Malaz Consumer Finance case study: secured, rebuilt, documented | Charge+', ar: 'دراسة حالة ملاذ للتمويل الاستهلاكي: تأمين وإعادة بناء وتوثيق | Charge+' },
  challenge: {
    en: `<p>Malaz Consumer Finance is a regulated non-bank lender. Its core finance system runs at its software vendor's hosted data center, but everything in the office that connects to it, from the firewall and the server to staff PCs, phones and cameras, had grown without a plan and without documentation.</p>
<p>Our discovery found 22 issues, 6 of them high priority:</p>
<ul>
<li>The FortiGate firewall was only partly configured, on 2019 firmware, with its VPN portal open to the internet.</li>
<li>Vendor VPNs could reach every device on the network, some on weak, outdated encryption.</li>
<li>The main server (an HP ProLiant DL380 carrying the domain, the file shares and remote access) had its storage 91% full, its clock set to 2001, and faults in its firmware configuration and RAID set-up.</li>
<li>No server backups, every server on one physical host, and both Windows servers on evaluation licences.</li>
<li>8 of 22 PCs outside the domain, no account lockout, and one shared administrator account.</li>
<li>Every employee received every department's drive, and the board committee folders were open to all staff.</li>
<li>Guest Wi-Fi and around 30 personal phones sat on the same network as the servers.</li>
<li>No documentation: unknown devices, mislabelled firewall rules and no asset register. The Wi-Fi, phone system and CCTV were unmanaged.</li>
</ul>`,
    ar: `<p>ملاذ للتمويل الاستهلاكي شركة تمويل غير مصرفي خاضعة للرقابة. يعمل نظامها المالي الأساسي في مركز البيانات المستضاف لدى مورّد البرنامج، لكن كل ما في المكتب يتصل به، من جدار الحماية والخادم إلى أجهزة الموظفين والهواتف والكاميرات، نما دون خطة ودون توثيق.</p>
<p>كشف تقييمنا 22 مشكلة، منها 6 عالية الأولوية:</p>
<ul>
<li>جدار حماية FortiGate مضبوط جزئيًا فقط، ببرنامج ثابت من 2019، وبوابة VPN مفتوحة على الإنترنت.</li>
<li>اتصالات VPN الخاصة بالموردين تصل إلى كل أجهزة الشبكة، وبعضها بتشفير ضعيف وقديم.</li>
<li>الخادم الرئيسي (HP ProLiant DL380 يحمل الدومين ومجلدات المشاركة والوصول عن بُعد) مساحته ممتلئة بنسبة 91%، وساعته مضبوطة على 2001، وبه أخطاء في ضبط البرنامج الثابت وتهيئة RAID.</li>
<li>لا يوجد نسخ احتياطي للخوادم، وكل الخوادم على جهاز فعلي واحد، وخادما Windows بتراخيص تجريبية.</li>
<li>8 من 22 جهازًا خارج الدومين، ولا يوجد قفل للحسابات، وحساب مدير واحد مشترك.</li>
<li>كل موظف يحصل على مجلدات كل الأقسام، ومجلدات لجان مجلس الإدارة مفتوحة لجميع الموظفين.</li>
<li>شبكة الضيوف ونحو 30 هاتفًا شخصيًا على الشبكة نفسها مع الخوادم.</li>
<li>لا يوجد توثيق: أجهزة غير معروفة، وقواعد جدار حماية بأسماء خاطئة، ولا سجل للأصول. والواي فاي والسنترال والكاميرات بلا إدارة.</li>
</ul>`,
  },
  solution: {
    en: `<p>Charge+ delivered the work in five stages on Malaz's existing equipment, then stayed on as its managed IT team.</p>
<p><strong>Firewall and secure access.</strong> The FortiGate 60F was fully configured, its firmware upgraded and its FortiGuard security subscription renewed for a year (IPS, malware protection, web and DNS filtering, application control). Both internet lines are load-balanced with link health monitoring. The VPN portal was closed to the internet, unused legacy tunnels and open inbound rules were removed, DoS protection was switched from monitoring to blocking, and every remaining tunnel, for the vendor, staff and the link to the hosted core system, was limited to the systems it needs, on strong encryption.</p>
<p><strong>Server recovered and rebuilt.</strong> The faults sat below the operating system, so patching was not an option. We moved the server to the Charge+ service center, corrected the firmware, re-initialized the RAID, reinstalled the virtualization platform and returned it with five virtual servers on a clean, stable base, storage cleaned and time synchronized.</p>
<p><strong>Identity and endpoints.</strong> The domain was rebuilt to Malaz's structure: 10 departments, each with its own security group, named administrator accounts, account lockout and password policy. Every PC was serviced and joined, and group policy now maps each department to its own drive only, with the board committee folders restricted to committee members.</p>
<p><strong>Wi-Fi, voice and cameras.</strong> The mesh Wi-Fi was redesigned with guest and personal devices separated from the server network, the Grandstream phone system was reconfigured and documented, and the CCTV recorder was serviced with recording verified.</p>
<p><strong>Fingerprint attendance.</strong> Malaz's attendance terminals run on CPFM (C+ Finger Manager), our solution for managing fingerprint attendance at every site from head office. <a href="/en/case-studies/cpfm">Read the CPFM announcement</a>.</p>
<p><strong>Documentation and DPRS.</strong> Full as-built documentation, network and domain diagrams, a credentials register handed over separately, and every asset, 50+ in all, recorded in DPRS with its health status and value.</p>
<p><strong>Compliance support.</strong> Malaz is preparing for its regulator's technology compliance review. Charge+ mapped the checklist against the office, runs a gap tracker with owners and evidence, drafted the IT policies in Arabic and English, and keeps closing the technical items: AD recycle bin, managed local admin passwords, external time sync, firewall logging and filtering.</p>`,
    ar: `<p>نفّذت Charge+ العمل على خمس مراحل باستخدام أجهزة ملاذ الحالية، ثم استمرت كفريق تقنية المعلومات المُدار للشركة.</p>
<p><strong>جدار الحماية والوصول الآمن.</strong> تم ضبط FortiGate 60F بالكامل، وتحديث برنامجه الثابت، وتجديد اشتراك FortiGuard الأمني لمدة عام (IPS، والحماية من البرمجيات الخبيثة، وفلترة المواقع وDNS، والتحكم في التطبيقات). وخطا الإنترنت موزّعا الأحمال مع مراقبة حالة كل خط. وأُغلقت بوابة VPN أمام الإنترنت، وأُزيلت الأنفاق القديمة غير المستخدمة والقواعد المفتوحة للدخول، وتحولت الحماية من هجمات DoS من المراقبة إلى الحجب، وأصبح كل نفق متبقٍ، للمورّد والموظفين والربط بالنظام الأساسي المستضاف، محدودًا بالأنظمة التي يحتاجها فقط وبتشفير قوي.</p>
<p><strong>استعادة الخادم وإعادة بنائه.</strong> كانت الأعطال أسفل نظام التشغيل، فلم يكن الترقيع خيارًا. نقلنا الخادم إلى مركز خدمة Charge+، وصححنا البرنامج الثابت، وأعدنا تهيئة RAID، وأعدنا تثبيت منصة الخوادم الافتراضية، ثم أعدناه بخمسة خوادم افتراضية على أساس نظيف ومستقر، مع تنظيف المساحة وضبط الوقت.</p>
<p><strong>الهوية والأجهزة.</strong> أُعيد بناء الدومين وفق هيكل ملاذ: 10 أقسام لكل منها مجموعة صلاحيات، وحسابات مدير بأسماء أصحابها، وقفل للحسابات وسياسة كلمات مرور. وتمت صيانة كل الأجهزة وضمّها إلى الدومين، وأصبحت سياسات المجموعة تربط كل قسم بمجلده فقط، مع قصر مجلدات لجان مجلس الإدارة على أعضائها.</p>
<p><strong>الواي فاي والصوت والكاميرات.</strong> أُعيد تصميم شبكة الواي فاي مع فصل الضيوف والأجهزة الشخصية عن شبكة الخوادم، وأُعيد ضبط سنترال Grandstream وتوثيقه، وتمت صيانة جهاز تسجيل الكاميرات والتحقق من التسجيل.</p>
<p><strong>حضور بالبصمة.</strong> تعمل أجهزة الحضور في ملاذ على CPFM (C+ Finger Manager)، حلنا لإدارة الحضور بالبصمة في كل المواقع من المقر الرئيسي. <a href="/ar/case-studies/cpfm">اقرأ إعلان CPFM</a>.</p>
<p><strong>التوثيق وDPRS.</strong> توثيق كامل للوضع النهائي، ومخططات للشبكة والدومين، وسجل بيانات الدخول يُسلَّم بشكل منفصل، وكل الأصول، أكثر من 50 أصلًا، مسجلة في DPRS بحالتها وقيمتها.</p>
<p><strong>دعم الامتثال.</strong> تستعد ملاذ لمراجعة الامتثال التقني لدى الجهة الرقابية. طابقت Charge+ قائمة المتطلبات مع وضع المكتب، وتدير متتبعًا للفجوات بمسؤولين وأدلة، وصاغت سياسات تقنية المعلومات بالعربية والإنجليزية، وتواصل إغلاق البنود التقنية: سلة محذوفات الدومين، وإدارة كلمات مرور المدير المحلي، ومزامنة الوقت الخارجية، وسجلات وفلترة جدار الحماية.</p>`,
  },
  results: {
    en: `<ul>
<li><strong>12 of 12 deliverables done,</strong> plus security and access fixes beyond the original scope.</li>
<li><strong>22 issues addressed:</strong> 19 resolved and 3 (server backups, full Windows Server licences, a second domain controller) turned into costed recommendations.</li>
<li><strong>From exposed to protected:</strong> a fully configured, current firewall with a year of FortiGuard security, and every VPN limited to what it needs.</li>
<li><strong>From fragile to stable:</strong> a rebuilt server, every PC in the domain (22 of 22, up from 14), and each department seeing only its own files.</li>
<li><strong>Full visibility:</strong> 50+ assets in DPRS with health and value, ready for budgeting and upgrade planning.</li>
<li><strong>One accountable team:</strong> Core+ managed support with 2 scheduled and 2 on-call visits a month and the DPRS help desk.</li>
</ul>
<h3>What this project proves</h3>
<p>A regulated business can't run on an office nobody fully understands. Malaz now has an IT environment that is secured, documented and measured, and a single partner keeping it that way as the compliance work continues.</p>`,
    ar: `<ul>
<li><strong>12 من 12 مخرجًا تم تسليمها،</strong> بالإضافة إلى إصلاحات أمنية وصلاحيات خارج النطاق الأصلي.</li>
<li><strong>معالجة 22 مشكلة:</strong> 19 تم حلها، و3 (النسخ الاحتياطي للخوادم، وتراخيص Windows Server الكاملة، وخادم دومين ثانٍ) تحولت إلى توصيات بتكلفتها.</li>
<li><strong>من مكشوف إلى محمي:</strong> جدار حماية مضبوط بالكامل ومحدّث مع عام من حماية FortiGuard، وكل VPN محدود بما يحتاجه.</li>
<li><strong>من هش إلى مستقر:</strong> خادم أُعيد بناؤه، وكل الأجهزة في الدومين (22 من 22 بعد أن كانت 14)، وكل قسم يرى ملفاته فقط.</li>
<li><strong>رؤية كاملة:</strong> أكثر من 50 أصلًا في DPRS بحالتها وقيمتها، جاهزة للتخطيط للميزانية والترقيات.</li>
<li><strong>فريق واحد مسؤول:</strong> دعم مُدار ضمن Core+ بزيارتين دوريتين وزيارتين عند الطلب شهريًا ونظام الدعم الفني في DPRS.</li>
</ul>
<h3>ما يثبته هذا المشروع</h3>
<p>لا يمكن لشركة خاضعة للرقابة أن تعمل على مكتب لا يفهمه أحد بالكامل. أصبحت لدى ملاذ بيئة تقنية مؤمَّنة وموثّقة وقابلة للقياس، وشريك واحد يحافظ عليها بينما يستمر عمل الامتثال.</p>`,
  },
  metrics: [
    { value: { en: '12/12', ar: '12/12' }, label: { en: 'deliverables done, plus a full server rebuild', ar: 'مخرجًا تم تسليمها، مع إعادة بناء كاملة للخادم' } },
    { value: { en: '22/22', ar: '22/22' }, label: { en: 'PCs in the domain, up from 14', ar: 'جهازًا في الدومين بعد أن كانت 14' } },
    { value: { en: '50+', ar: '+50' }, label: { en: 'IT assets tracked in DPRS with health and value', ar: 'أصلًا تقنيًا في DPRS بحالتها وقيمتها' } },
  ],
}

/* ----------------------------------------------------------------- CPFM */

/** A Charge+ solution announcement, shown with the case studies: deployed at Euronox and Malaz. */
const cpfm: Study = {
  slug: 'cpfm',
  services: ['surveillance', 'network', 'managed-it'],
  order: 3,
  title: {
    en: 'New from Charge+: CPFM, fingerprint attendance for every site, managed from head office',
    ar: 'جديد من Charge+: CPFM، حضور بالبصمة لكل المواقع يُدار من المقر الرئيسي',
  },
  client: { en: 'Charge+ solution · Euronox & Malaz', ar: 'حل من Charge+ · Euronox وملاذ' },
  metric: { en: '0', ar: '0' },
  metricLabel: { en: 'landlines or VPNs needed to connect a site', ar: 'خطوط أرضية أو VPN مطلوبة لربط أي موقع' },
  detail: {
    en: 'ZKTeco fingerprint terminals · ADMS server · 5G routers',
    ar: 'أجهزة بصمة ZKTeco · خادم ADMS · راوترات 5G',
  },
  summary: {
    en: 'CPFM (C+ Finger Manager) is our own solution for multi-site attendance: ZKTeco fingerprint terminals at every site connect to one ADMS server at head office over 5G routers, with no landlines and no VPN. It is live at Euronox and Malaz Consumer Finance.',
    ar: 'CPFM (C+ Finger Manager) حل من تطوير Charge+ لإدارة الحضور في أكثر من موقع: تتصل أجهزة بصمة ZKTeco في كل موقع بخادم ADMS واحد في المقر الرئيسي عبر راوترات 5G، دون خطوط أرضية ودون VPN. ويعمل حاليًا لدى Euronox وملاذ للتمويل الاستهلاكي.',
  },
  metaTitle: { en: 'CPFM: multi-site fingerprint attendance over 5G | Charge+', ar: 'CPFM: الحضور بالبصمة لعدة مواقع عبر 5G | Charge+' },
  challenge: {
    en: `<p>Fingerprint attendance is simple in one office. It gets hard when a company has sites spread out from its head office: outdoor work sites, branches or project locations.</p>
<p>Each terminal usually has to be reached on its own. Someone visits the site to pull the logs, or the site needs a landline and a site-to-site VPN before head office can see it. Outdoor and temporary sites often have neither. Enrolling a new employee or removing a leaver means touching every device, and HR waits for attendance data that arrives late, incomplete or by hand.</p>`,
    ar: `<p>الحضور بالبصمة بسيط في مكتب واحد، لكنه يصبح صعبًا عندما تكون للشركة مواقع بعيدة عن المقر الرئيسي: مواقع عمل خارجية أو فروع أو مواقع مشروعات.</p>
<p>عادةً يحتاج كل جهاز إلى وصول منفصل: إما زيارة الموقع لسحب السجلات، أو خط أرضي وVPN بين الموقع والمقر حتى يراه المقر الرئيسي. والمواقع الخارجية والمؤقتة غالبًا لا يتوفر فيها أي منهما. وتسجيل موظف جديد أو حذف موظف غادر يعني التعامل مع كل جهاز على حدة، وتنتظر الموارد البشرية بيانات حضور تصل متأخرة أو ناقصة أو يدويًا.</p>`,
  },
  solution: {
    en: `<p>CPFM (C+ Finger Manager) is a solution designed and built by Charge+ to put every fingerprint terminal, at every site, under one management point at head office.</p>
<ul>
<li><strong>One ADMS server at head office.</strong> Every ZKTeco terminal reports to a central ADMS server, so users, fingerprints and attendance logs for all sites live in one place.</li>
<li><strong>5G instead of landlines.</strong> Each site connects through a 5G router. There is no landline to order and no line to wait for, which suits outdoor and temporary sites.</li>
<li><strong>No VPN to build or maintain.</strong> The terminals reach the server without site-to-site VPN tunnels, so there is no tunnel per site to configure, monitor or fix.</li>
<li><strong>Managed from one screen.</strong> Head office enrols and removes staff, checks each terminal's status and collects attendance for every site without visiting any of them.</li>
<li><strong>Run by Charge+.</strong> We deploy the server, the routers and the terminals, and keep CPFM running as part of our managed support.</li>
</ul>
<h3>Where it runs today</h3>
<p><strong><a href="/en/case-studies/euronox">Euronox</a></strong>, a manufacturer with a Cairo head office and teams on outdoor sites, manages attendance at its sites from head office.</p>
<p><strong><a href="/en/case-studies/malaz">Malaz Consumer Finance</a></strong> runs its attendance terminals on CPFM alongside the IT environment Charge+ rebuilt and manages.</p>`,
    ar: `<p>CPFM (C+ Finger Manager) حل صممته وطورته Charge+ ليضع كل أجهزة البصمة، في كل المواقع، تحت نقطة إدارة واحدة في المقر الرئيسي.</p>
<ul>
<li><strong>خادم ADMS واحد في المقر الرئيسي.</strong> يرسل كل جهاز ZKTeco بياناته إلى خادم ADMS مركزي، فيكون المستخدمون والبصمات وسجلات الحضور لكل المواقع في مكان واحد.</li>
<li><strong>5G بدل الخطوط الأرضية.</strong> يتصل كل موقع عبر راوتر 5G، فلا حاجة لطلب خط أرضي أو انتظار تركيبه، وهو ما يناسب المواقع الخارجية والمؤقتة.</li>
<li><strong>لا VPN يحتاج إلى بناء أو صيانة.</strong> تصل الأجهزة إلى الخادم دون أنفاق VPN بين المواقع، فلا يوجد نفق لكل موقع يحتاج إلى ضبط أو متابعة أو إصلاح.</li>
<li><strong>إدارة من شاشة واحدة.</strong> يسجّل المقر الرئيسي الموظفين ويحذفهم، ويتابع حالة كل جهاز، ويجمع الحضور لكل المواقع دون زيارة أي منها.</li>
<li><strong>تشغيل Charge+.</strong> نركّب الخادم والراوترات والأجهزة، ونحافظ على عمل CPFM ضمن دعمنا المُدار.</li>
</ul>
<h3>أين يعمل اليوم</h3>
<p><strong><a href="/ar/case-studies/euronox">Euronox</a></strong>، شركة تصنيع لها مقر رئيسي في القاهرة وفرق في مواقع خارجية، تدير الحضور في مواقعها من المقر الرئيسي.</p>
<p><strong><a href="/ar/case-studies/malaz">ملاذ للتمويل الاستهلاكي</a></strong> تشغّل أجهزة الحضور على CPFM إلى جانب البيئة التقنية التي أعادت Charge+ بناءها وتديرها.</p>`,
  },
  results: {
    en: `<ul>
<li><strong>Every site, one view:</strong> attendance from all locations collected in one place at head office.</li>
<li><strong>New sites come online fast:</strong> a terminal and a 5G router are enough, with no landline or VPN project first.</li>
<li><strong>Less to break:</strong> no per-site tunnels and no landlines means fewer moving parts to support.</li>
<li><strong>HR works without site visits:</strong> enrolments, removals and attendance data are handled centrally.</li>
</ul>
<p>Running fingerprint attendance across several sites? Talk to us about CPFM.</p>`,
    ar: `<ul>
<li><strong>كل المواقع في رؤية واحدة:</strong> حضور كل المواقع يُجمع في مكان واحد في المقر الرئيسي.</li>
<li><strong>تشغيل سريع للمواقع الجديدة:</strong> يكفي جهاز البصمة وراوتر 5G، دون مشروع خط أرضي أو VPN أولًا.</li>
<li><strong>أعطال أقل:</strong> لا أنفاق لكل موقع ولا خطوط أرضية، فتقل العناصر التي تحتاج إلى دعم.</li>
<li><strong>الموارد البشرية بلا زيارات للمواقع:</strong> التسجيل والحذف وبيانات الحضور تُدار مركزيًا.</li>
</ul>
<p>لديك حضور بالبصمة في أكثر من موقع؟ تحدث معنا عن CPFM.</p>`,
  },
  metrics: [
    { value: { en: '2', ar: '2' }, label: { en: 'clients live: Euronox and Malaz', ar: 'عميلان يعملان به: Euronox وملاذ' } },
    { value: { en: '1', ar: '1' }, label: { en: 'ADMS server at head office for every terminal', ar: 'خادم ADMS واحد في المقر لكل الأجهزة' } },
    { value: { en: '5G', ar: '5G' }, label: { en: 'routers link each site to head office', ar: 'راوترات تربط كل موقع بالمقر الرئيسي' } },
  ],
}

/* ---------------------------------------------------------------- apply */

const payload = await getPayload({ config })
const editorConfig = await editorConfigFactory.default({ config: payload.config })
const rt = (html: string) => convertHTMLToLexical({ editorConfig, html, JSDOM })
const log = (m: string) => payload.logger.info(`[case-studies] ${m}`)
const metaDescription = (s: string) => (s.length <= 160 ? s : `${s.slice(0, 157).replace(/\s+\S*$/, '')}…`)

async function idOf(collection: 'industries' | 'services' | 'clients', slug: string) {
  const doc = (await payload.find({ collection, where: { slug: { equals: slug } }, limit: 1, depth: 0 } as never)).docs[0] as { id: number } | undefined
  if (!doc) throw new Error(`${collection} "${slug}" not found`)
  return doc.id
}

async function apply(s: Study) {
  const industry = s.industry ? await idOf('industries', s.industry) : null
  const services = await Promise.all(s.services.map((x) => idOf('services', x)))
  const client = s.clientSlug
    ? ((await payload.findByID({ collection: 'clients', id: await idOf('clients', s.clientSlug), depth: 0 } as never)) as unknown as { logo?: number | null })
    : { logo: null }
  const fields = (l: L) => ({
    title: s.title[l],
    client: s.client[l],
    metric: s.metric[l],
    metricLabel: s.metricLabel[l],
    detail: s.detail[l],
    summary: s.summary[l],
    challenge: rt(s.challenge[l]),
    solution: rt(s.solution[l]),
    results: rt(s.results[l]),
  })

  const existing = (await payload.find({ collection: 'case-studies', where: { slug: { equals: s.slug } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as
    | { id: number; meta?: Record<string, unknown> }
    | undefined

  const shared = {
    industry,
    services,
    ...(client.logo ? { clientLogo: client.logo } : {}),
    _status: 'published',
  }
  const en = existing
    ? ((await payload.update({
        collection: 'case-studies',
        id: existing.id,
        locale: 'en',
        data: { ...fields('en'), ...shared, metrics: s.metrics.map((m) => ({ value: m.value.en, label: m.label.en })), meta: { ...existing.meta, title: s.metaTitle.en, description: metaDescription(s.summary.en) } },
        context: ctx,
        depth: 0,
      } as never)) as unknown as { id: number; metrics: { id: string }[]; meta?: Record<string, unknown> })
    : ((await payload.create({
        collection: 'case-studies',
        locale: 'en',
        data: {
          ...fields('en'),
          ...shared,
          slug: s.slug,
          generateSlug: false,
          featured: true,
          order: s.order,
          isPlaceholder: false,
          publishedAt: new Date().toISOString(),
          metrics: s.metrics.map((m) => ({ value: m.value.en, label: m.label.en })),
          meta: { title: s.metaTitle.en, description: metaDescription(s.summary.en) },
        },
        context: ctx,
        depth: 0,
      } as never)) as unknown as { id: number; metrics: { id: string }[]; meta?: Record<string, unknown> })

  await payload.update({
    collection: 'case-studies',
    id: en.id,
    locale: 'ar',
    data: {
      ...fields('ar'),
      _status: 'published',
      metrics: s.metrics.map((m, i) => ({ id: en.metrics[i].id, value: m.value.ar, label: m.label.ar })),
      meta: { ...en.meta, title: s.metaTitle.ar, description: metaDescription(s.summary.ar) },
    },
    context: ctx,
    depth: 0,
  } as never)
  log(`${s.slug}: ${existing ? 'updated' : 'created'} (id ${en.id}), EN + AR`)
}

/**
 * Euronox: its solution text comes from data/old-site/stories/euronox.<locale>.html, which now has a
 * short CPFM paragraph. Only the solution is rewritten, from the same file `npm run old-site:stories` uses.
 */
async function euronoxSolution() {
  const doc = (await payload.find({ collection: 'case-studies', where: { slug: { equals: 'euronox' } }, limit: 1, depth: 0, draft: true } as never)).docs[0] as
    | { id: number; _status?: string }
    | undefined
  if (!doc) return log('euronox: not found, skipped')
  for (const locale of ['en', 'ar'] as const) {
    const html = await readFile(path.resolve(`data/old-site/stories/euronox.${locale}.html`), 'utf8')
    await payload.update({
      collection: 'case-studies',
      id: doc.id,
      locale,
      data: { solution: rt(splitStory(html).solution), _status: doc._status ?? 'published' },
      context: ctx,
      depth: 0,
    } as never)
  }
  log(`euronox: solution updated with the CPFM paragraph (id ${doc.id}), EN + AR`)
}

try {
  log(`database: ${process.env.DATABASE_URL || 'file:./data/chargeplus.db'}`)
  await apply(sfa)
  await apply(malaz)
  await apply(cpfm)
  await euronoxSolution()
  log('done')
  process.exit(0)
} catch (err) {
  console.error(err)
  process.exit(1)
}
