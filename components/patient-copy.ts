import { pick, type Language } from "@/lib/language";

const patientPhrases = {
  planner: [
    "Medicine activity planner",
    "दवा की समय-सारणी",
    "Dawai ka timetable",
  ],
  labels: [
    "Print medicine labels",
    "दवा के लेबल छापें",
    "Dawai ke labels print karein",
  ],
  printPlan: [
    "Print my medicine timetable",
    "मेरी दवा की समय-सारणी छापें",
    "Mera dawai timetable print karein",
  ],
  printHeading: [
    "Print for your patient",
    "मरीज़ के लिए छापें",
    "Patient ke liye print karein",
  ],
  issued: ["Issued", "जारी तिथि", "Jaari tareekh"],
  cardRef: ["Card reference", "कार्ड पहचान", "Card pehchaan"],
  trackingDate: ["Tracking date", "दर्ज करने की तिथि", "Darj karne ki tareekh"],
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
    "Use one sheet per day during the prescribed course. Mark a box on paper after the corresponding dose. The digital card keeps its own record.",
    "बताई गई अवधि में हर दिन एक शीट लें। खुराक लेने पर उसी खाने में निशान लगाएँ। डिजिटल कार्ड में अलग से दर्ज होता है।",
    "Bataayi avadhi mein har din ek sheet lein. Khurak lene par usi box mein nishaan lagaayein. Digital card ka record alag rehta hai.",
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
