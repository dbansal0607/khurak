import { pick, type Language } from "./language";

export const languageLabels: Record<Language, string> = {
  hi: "हिन्दी",
  en: "English",
  hinglish: "Hinglish",
};

export const preferenceKey = "khurak.language";

export function ui(language: Language) {
  return (en: string, hi: string, hinglish: string) =>
    pick(language, en, hi, hinglish);
}

export function modeName(language: Language, mode: string) {
  const t = ui(language);
  if (mode === "demo") return t("Sample demo", "उदाहरण डेमो", "Sample demo");
  if (mode === "gemini") return t("Live Gemini", "लाइव Gemini", "Live Gemini");
  return t("Local rules", "स्थानीय नियम", "Local rules");
}

export function sampleName(language: Language, title: string) {
  const t = ui(language);
  const titles: Record<string, [string, string]> = {
    "Three medicines": ["तीन दवाएँ", "Teen dawaiyaan"],
    "Food correction": [
      "खाने के निर्देश में सुधार",
      "Khaane ka nirdesh sudhaarein",
    ],
    "Package mismatch": ["पैक के नाम अलग हैं", "Pack ke naam alag hain"],
    "Unclear medicine": ["दवा का नाम अस्पष्ट", "Dawai ka naam aspasht"],
    "Exact times & different doses": [
      "तय समय और अलग-अलग खुराकें",
      "Tay samay aur alag khurakein",
    ],
    "As-needed example": [
      "ज़रूरत पर ली जाने वाली दवा",
      "Zaroorat par lene ki dawai",
    ],
  };
  const translated = titles[title];
  return translated ? t(title, ...translated) : title;
}

