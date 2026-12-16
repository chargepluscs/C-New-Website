// jsdom ships no types and @types/jsdom isn't installed: only the constructor is used (the
// old-site import hands it to Payload's HTML → rich text converter).
declare module 'jsdom' {
  export class JSDOM {
    constructor(html?: string)
    window: { document: Document }
  }
}
