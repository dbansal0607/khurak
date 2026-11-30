import type { Language } from "./language";

const labels = {
  mic: ["Browser mic","ब्राउज़र माइक","Browser mic"],
  stopMic: ["Stop listening","माइक बंद करें","Mic band karein"],
  listening: ["Listening…","सुन रहा है…","Sun raha hai…"],
  finishing: ["Finishing dictation…","अंतिम शब्द आ रहे हैं…","Aakhri shabd aa rahe hain…"],
  interim: ["Heard so far","अभी तक सुना","Abhi tak suna"],
  noMic: ["Browser mic unavailable. Use Wispr Flow, keyboard dictation or type.","ब्राउज़र माइक उपलब्ध नहीं है। Wispr Flow, कीबोर्ड माइक या टाइपिंग का उपयोग करें।","Browser mic nahi mil raha. Wispr Flow, keyboard mic ya typing istemaal karein."],
  micDenied: ["Microphone permission denied. Allow it in browser settings or type.","माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग्स में अनुमति दें या टाइप करें।","Mic ki permission nahi mili. Browser settings mein allow karein ya type karein."],
  micFailed: ["Speech input unavailable. Your final words are still in the field.","माइक उपलब्ध नहीं है। दर्ज किए गए अंतिम शब्द सुरक्षित हैं।","Voice input nahi mil raha. Darj kiye gaye shabd surakshit hain."],
  noSpeech: ["No final words received. Try again or type.","अंतिम शब्द नहीं मिले। फिर बोलें या टाइप करें।","Aakhri shabd nahi mile. Phir bolein ya type karein."],
  listen: ["Listen","सुनिए","Suniye"],
  loading: ["Preparing audio…","आवाज़ तैयार हो रही है…","Awaaz taiyaar ho rahi hai…"],
  pause: ["Pause","विराम दें","Rok kar rakhein"],
  resume: ["Resume","जारी रखें","Jaari rakhein"],
  stop: ["Stop","रोकें","Rokein"],
  noSynthesis: ["Speech playback is unavailable. Read the directions below.","आवाज़ उपलब्ध नहीं है। निर्देश नीचे पढ़ें।","Awaaz nahi mil rahi. Neeche nirdesh padhein."],
  missingVoice: ["An English voice is unavailable. Read the directions or install an English voice.","हिंदी आवाज़ उपलब्ध नहीं है। निर्देश पढ़ें या हिंदी वॉइस स्थापित करें।","Hindi voice nahi mili. Nirdesh padhein ya device mein Hindi voice install karein."],
  startTimeout: ["Audio did not start. Tap Listen to retry.","आवाज़ शुरू नहीं हुई। दोबारा सुनिए दबाएँ।","Awaaz shuru nahi hui. Phir Suniye dabaayein."],
  interrupted: ["Speech playback was interrupted. Tap Listen to retry.","आवाज़ बीच में रुक गई। दोबारा सुनिए दबाएँ।","Awaaz beech mein ruk gayi. Phir Suniye dabaayein."],
  cloudListen: ["Listen with Sarvam","सर्वम से सुनिए","Sarvam se suniye"],
  cloudProvider: ["Sarvam could not synthesize this instruction.","सर्वम इस निर्देश की आवाज़ नहीं बना सका।","Sarvam is nirdesh ki awaaz nahi bana paaya."],
  cloudDelivery: ["The audio request could not reach the service. Check your connection.","आवाज़ की सेवा तक अनुरोध नहीं पहुँचा। कनेक्शन जाँचें।","Awaaz ki service tak request nahi pahunchi. Connection jaanchein."],
  cloudFormat: ["The returned audio format could not be played.","मिली हुई आवाज़ का प्रारूप चल नहीं सका।","Mili hui awaaz ka format chal nahi saka."],
  cloudPlayback: ["The browser could not play the audio. Tap to retry.","ब्राउज़र आवाज़ नहीं चला सका। दोबारा कोशिश करें।","Browser awaaz nahi chala paaya. Dobara koshish karein."],
  cloudQuota: ["The speech request limit has been reached. Try again later.","आवाज़ की अनुरोध सीमा पूरी हुई। बाद में फिर कोशिश करें।","Awaaz ki request limit poori hui. Baad mein phir koshish karein."],
  cloudUnavailable: ["This card’s hosted audio is unavailable.","इस कार्ड की सर्वर वाली आवाज़ उपलब्ध नहीं है।","Is card ki server wali awaaz uplabdh nahi hai."],
} as const;

export type SpeechLabel = keyof typeof labels;
export function speechLabel(key: SpeechLabel, language: Language) {
  return labels[key][{en:0, hi:1, hinglish:2}[language]];
}
