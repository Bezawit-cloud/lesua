import type { Language } from '../ai/types.js'

export interface AssistantServerText {
  noMatch: string
  crisis: string
  emergency: string
  legal: string
  number: string
}

const TEXT: Record<Language, AssistantServerText> = {
  am: {
    noMatch:
      'በዚህ ጉዳይ ላይ የተገመገመ መረጃ የለኝም። የተረጋገጡ አገልግሎቶችን ለማየት ድጋፍ ፈልጊን ተመልከቺ፤ ወይም ሌላ ጥያቄ ጠይቂ።',
    crisis:
      'አሁን አደጋ ላይ ያለሽ ይመስላል። እባክሽ የአስቸኳይ ጊዜ ካርዱን ክፈቺ እና በውስጡ ያሉትን የአስቸኳይ ጊዜ ቁጥሮች ተጠቀሚ። ከተቻለ የበለጠ ደህንነቱ የተጠበቀ ቦታ ሂጂ እና የምታምኚውን ሰው ንገሪ። ለሷ በአንቺ ምትክ ማንንም ልትጠራ አትችልም።',
    emergency: 'ለአስቸኳይ እርዳታ የአስቸኳይ ጊዜ ቁጥሮችን ወይም ድጋፍ ፈልጊን ክፈቺ።',
    legal: 'እስካሁን የተገመገመ የሕግ መረጃ የለኝም። የሕግ እርዳታ አገልግሎቶች ሊረዱሽ ይችላሉ፤ ድጋፍ ፈልጊን ክፈቺ።',
    number: 'የስልክ ቁጥሮችን በ«ድጋፍ ፈልጊ» እና በአስቸኳይ ጊዜ ቁጥሮች ካርድ ውስጥ አግኝ።',
  },
  en: {
    noMatch:
      "I don't have reviewed information on that. You can look at Find Support for listed services, or ask another question.",
    crisis:
      'It sounds like you may be in danger right now. Please open the crisis card and use the emergency numbers on it. If you can, move somewhere safer and tell someone you trust. Lesua cannot call anyone for you.',
    emergency: 'For urgent help, open Emergency numbers or Find Support.',
    legal:
      "I don't have reviewed legal information yet. Legal aid services can help; open Find Support.",
    number:
      'You can find phone numbers in Find Support and the Emergency numbers card.',
  },
  om: {
    noMatch:
      "I don't have reviewed information on that. You can look at Find Support for listed services, or ask another question.",
    crisis:
      'It sounds like you may be in danger right now. Please open the crisis card and use the emergency numbers on it. If you can, move somewhere safer and tell someone you trust. Lesua cannot call anyone for you.',
    emergency: 'For urgent help, open Emergency numbers or Find Support.',
    legal:
      "I don't have reviewed legal information yet. Legal aid services can help; open Find Support.",
    number:
      'You can find phone numbers in Find Support and the Emergency numbers card.',
  },
  ti: {
    noMatch:
      "I don't have reviewed information on that. You can look at Find Support for listed services, or ask another question.",
    crisis:
      'It sounds like you may be in danger right now. Please open the crisis card and use the emergency numbers on it. If you can, move somewhere safer and tell someone you trust. Lesua cannot call anyone for you.',
    emergency: 'For urgent help, open Emergency numbers or Find Support.',
    legal:
      "I don't have reviewed legal information yet. Legal aid services can help; open Find Support.",
    number:
      'You can find phone numbers in Find Support and the Emergency numbers card.',
  },
}

export function assistantText(language: Language): AssistantServerText {
  return TEXT[language] ?? TEXT.en
}
