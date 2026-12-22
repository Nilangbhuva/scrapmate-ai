export function isGeneralInformationQuestion(message: string) {
  const asksForPrice = /\b(price|rate|worth|value|cost|how much)\b|क़ीमत|कीमत|दाम|मूल्य|कितने?\s+(?:रुपये|पैसे|मिलेगा)|kitne?\s+(?:rupaye|paise|milega|milega)/i.test(message);
  if (asksForPrice) return false;

  return /\b(examples?|types?|kinds?|categories|meaning|explain|what is|what are|tell me about)\b|\b(kis type|kaunse type|kaunsi type|matlab|kya hota|kya hote|samjha(?:o|iye)?|bata(?:o|iye)?)\b|उदाहरण|प्रकार|मतलब|क्या होता|क्या होते|समझा|बताओ|बताइए/i.test(message);
}
