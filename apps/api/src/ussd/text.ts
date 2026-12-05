import type { Language } from '../ai/types.js'
import type { Need } from '../report/validation.js'

export type UssdLanguage = Language
export type UssdContact = 'call' | 'sms' | 'none'

export const USSD_BANNER =
  'SIMULATED DEMO. Synthetic data only. Not connected to any operator.'
export const USSD_PREVIEW = 'Preview: translation pending. English is shown.'
export const USSD_TITLE = 'USSD-style simulator'

export interface UssdStrings {
  status: 'pending'
  chooseLanguage: string
  needTitle: string
  contactTitle: string
  phoneTitle: string
  phoneInvalid: string
  consentTitle: string
  consentNote: string
  pinTitle: string
  pinInvalid: string
  pinSet: string
  pinReminder: string
  summaryTitle: string
  send: string
  agree: string
  cancel: string
  back: string
  invalid: string
  expired: string
  sentTitle: string
  statusHelp: string
  withdrawHelp: string
  cancelled: string
  failed: string
  needLabels: Record<Need, string>
  contactLabels: Record<UssdContact, string>
}

const EN: UssdStrings = {
  status: 'pending',
  chooseLanguage: 'Choose language / ቋንቋ ምረጪ',
  needTitle: 'What kind of support do you need?',
  contactTitle: 'How should the simulated recipient contact you?',
  phoneTitle: 'Enter a phone number using digits only. It stays in this simulator and is not saved.',
  phoneInvalid: 'Invalid phone number. Use 7 to 15 digits, or 0 to go back.',
  consentTitle: 'These are the exact fields to share with the simulated recipient:',
  consentNote: 'The phone number is not saved or shared in this demo.',
  pinTitle: 'Choose a 4-digit PIN for status checks and withdrawal.',
  pinInvalid: 'Invalid PIN. Enter exactly 4 digits, or 0 to go back.',
  pinSet: 'PIN set for status checks and withdrawal.',
  pinReminder: 'Keep the 4-digit PIN you chose safe.',
  summaryTitle: 'Summary',
  send: 'Send',
  agree: 'Agree',
  cancel: 'Cancel',
  back: 'Back',
  invalid: 'Invalid choice. Try again.',
  expired: 'Your session expired after 2 minutes of no input. Nothing was saved.',
  sentTitle: 'Request sent to the simulated recipient.',
  statusHelp:
    'To check status, use the Lesua app with this case code and your PIN.',
  withdrawHelp:
    'To withdraw, use the Lesua app with the same case code and PIN before a recipient receives it.',
  cancelled: 'Cancelled. Nothing was saved.',
  failed: 'Could not send the request. Nothing was saved. Please start again.',
  needLabels: {
    medical: 'Medical',
    psychosocial: 'Psychosocial support',
    legal: 'Legal help',
    protection: 'Protection',
    police_info: 'Police information',
    information: 'Information',
  },
  contactLabels: {
    call: 'Call',
    sms: 'SMS',
    none: 'No contact',
  },
}

const AM: UssdStrings = {
  status: 'pending',
  chooseLanguage: 'ቋንቋ ምረጪ / Choose language',
  needTitle: 'ምን ዓይነት ድጋፍ ትፈልጊያለሽ?',
  contactTitle: 'አምሳያው ተቀባይ እንዴት እንዲያገኝሽ ትፈልጊያለሽ?',
  phoneTitle: 'የስልክ ቁጥርሽን በቁጥር ብቻ ጻፊ። በዚህ ማሳያ ውስጥ ብቻ ይቆያል፤ አይቀመጥም።',
  phoneInvalid: 'ቁጥሩ ትክክል አይደለም። ከሰባት እስከ አስራ አምስት ቁጥሮች ጻፊ፤ ወይም ለመመለስ ዜሮ ጻፊ።',
  consentTitle: 'ከአምሳያው ተቀባይ ጋር የሚጋሩት ትክክለኛ መረጃዎች እነዚህ ናቸው፦',
  consentNote: 'የስልክ ቁጥር በዚህ ማሳያ ውስጥ አይቀመጥም፤ አይጋራም።',
  pinTitle: 'ለሁኔታ መፈተሻና ለመሰረዝ ባለ አራት አሃዝ ምስጢር ምረጪ።',
  pinInvalid: 'ምስጢሩ ትክክል አይደለም። በትክክል አራት አሃዞች ጻፊ፤ ወይም ለመመለስ ዜሮ ጻፊ።',
  pinSet: 'ምስጢሩ ለሁኔታ መፈተሻና ለመሰረዝ ተዘጋጅቷል።',
  pinReminder: 'የመረጥሽውን ባለ አራት አሃዝ ምስጢር በጥንቃቄ አስቀምጪ።',
  summaryTitle: 'ማጠቃለያ',
  send: 'ላኪ',
  agree: 'ተስማማለሁ',
  cancel: 'ሰርዚ',
  back: 'ተመለሽ',
  invalid: 'ምርጫው ትክክል አይደለም። እንደገና ሞክሪ።',
  expired: 'ከሁለት ደቂቃ ዝምታ በኋላ ጊዜው አልፎበታል። ምንም አልተቀመጠም።',
  sentTitle: 'ጥያቄው ወደ አምሳያው ተቀባይ ተልኳል።',
  statusHelp: 'ሁኔታውን ለመፈተሽ በለሷ መተግበሪያ ውስጥ ይህን የጉዳይ ኮድና ምስጢርሽን ተጠቀሚ።',
  withdrawHelp: 'ለመሰረዝ ተቀባዩ ከመቀበሉ በፊት በለሷ መተግበሪያ ውስጥ ተመሳሳዩን የጉዳይ ኮድና ምስጢር ተጠቀሚ።',
  cancelled: 'ተሰርዟል። ምንም አልተቀመጠም።',
  failed: 'ጥያቄውን መላክ አልተቻለም። ምንም አልተቀመጠም። እንደገና ጀምሪ።',
  needLabels: {
    medical: 'ሕክምና',
    psychosocial: 'የስነ-ልቦና ድጋፍ',
    legal: 'የሕግ እርዳታ',
    protection: 'ጥበቃ',
    police_info: 'የፖሊስ መረጃ',
    information: 'መረጃ',
  },
  contactLabels: {
    call: 'ደውል',
    sms: 'መልእክት',
    none: 'አትገናኝ',
  },
}

const STRINGS: Record<UssdLanguage, UssdStrings> = {
  am: AM,
  en: EN,
  om: EN,
  ti: EN,
}

export function ussdStrings(language: UssdLanguage): UssdStrings {
  return STRINGS[language] ?? EN
}

export function ussdLanguageLabel(language: UssdLanguage): string {
  return {
    am: 'አማርኛ',
    en: 'English',
    om: 'Afaan Oromoo',
    ti: 'ትግርኛ',
  }[language]
}

export function ussdPreviewNote(language: UssdLanguage): string {
  return language === 'om' || language === 'ti' ? USSD_PREVIEW : ''
}