const messages: Record<string, [string, string]> = {
  "Match the number of scheduled doses to the stated daily frequency.": [
    "खुराक की संख्या पर्चे पर लिखी दैनिक आवृत्ति से मिलाएँ।",
    "Khurak ki sankhya parchi ki daily frequency se milaayein.",
  ],
  "Key not configured.": [
    "Gemini की कुंजी उपलब्ध नहीं है।",
    "Gemini ki key configure nahi hai.",
  ],
  "Live extraction is disabled.": [
    "लाइव Gemini बंद है।",
    "Live Gemini band hai.",
  ],
  "No medicine identified. Return to BOLO and clarify the transcript.": [
    "दवा पहचानी नहीं गई। बोलो में लौटकर उसका नाम स्पष्ट करें।",
    "Dawai pehchaani nahi gayi. Bolo mein naam saaf likhein.",
  ],
  "Medicine identities or order changed. Extract again.": [
    "दवाओं का क्रम या पहचान बदल गई। बोलो से दोबारा शुरू करें।",
    "Dawai ka naam ya order badla hai. Bolo se phir shuru karein.",
  ],
  "Confirm the medicine name on the package.": [
    "पैक पर लिखा दवा का नाम दर्ज करें।",
    "Pack par likha dawai ka naam darj karein.",
  ],
  "Confirm the package, source directions and Hindi wording.": [
    "पैक, पर्चे और मरीज़ के निर्देशों की पुष्टि करें।",
    "Pack, parchi aur patient ke nirdesh confirm karein.",
  ],
  "Confirm the package, source directions and patient wording.": [
    "पैक, पर्चे और मरीज़ के निर्देशों की पुष्टि करें।",
    "Pack, parchi aur patient ke nirdesh confirm karein.",
  ],
  "Add a scheduled dose or an as-needed dose.": [
    "तय समय या ज़रूरत पर दी जाने वाली खुराक जोड़ें।",
    "Tay samay ya zaroorat par di jaane wali khurak jodein.",
  ],
  "Duration must be a positive whole number of days.": [
    "अवधि पूरे दिनों में लिखें, कम से कम एक दिन।",
    "Avadhi poore dinon mein likhein, kam se kam ek din.",
  ],
  "choose a time of day, exact time or as-needed.": [
    "सुबह, दोपहर, रात, तय समय या ज़रूरत पर चुनें।",
    "Subah, dopahar, raat, tay samay ya zaroorat par chunein.",
  ],
  "enter the amount and unit from the prescription.": [
    "पर्चे से मात्रा और इकाई दर्ज करें।",
    "Parchi se maatra aur unit darj karein.",
  ],
  "enter a valid 24-hour local time.": [
    "24 घंटे के प्रारूप में सही स्थानीय समय लिखें।",
    "24-hour format mein sahi local time likhein.",
  ],
  "a clock value requires Exact time.": [
    "घड़ी का समय लिखने के लिए तय समय चुनें।",
    "Ghadi ka samay likhne ke liye exact time chunein.",
  ],
  "the same time appears twice. Reconcile it against the prescription.": [
    "एक ही समय दो बार है। पर्चा देखकर जाँचें।",
    "Ek hi samay do baar hai. Parchi dekhkar jaanchein.",
  ],
  "As-needed use requires a separate schedule, condition and limit.": [
    "ज़रूरत पर लेने के लिए अलग खुराक, शर्त और सीमा दर्ज करें।",
    "Zaroorat par lene ke liye alag khurak, shart aur seema darj karein.",
  ],
  "Remove as-needed details or select an as-needed schedule.": [
    "ज़रूरत पर वाली शर्त हटाएँ या उसका समय चुनें।",
    "Zaroorat par wali shart hataayein ya uska schedule chunein.",
  ],
  "Resolve the identity conflict by entering the package name checked against the prescription.":
    [
      "पर्चा देखकर सही पैक का नाम दोबारा दर्ज करें।",
      "Parchi dekhkar sahi pack ka naam phir darj karein.",
    ],
  "Record what you confirmed or corrected against the source.": [
    "लिखें कि पर्चे से क्या मिलाया या सुधारा।",
    "Likhein ki parchi se kya milaaya ya sudhaara.",
  ],
  "Enter a valid international pharmacist phone number.": [
    "देश कोड सहित फ़ार्मासिस्ट का सही फ़ोन नंबर लिखें।",
    "Country code ke saath pharmacist ka sahi phone number likhein.",
  ],
  "Duration corrected from 3 to 5 days.": [
    "अवधि तीन दिन से सुधारकर पाँच दिन कही गई।",
    "Avadhi teen din se sudhaarkar paanch din kahi gayi.",
  ],
  "After food → empty stomach. Confirm against the prescription.": [
    "बाद में खाने के बजाय खाली पेट कहा गया। पर्चे से मिलाएँ।",
    "Khaane ke baad se khaali pet sudhaara gaya. Parchi se milaayein.",
  ],
  "Identity conflict: Moxy kind CV and Augmentin were both mentioned. Check both sources.":
    [
      "Moxy kind CV और Augmentin दोनों नाम बोले गए। पर्चा और पैक मिलाएँ।",
      "Moxy kind CV aur Augmentin dono naam bole gaye. Parchi aur pack milaayein.",
    ],
  "Compare each extracted value with the quoted source and the physical package.":
    [
      "हर जानकारी को मूल कथन और दवा के पैक से मिलाएँ।",
      "Har jaankaari ko mool vaakya aur dawai ke pack se milaayein.",
    ],
  "The source may contain a correction or contradiction.": [
    "मूल कथन में सुधार या विरोधाभास हो सकता है।",
    "Mool vaakya mein sudhaar ya virodh ho sakta hai.",
  ],
  "Confirm the exact local clock time from the original.": [
    "मूल कथन से घड़ी का सही समय जाँचें।",
    "Mool vaakya se ghadi ka sahi samay jaanchein.",
  ],
  "A returned amount or unit could not be matched to its source wording. Enter the checked dose.":
    [
      "मात्रा या इकाई मूल कथन से नहीं मिली। पर्चा जाँचकर दर्ज करें।",
      "Maatra ya unit mool vaakya se nahi mili. Parchi jaanchkar darj karein.",
    ],
};

