import { messages as interfaceMessages } from "./messages";
import { AppError } from "./errors";
import { pick, type Language } from "./language";

export const languageLabels: Record<Language, string> = {
  hi: "हिन्दी",
  en: "English",
  hinglish: "Hinglish",
};

export const preferenceKey = "khurak.language";

export function ui(language: Language) {
  function translate(key: keyof typeof interfaceMessages): string;
  function translate(en: string, hi: string, hinglish: string): string;
  function translate(en: string, hi?: string, hinglish?: string): string {
    if (hi !== undefined && hinglish !== undefined)
      return pick(language, en, hi, hinglish);
    const [hindi, roman] =
      interfaceMessages[en as keyof typeof interfaceMessages];
    return pick(language, en, hindi, roman);
  }
  return translate;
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

const apiErrors: Record<string, [string, string, string]> = {
  PHOTO_MISMATCH: [
    "The selected photo no longer matches this package. Remove it or confirm a matching photo.",
    "चुनी गई तस्वीर इस पैक से मेल नहीं खाती। उसे हटाएँ या सही तस्वीर की पुष्टि करें।",
    "Chuni photo is pack se nahi milti. Use hataayein ya sahi photo ki pushti karein.",
  ],
  PHOTO_UNAVAILABLE: [
    "The photo could not be saved. Try again or continue without it.",
    "तस्वीर नहीं सहेजी गई। दोबारा कोशिश करें या बिना तस्वीर आगे बढ़ें।",
    "Photo save nahi hui. Dobara koshish karein ya bina photo aage badhein.",
  ],
  LOCAL_CLARIFY: [
    "Part of the directions needs clarification. Use a separate line for each package and its instructions.",
    "कुछ निर्देश स्पष्ट नहीं हैं। हर पैक और उसके निर्देश अलग पंक्ति में लिखें।",
    "Kuch nirdesh saaf nahi hain. Har pack aur uske nirdesh alag line mein likhein.",
  ],
  INVALID_REQUEST: [
    "Check the entered text and fields.",
    "पाठ और दर्ज जानकारी जाँचें।",
    "Text aur fields jaanchein.",
  ],
  UNSUPPORTED_DEMO: [
    "Choose a listed sample or switch to Local rules.",
    "कोई उदाहरण या स्थानीय नियम चुनें।",
    "Sample ya local rules chunein.",
  ],
  ORIGIN: [
    "Requests must open from the configured Khurak address. Reload from the canonical app URL and retry.",
    "अनुरोध कॉन्फ़िगर किए गए ख़ुराक पते से ही होना चाहिए। सही ऐप URL से फिर खोलें।",
    "Request configured Khurak URL se hi honi chahiye. Sahi app address se phir kholein.",
  ],
  UNAVAILABLE: [
    "This draft is unavailable or expired.",
    "ड्राफ़्ट उपलब्ध नहीं है या समय समाप्त हो गया।",
    "Draft nahi mila ya expire ho gaya.",
  ],
  STALE_REVISION: [
    "Reload the latest review before continuing.",
    "आगे बढ़ने से पहले नया ड्राफ़्ट खोलें।",
    "Taaza review reload karein.",
  ],
  STORAGE_UNAVAILABLE: [
    "Storage is unavailable. Your text is still here. Try again.",
    "स्टोरेज उपलब्ध नहीं है। आपका पाठ यहीं है। फिर कोशिश करें।",
    "Storage uplabdh nahi hai. Text yahin hai. Phir koshish karein.",
  ],
  LIVE_PROVIDER: [
    "Gemini could not finish. Retry or choose Local rules.",
    "Gemini पूरा नहीं कर पाया। फिर कोशिश करें या स्थानीय नियम चुनें।",
    "Gemini poora nahi kar paaya. Dobara koshish karein ya local rules chunein.",
  ],
  UNEXPECTED: [
    "Something went wrong on the server. Your edits are still here.",
    "सर्वर में समस्या आई। आपके बदलाव यहीं हैं।",
    "Server mein dikkat aayi. Aapke badlaav yahin hain.",
  ],
};
export function requestError(language: Language, error: unknown): string {
  const t = ui(language);
  if (!(error instanceof AppError))
    return t(
      "Connection unavailable. Your edits are still here.",
      "कनेक्शन उपलब्ध नहीं है। आपके बदलाव यहीं हैं।",
      "Connection nahi hai. Aapke badlaav yahin hain.",
    );
  if (error.status === 429) {
    const service = error.code === "LIVE_PROVIDER" ? "Gemini" : "Khurak";
    return (
      service +
      " · " +
      (error.retryAfter
        ? t(
            `Request limit reached. Try again in ${error.retryAfter} seconds.`,
            `अनुरोध सीमा पूरी हुई। ${error.retryAfter} सेकंड बाद कोशिश करें।`,
            `Request limit poori hui. ${error.retryAfter} second baad koshish karein.`,
          )
        : t(
            "Request limit reached. Please try again later.",
            "सीमा पूरी हुई। थोड़ी देर बाद कोशिश करें।",
            "Limit poori hui. Thodi der baad koshish karein.",
          ))
    );
  }
  if (error.code === "LIVE_UNAVAILABLE" || error.code === "REVIEW_BLOCKED")
    return translatedMessage(language, error.message);
  const aliases: Record<string, string> = {
    INVALID_ROWS: "INVALID_REQUEST",
    INVALID_JSON: "INVALID_REQUEST",
    TOO_LARGE: "INVALID_REQUEST",
    INVALID_STATE: "STALE_REVISION",
    INVALID_EXTRACTION: "LOCAL_CLARIFY",
    UNREPRESENTED: "LOCAL_CLARIFY",
    UNACCOUNTED_SOURCE: "LOCAL_CLARIFY",
    LIVE_TIMEOUT: "LIVE_PROVIDER",
    LIVE_OFFLINE: "LIVE_PROVIDER",
  };
  return t(
    ...(apiErrors[error.code] ??
      apiErrors[aliases[error.code]] ??
      apiErrors.UNEXPECTED),
  );
}
