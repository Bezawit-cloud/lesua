export const LANGUAGES = [
  { code: "am", key: "1", native: "አማርኛ", english: "Amharic", speech: "am-ET" },
  { code: "om", key: "2", native: "Afaan Oromoo", english: "Afaan Oromoo", speech: "om-ET" },
  { code: "ti", key: "3", native: "ትግርኛ", english: "Tigrinya", speech: "ti-ET" },
  { code: "en", key: "4", native: "English", english: "English", speech: "en-US" },
];

export const DEFAULT_LANGUAGE = "am";

export function language(code) {
  return LANGUAGES.find((l) => l.code === code) || LANGUAGES[0];
}