export function translatedMessage(language: Language, message: string): string {
  const dose = /^Dose (\d+) · (.+)$/.exec(message);
  const t = ui(language);
  if (dose)
    return (
      t("Dose", "खुराक", "Khurak") +
      " " +
      dose[1] +
      " · " +
      translatedMessage(language, dose[2])
    );
  const correction =
    /^(Strength|Food instruction|Duration in days|Daily frequency|Dose|Timing) corrected from (.+) to (.+)\.$/.exec(
      message,
    );
  if (correction && language !== "en") {
    const fields: Record<string, [string, string]> = {
      Strength: ["ताकत", "Strength"],
      "Food instruction": ["भोजन", "Bhojan"],
      "Duration in days": ["अवधि (दिन)", "Avadhi (din)"],
      "Daily frequency": ["दैनिक आवृत्ति", "Roz ki ginti"],
      Dose: ["खुराक", "Khurak"],
      Timing: ["समय", "Samay"],
    };
    const [, label, before, after] = correction;
    return t(label, ...fields[label]) + " · " + before + " → " + after;
  }
  const known = messages[message];
  return known ? t(message, ...known) : message;
}

export function requestError(language: Language, error: unknown) {
  const raw = error instanceof Error ? error.message : "";
  if (/^निर्देश का एक हिस्सा|^Kuch nirdesh saaf/.test(raw)) return raw;
  const translated = translatedMessage(language, raw);
  if (translated !== raw) return translated;
  const t = ui(language);
  if (/key not configured|live extraction is disabled/i.test(raw))
    return translatedMessage(language, raw);
  if (/expired|draft is unavailable|action or draft/i.test(raw))
    return t(
      "This draft is unavailable or expired.",
      "यह ड्राफ़्ट उपलब्ध नहीं है या इसकी अवधि समाप्त हो गई है।",
      "Yeh draft uplabdh nahi hai ya expire ho gaya.",
    );
  if (/changed|revision|state|reload/i.test(raw))
    return t(
      "Reload the latest draft before continuing.",
      "आगे बढ़ने से पहले ड्राफ़्ट का नया संस्करण खोलें।",
      "Aage badhne se pehle taaza draft reload karein.",
    );
  if (/limit|too many|rate|quota/i.test(raw))
    return t(
      "The request limit was reached. Wait and try again.",
      "अनुरोध सीमा पूरी हो गई। थोड़ी देर बाद फिर कोशिश करें।",
      "Request limit poori ho gayi. Kuch der baad phir koshish karein.",
    );
  if (/unsupported|demo mode recognizes|listed fictional/i.test(raw))
    return t(
      "Choose a listed demo example, or use local rules for your own text.",
      "डेमो के लिए सूची का उदाहरण चुनें। अपने निर्देशों के लिए स्थानीय नियम चुनें।",
      "Demo ke liye list ka example chunein. Apne nirdeshon ke liye local rules chunein.",
    );
  if (
    /unrepresented|matching medicine record|could not be validated|cannot represent|clarify the/i.test(
      raw,
    )
  )
    return t(
      "Part of the transcript needs clarification. Edit the original words and retry.",
      "निर्देश का कुछ हिस्सा स्पष्ट नहीं है। मूल कथन सुधारकर फिर कोशिश करें।",
      "Nirdesh ka kuch hissa saaf nahi hai. Mool vaakya sudhaarkar phir koshish karein.",
    );
  if (/gemini/i.test(raw))
    return t(
      "Gemini could not complete the request. Your words are preserved. Retry or choose local rules.",
      "Gemini अनुरोध पूरा नहीं कर सका। आपके शब्द सुरक्षित हैं। फिर कोशिश करें या स्थानीय नियम चुनें।",
      "Gemini request poori nahi kar paaya. Aapke shabd surakshit hain. Phir koshish karein ya local rules chunein.",
    );
  if (
    /storage|fetch|network|reached|request failed|connection|load failed/i.test(
      raw,
    )
  )
    return t(
      "Connection unavailable. Your edits are still here. Try again.",
      "कनेक्शन उपलब्ध नहीं है। आपके बदलाव यहीं हैं। फिर कोशिश करें।",
      "Connection nahi hai. Aapke badlaav yahin hain. Phir koshish karein.",
    );
  return language === "en" && raw
    ? raw
    : t(
        "Check your entries and try again.",
        "दर्ज जानकारी जाँचकर फिर कोशिश करें।",
        "Darj jaankaari jaanchkar phir koshish karein.",
      );
}
