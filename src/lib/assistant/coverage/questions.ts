/**
 * Questions real visitors ask, for the coverage report (npm run assistant:coverage). Add the ones
 * customers ask on WhatsApp or the phone; keep each one short and in the visitor's own words.
 */
export type CoverageQuestion = {
  topic: 'company' | 'services' | 'plans' | 'products' | 'process'
  locale: 'en' | 'ar'
  q: string
}

const en = (topic: CoverageQuestion['topic'], q: string): CoverageQuestion => ({ topic, locale: 'en', q })
const ar = (topic: CoverageQuestion['topic'], q: string): CoverageQuestion => ({ topic, locale: 'ar', q })

export const coverageQuestions: CoverageQuestion[] = [
  // Company
  en('company', 'Who is Charge+ and what do you do?'),
  en('company', 'How long have you been in business?'),
  en('company', 'Which companies have you worked with?'),
  en('company', 'Are you a Microsoft or Fortinet partner?'),
  en('company', 'Do you cover Alexandria and the industrial cities?'),
  en('company', 'What are your working hours?'),
  ar('company', 'مين هي شركة تشارج بلس وبتقدموا إيه؟'),
  ar('company', 'فين مكاتبكم؟'),

  // Services
  en('services', 'We are opening a new office for 30 people. Can you set up the network and Wi-Fi?'),
  en('services', 'Do you install CCTV cameras for a warehouse?'),
  en('services', 'Can you protect us from ransomware and phishing?'),
  en('services', 'Do you set up Microsoft 365 and company email?'),
  en('services', 'Do you implement ERP systems?'),
  en('services', 'Can you do structured cabling and a server rack?'),
  en('services', 'Do you install door access control?'),
  ar('services', 'عايزين نركب كاميرات مراقبة للمصنع، بتعملوا ده؟'),
  ar('services', 'محتاجين حد يدير الشبكة والسيرفرات عندنا'),

  // Plans
  en('plans', 'How much are your support plans?'),
  en('plans', 'We have 40 employees. Which plan fits us?'),
  en('plans', 'What is the difference between Core+ and Prime+?'),
  en('plans', 'Is there a minimum contract length?'),
  ar('plans', 'باقة Core+ بتشمل زيارات في الموقع؟'),

  // Products
  en('products', 'Do you sell used Dell laptops?'),
  en('products', 'Do you have an HP laptop with Core i7 and 16GB RAM?'),
  en('products', 'Is there a warranty on used laptops?'),
  en('products', 'Do you deliver laptops outside Cairo?'),
  en('products', 'Can I pay in installments?'),
  ar('products', 'عندكم لابتوب لينوفو مستعمل بسعر كويس؟'),

  // Process
  en('process', 'How fast do you respond when something breaks?'),
  en('process', 'What is the free IT assessment?'),
  en('process', 'Have you worked with clinics or hospitals?'),
  ar('process', 'لو حصلت مشكلة، هتردوا علينا في قد إيه؟'),
]
