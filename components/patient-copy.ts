import { pick, type Language } from "@/lib/language";

const patientPhrases = {
  planner: [
    "My Medicine Activity Tracker",
    "मेरी दवा का दैनिक रिकॉर्ड",
    "Meri dawai ka daily record",
  ],
  labels: [
    "Print medicine labels",
    "दवा के लेबल छापें",
    "Dawai ke labels print karein",
  ],
  printPlan: [
    "Print activity tracker",
    "दवा का दैनिक रिकॉर्ड छापें",
    "Dawai ka daily record print karein",
  ],
  printHeading: [
    "Print for your patient",
    "मरीज़ के लिए छापें",
    "Patient ke liye print karein",
  ],
  issued: ["Issued", "जारी तिथि", "Jaari tareekh"],
  cardRef: ["Card reference", "कार्ड पहचान", "Card pehchaan"],
  startDate: ["Course start date", "दवा शुरू करने की तारीख", "Dawai shuru karne ki tareekh"],
  printDateHint: ["Enter the start date confirmed with the prescription for this paper tracker.", "इस कागज़ी रिकॉर्ड के लिए पर्चे से पुष्टि की हुई आरंभ तिथि भरें।", "Is paper record ke liye parche se pushti ki hui shuru ki tareekh bharein."],
  paperPeriod: ["Days to print", "छापने के लिए दिन", "Print karne ke din"],
  week: ["Week", "सप्ताह", "Hafta"],
  medicineSlot: ["Medicine and dose", "दवा और खुराक", "Dawai aur khurak"],
  durationUnknown: ["Duration unspecified", "अवधि नहीं बताई गई", "Avadhi nahi bataayi gayi"],
  inactive: ["Outside the reviewed course", "तय अवधि से बाहर", "Tay avadhi ke baahar"],
  paperBox: ["Paper check box", "कागज़ पर निशान लगाने का खाना", "Kaagaz par nishaan lagaane ka khaana"],
  daily: ["Scheduled doses", "तय खुराकें", "Tay khurakein"],
  medicine: ["Medicine", "दवा", "Dawai"],
  exact: ["Exact time", "घड़ी का समय", "Tay samay"],
  food: ["Food", "भोजन", "Khaana"],
  duration: ["Duration", "अवधि", "Avadhi"],
  days: ["days", "दिन", "din"],
  day: ["day", "दिन", "din"],
  prn: ["As needed", "ज़रूरत पड़ने पर", "Zaroorat par"],
  notes: ["Additional directions", "अन्य निर्देश", "Anya nirdesh"],
  paper: [
    "Tick the dated box after each dose. A dash marks a day outside the reviewed course. Paper marks stay on this sheet.",
    "हर खुराक लेने के बाद उस तारीख के खाने में निशान लगाएँ। डैश वाला दिन तय अवधि से बाहर है। ये निशान इसी कागज़ पर रहते हैं।",
    "Har khurak ke baad us tareekh ke box mein nishaan lagaayein. Dash waala din tay avadhi se baahar hai. Ye nishaan isi kaagaz par rehte hain.",
  ],
  reference: [
    "Reviewed reference photo",
    "जाँची हुई संदर्भ फ़ोटो",
    "Jaanchi hui reference photo",
  ],
  actual: [
    "Photo of the dispensed package",
    "दिए गए पैक की फ़ोटो",
    "Diye gaye pack ki photo",
  ],
  source: ["Image source", "फ़ोटो स्रोत", "Photo source"],
  photoMissing: [
    "Package photo unavailable",
    "पैक की फ़ोटो उपलब्ध नहीं है",
    "Pack ki photo uplabdh nahi hai",
  ],
  tabletStrip: [
    "Tablet blister strip",
    "टैबलेट की पट्टी",
    "Tablet ki patti",
  ],
  capsuleStrip: [
    "Capsule blister strip",
    "कैप्सूल की पट्टी",
    "Capsule ki patti",
  ],
  syrupBottle: [
    "Syrup bottle",
    "सिरप की बोतल",
    "Syrup ki bottle",
  ],
  dropperBottle: [
    "Dropper bottle",
    "ड्रॉपर की बोतल",
    "Dropper ki bottle",
  ],
  illustrativeGuide: [
    "Package shape guide — verify name on pack",
    "पैक आकार मार्गदर्शिका — पैक पर नाम मिलाएँ",
    "Pack shape guide — pack par naam milaayein",
  ],
  todayProgress: [
    "Today's progress",
    "आज की खुराक",
    "Aaj ki khurak",
  ],
  ofTaken: [
    "doses recorded",
    "खुराक दर्ज",
    "khurak darj",
  ],
  trackerLanguage: [
    "Card & tracker language",
    "कार्ड और रिकॉर्ड की भाषा",
    "Card aur record ki bhasha",
  ],
  previewLabels: [
    "Label sheet preview",
    "लेबल शीट देखें",
    "Label sheet dekhein",
  ],
  previewTracker: [
    "Activity tracker preview",
    "दैनिक रिकॉर्ड देखें",
    "Daily record dekhein",
  ],
  today: [
    "Today",
    "आज",
    "Aaj",
  ],
  totalBoxes: [
    "Course doses",
    "कुल खुराक",
    "Kul khurak",
  ],
  allSlots: [
    "All doses",
    "सभी समय",
    "Saare samay",
  ],
  allWeeks: [
    "All weeks",
    "सभी सप्ताह",
    "Saare hafte",
  ],
  markTodayDone: [
    "Check off today",
    "आज की खुराक चिह्नित करें",
    "Aaj ki khurak tick karein",
  ],
  clearMarks: [
    "Clear marks",
    "निशान हटाएँ",
    "Marks hataayein",
  ],
  checkedCount: [
    "Tracker progress",
    "चिह्नित खुराकें",
    "Checked khurak",
  ],
  todayBadge: [
    "Today",
    "आज",
    "Aaj",
  ],
  printLegend: [
    "☐ = Scheduled dose   ☑ = Taken   — = Day outside course",
    "☐ = तय खुराक   ☑ = ली गई   — = अवधि से बाहर",
    "☐ = Tay khurak   ☑ = Li gayi   — = Course se bahar",
  ],
  printNotesLine: [
    "Patient notes / follow-up questions:",
    "फ़ॉलो-अप के लिए मरीज़ के नोट्स / सवाल:",
    "Follow-up ke liye patient notes / sawaal:",
  ],
  weeksSummary: [
    "weeks",
    "सप्ताह",
    "hafte",
  ],
  match: [
    "Match the number and shape on your package label. A reference photo may show an earlier package design.",
    "पैक के लेबल पर नंबर और आकार मिलाएँ। संदर्भ फ़ोटो में पैक का पुराना डिज़ाइन हो सकता है।",
    "Pack ke label par number aur shape milaayein. Reference photo mein pack ka puraana design ho sakta hai.",
  ],
} satisfies Record<string, [string, string, string]>;

export function patientCopy(
  language: Language,
  key: keyof typeof patientPhrases,
) {
  return pick(language, ...patientPhrases[key]);
}
