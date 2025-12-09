import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Mic, Image as ImageIcon, FileText, 
  Trash2, History, Languages, X, Activity, 
  AlertTriangle, ShieldAlert, CheckCircle, Info, Settings, Save, Menu, Loader2,
  Stethoscope, User, UserCheck, Phone, ChevronDown, Volume2, Square, MapPin, ArrowRight, Globe, Navigation, ArrowLeft,
  ClipboardList, Upload
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { sendMessageToGemini, generateMedicalReport, isUsingDemoKey, analyzeMedicalReport } from './services/gemini';
import { Message, Sender, Severity, MedicalReport, Consultation, Language, DoctorPersona } from './types';

// --- Language Configuration ---

interface LanguageConfig {
  name: string;
  native: string;
  code: string; // Speech recognition locale
  flag: string;
  translations: {
    placeholder: string;
    emergencyPlaceholder: string;
    generateReport: string;
    emergencyTitle: string;
    callBtn: string;
    hospitalMsg: string;
    reportUploadBtn: string;
    reportModal: {
      title: string;
      dropzone: string;
      analyzing: string;
      analyzeBtn: string;
      cancelBtn: string;
      note: string;
    };
    welcomeMessages: {
      female: string;
      male: string;
      neutral: string;
    };
    // Onboarding Translations
    onboarding: {
      welcome: string;
      step1Title: string;
      step1Placeholder: string;
      step2Title: string;
      step3Title: string;
      nextBtn: string;
      skipBtn: string;
      detectLocation: string;
      personas: {
        female: { name: string; desc: string };
        male: { name: string; desc: string };
        neutral: { name: string; desc: string };
      }
    }
  };
}

const LANGUAGES: Record<Language, LanguageConfig> = {
  en: { 
    name: 'English', native: 'English', code: 'en-IN', flag: '🇬🇧',
    translations: {
      placeholder: "Describe your symptoms...",
      emergencyPlaceholder: "Emergency detected - seek immediate care",
      generateReport: "Generate Summary Report",
      emergencyTitle: "Medical Emergency Detected",
      callBtn: "CALL 108 / 112 NOW",
      hospitalMsg: "Go to nearest hospital immediately.",
      reportUploadBtn: "Have a prescription or report? Analyze it",
      reportModal: {
        title: "Upload Medical Documents",
        dropzone: "Tap to select prescription, lab report, or X-ray",
        analyzing: "Reading your report...",
        analyzeBtn: "Analyze Report",
        cancelBtn: "Cancel",
        note: "Report will be explained in English"
      },
      welcomeMessages: {
        female: "Namaste! I am Dr. Priya Sharma. I specialize in women's health and family medicine. Please feel completely comfortable sharing any health concern with me. I'm here to help.",
        male: "Namaste! I am Dr. Rajesh Kumar. I am here to help you with your health concerns. How can I assist you today?",
        neutral: "Namaste! I am MedSahayak. Please tell me your symptoms or upload a photo of the affected area."
      },
      onboarding: {
        welcome: "Welcome to MedSahayak",
        step1Title: "Enter your location to find nearby care",
        step1Placeholder: "Enter Village, Town, or City",
        step2Title: "Choose Your Language",
        step3Title: "Choose your Doctor",
        nextBtn: "Next",
        skipBtn: "Skip (I'll add later)",
        detectLocation: "Use Current Location",
        personas: {
          female: { name: "Dr. Priya Sharma", desc: "Specialist in women's health & family care" },
          male: { name: "Dr. Rajesh Kumar", desc: "General Physician & Emergency Care" },
          neutral: { name: "MedSahayak AI", desc: "Virtual Medical Assistant" }
        }
      }
    }
  },
  hi: { 
    name: 'Hindi', native: 'हिंदी', code: 'hi-IN', flag: '🇮🇳',
    translations: {
      placeholder: "अपने लक्षण बताएं...",
      emergencyPlaceholder: "आपातकालीन स्थिति - तुरंत डॉक्टर से मिलें",
      generateReport: "रिपोर्ट तैयार करें",
      emergencyTitle: "चिकित्सा आपातकाल",
      callBtn: "108 / 112 पर अभी कॉल करें",
      hospitalMsg: "तुरंत नजदीकी अस्पताल जाएं।",
      reportUploadBtn: "क्या आपके पास पर्ची या रिपोर्ट है? जांच करें",
      reportModal: {
        title: "चिकित्सा दस्तावेज अपलोड करें",
        dropzone: "पर्ची, लैब रिपोर्ट या एक्स-रे चुनने के लिए टैप करें",
        analyzing: "आपकी रिपोर्ट पढ़ी जा रही है...",
        analyzeBtn: "रिपोर्ट की जांच करें",
        cancelBtn: "रद्द करें",
        note: "रिपोर्ट हिंदी में समझाई जाएगी"
      },
      welcomeMessages: {
        female: "नमस्ते! मैं डॉ. प्रिया शर्मा हूँ। मैं महिला स्वास्थ्य और पारिवारिक चिकित्सा में विशेषज्ञ हूँ। कृपया अपनी किसी भी स्वास्थ्य चिंता को मेरे साथ साझा करने में पूरी तरह सहज महसूस करें। मैं आपकी मदद के लिए यहाँ हूँ।",
        male: "नमस्ते! मैं डॉ. राजेश कुमार हूँ। मैं आपकी स्वास्थ्य संबंधी चिंताओं में आपकी मदद करने के लिए यहाँ हूँ। आज मैं आपकी कैसे सहायता कर सकता हूँ?",
        neutral: "नमस्ते! मैं मेडसहायक हूँ। कृपया मुझे अपने लक्षण बताएं या प्रभावित क्षेत्र की तस्वीर अपलोड करें।"
      },
      onboarding: {
        welcome: "मेडसहायक में आपका स्वागत है",
        step1Title: "अपना स्थान चुनें",
        step1Placeholder: "गाँव, कस्बा या शहर का नाम दर्ज करें",
        step2Title: "अपनी भाषा चुनें",
        step3Title: "अपने डॉक्टर को चुनें",
        nextBtn: "आगे बढ़ें",
        skipBtn: "छोड़ें",
        detectLocation: "मेरा वर्तमान स्थान",
        personas: {
          female: { name: "डॉ. प्रिया शर्मा", desc: "महिला स्वास्थ्य और परिवार देखभाल विशेषज्ञ" },
          male: { name: "डॉ. राजेश कुमार", desc: "सामान्य चिकित्सक और आपातकालीन देखभाल" },
          neutral: { name: "मेडसहायक AI", desc: "वर्चुअल मेडिकल असिस्टेंट" }
        }
      }
    }
  },
  ta: { 
    name: 'Tamil', native: 'தமிழ்', code: 'ta-IN', flag: '🇮🇳',
    translations: {
      placeholder: "உங்கள் அறிகுறிகளை விவரிக்கவும்...",
      emergencyPlaceholder: "அவசர நிலை கண்டறியப்பட்டுள்ளது",
      generateReport: "அறிக்கையை உருவாக்கவும்",
      emergencyTitle: "மருத்துவ அவசரநிலை",
      callBtn: "108 / 112 ஐ அழைக்கவும்",
      hospitalMsg: "உடனடியாக அருகில் உள்ள மருத்துவமனைக்குச் செல்லவும்.",
      reportUploadBtn: "மருத்துவ சீட்டு அல்லது அறிக்கை உள்ளதா? பகுப்பாய்வு",
      reportModal: {
        title: "மருத்துவ ஆவணங்களை பதிவேற்றவும்",
        dropzone: "மருத்துவ சீட்டு அல்லது அறிக்கையைத் தேர்ந்தெடுக்க தட்டவும்",
        analyzing: "உங்கள் அறிக்கை படிக்கப்படுகிறது...",
        analyzeBtn: "அறிக்கையை பகுப்பாய்வு செய்",
        cancelBtn: "ரத்து செய்",
        note: "அறிக்கை தமிழில் விளக்கப்படும்"
      },
      welcomeMessages: {
        female: "வணக்கம்! நான் டாக்டர் பிரியா சர்மா. நான் பெண்கள் நலம் மற்றும் குடும்ப மருத்துவத்தில் நிபுணர். உங்கள் உடல்நலம் தொடர்பான எந்தவொரு கவலையையும் என்னிடம் தயங்காமல் பகிருங்கள். நான் உதவ காத்திருக்கிறேன்.",
        male: "வணக்கம்! நான் டாக்டர் ராஜேஷ் குமார். உங்கள் உடல்நலப் பிரச்சனைகளுக்கு உதவ நான் இங்கு இருக்கிறேன். இன்று நான் உங்களுக்கு எப்படி உதவ முடியும்?",
        neutral: "வணக்கம்! நான் மெட்சஹாயக். உங்கள் அறிகுறிகளைச் சொல்லுங்கள் அல்லது பாதிக்கப்பட்ட பகுதியின் புகைப்படத்தைப் பதிவேற்றுங்கள்."
      },
      onboarding: {
        welcome: "மெட்சஹாயக் வரவேற்கிறது",
        step1Title: "உங்கள் இருப்பிடத்தைத் தேர்ந்தெடுக்கவும்",
        step1Placeholder: "கிராமம், நகரம் அல்லது நகரத்தை உள்ளிடவும்",
        step2Title: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
        step3Title: "உங்கள் மருத்துவரைத் தேர்ந்தெடுக்கவும்",
        nextBtn: "அடுத்து",
        skipBtn: "தவிர்",
        detectLocation: "தற்போதைய இடம்",
        personas: {
          female: { name: "டாக்டர் பிரியா சர்மா", desc: "பெண்கள் நலம் மற்றும் குடும்ப மருத்துவ நிபுணர்" },
          male: { name: "டாக்டர் ராஜேஷ் குமார்", desc: "பொது மருத்துவர்" },
          neutral: { name: "மெட்சஹாயக் AI", desc: "மெய்நிகர் மருத்துவ உதவியாளர்" }
        }
      }
    }
  },
  te: { 
    name: 'Telugu', native: 'తెలుగు', code: 'te-IN', flag: '🇮🇳',
    translations: {
      placeholder: "మీ లక్షణాలను వివరించండి...",
      emergencyPlaceholder: "అత్యవసర పరిస్థితి గుర్తించబడింది",
      generateReport: "నివేదికను రూపొందించండి",
      emergencyTitle: "వైద్య అత్యవసర పరిస్థితి",
      callBtn: "ఇప్పుడే 108 / 112 కి కాల్ చేయండి",
      hospitalMsg: "వెంటనే సమీప ఆసుపత్రికి వెళ్లండి.",
      reportUploadBtn: "ప్రిస్క్రిప్షన్ లేదా రిపోర్ట్ ఉందా? విశ్లేషించండి",
      reportModal: {
        title: "వైద్య పత్రాలను అప్‌లోడ్ చేయండి",
        dropzone: "ప్రిస్క్రిప్షన్ లేదా రిపోర్ట్‌ను ఎంచుకోవడానికి నొక్కండి",
        analyzing: "మీ రిపోర్ట్ చదవబడుతోంది...",
        analyzeBtn: "రిపోర్ట్‌ను విశ్లేషించండి",
        cancelBtn: "రద్దు చేయండి",
        note: "రిపోర్ట్ తెలుగులో వివరించబడుతుంది"
      },
      welcomeMessages: {
        female: "నమస్తే! నేను డాక్టర్ ప్రియా శర్మను. నేను స్త్రీల ఆరోగ్యం మరియు కుటుంబ వైద్యంలో నిపుణురాలిని. మీ ఆరోగ్య సమస్యలను నాతో చెప్పుకోవడానికి సంకోచించకండి. మీకు సహాయం చేయడానికి నేను ఇక్కడ ఉన్నాను.",
        male: "నమస్తే! నేను డాక్టర్ రాజేష్ కుమార్‌ని. మీ ఆరోగ్య సమస్యలలో సహాయం చేయడానికి నేను ఇక్కడ ఉన్నాను. ఈ రోజు నేను మీకు ఎలా సహాయపడగలను?",
        neutral: "నమస్తే! నేను మెడ్‌సహాయక్‌ని. దయచేసి మీ లక్షణాలను చెప్పండి లేదా ప్రభావిత ప్రాంతం యొక్క ఫోటోను అప్‌లోడ్ చేయండి."
      },
      onboarding: {
        welcome: "మెడ్‌సహాయక్‌కు స్వాగతం",
        step1Title: "మీ ప్రాంతాన్ని ఎంచుకోండి",
        step1Placeholder: "గ్రామం, పట్టణం లేదా నగరాన్ని నమోదు చేయండి",
        step2Title: "మీ భాషను ఎంచుకోండి",
        step3Title: "మీ డాక్టర్‌ని ఎంచుకోండి",
        nextBtn: "తరువాత",
        skipBtn: "దాటవేయి",
        detectLocation: "ప్రస్తుత స్థానం",
        personas: {
          female: { name: "డాక్టర్ ప్రియా శర్మ", desc: "స్త్రీల ఆరోగ్యం మరియు కుటుంబ సంరక్షణ నిపుణులు" },
          male: { name: "డాక్టర్ రాజేష్ కుమార్", desc: "జనరల్ ఫిజీషియన్" },
          neutral: { name: "మెడ్‌సహాయక్ AI", desc: "వర్చువల్ మెడికల్ అసిస్టెంట్" }
        }
      }
    }
  },
  bn: { 
    name: 'Bengali', native: 'বাংলা', code: 'bn-IN', flag: '🇮🇳',
    translations: {
      placeholder: "আপনার লক্ষণগুলি বর্ণনা করুন...",
      emergencyPlaceholder: "জরুরী অবস্থা সনাক্ত করা হয়েছে",
      generateReport: "রিপোর্ট তৈরি করুন",
      emergencyTitle: "মেডিকেল ইমার্জেন্সি",
      callBtn: "এখনই ১০৮ / ১১২ নম্বরে কল করুন",
      hospitalMsg: "অবিলম্বে নিকটস্থ হাসপাতালে যান।",
      reportUploadBtn: "প্রেসক্রিপশন বা রিপোর্ট আছে? বিশ্লেষণ করুন",
      reportModal: {
        title: "মেডিকেল নথি আপলোড করুন",
        dropzone: "প্রেসক্রিপশন বা রিপোর্ট নির্বাচন করতে আলতো চাপুন",
        analyzing: "আপনার রিপোর্ট পড়া হচ্ছে...",
        analyzeBtn: "রিপোর্ট বিশ্লেষণ করুন",
        cancelBtn: "বাতিল",
        note: "রিপোর্ট বাংলায় ব্যাখ্যা করা হবে"
      },
      welcomeMessages: {
        female: "নমস্কার! আমি ডাঃ প্রিয়া শর্মা। আমি স্ত্রী রোগ এবং পারিবারিক চিকিৎসায় বিশেষজ্ঞ। আপনার যেকোনো স্বাস্থ্য সমস্যা আমার সাথে শেয়ার করতে দ্বিধা করবেন না। আমি আপনাকে সাহায্য করতে এখানে আছি।",
        male: "নমস্কার! আমি ডাঃ রাজেশ কুমার। আপনার স্বাস্থ্য সংক্রান্ত সমস্যায় সাহায্য করার জন্য আমি এখানে আছি। আজ আমি আপনাকে কীভাবে সাহায্য করতে পারি?",
        neutral: "নমস্কার! আমি মেডসহায়ক। দয়া করে আপনার লক্ষণগুলি বলুন বা আক্রান্ত স্থানের একটি ছবি আপলোড করুন।"
      },
      onboarding: {
        welcome: "মেডসহায়কে স্বাগতম",
        step1Title: "আপনার অবস্থান নির্বাচন করুন",
        step1Placeholder: "গ্রাম, শহর বা নগর লিখুন",
        step2Title: "আপনার ভাষা নির্বাচন করুন",
        step3Title: "আপনার ডাক্তার নির্বাচন করুন",
        nextBtn: "পরবর্তী",
        skipBtn: "এড়িয়ে যান",
        detectLocation: "বর্তমান অবস্থান",
        personas: {
          female: { name: "ডাঃ প্রিয়া শর্মা", desc: "মহিলা স্বাস্থ্য ও পরিবার পরিচর্যা বিশেষজ্ঞ" },
          male: { name: "ডাঃ রাজেশ কুমার", desc: "সাধারণ চিকিৎসক" },
          neutral: { name: "মেডসহায়ক AI", desc: "ভার্চুয়াল মেডিকেল অ্যাসিস্ট্যান্ট" }
        }
      }
    }
  },
  mr: { 
    name: 'Marathi', native: 'मराठी', code: 'mr-IN', flag: '🇮🇳',
    translations: {
      placeholder: "तुमची लक्षणे सांगा...",
      emergencyPlaceholder: "आणीबाणीची स्थिती आढळली",
      generateReport: "रिपोर्ट तयार करा",
      emergencyTitle: "वैद्यकीय आणीबाणी",
      callBtn: "आत्ताच १०८ / ११२ वर कॉल करा",
      hospitalMsg: "ताबडतोब जवळच्या रुग्णालयात जा.",
      reportUploadBtn: "प्रिस्क्रिप्शन किंवा रिपोर्ट आहे? तपासा",
      reportModal: {
        title: "वैद्यकीय कागदपत्रे अपलोड करा",
        dropzone: "प्रिस्क्रिप्शन किंवा रिपोर्ट निवडण्यासाठी टॅप करा",
        analyzing: "तुमचा रिपोर्ट वाचला जात आहे...",
        analyzeBtn: "रिपोर्ट तपासा",
        cancelBtn: "रद्द करा",
        note: "रिपोर्ट मराठीत समजावून सांगितला जाईल"
      },
      welcomeMessages: {
        female: "नमस्ते! मी डॉ. प्रिया शर्मा. मी महिला आरोग्य आणि कौटुंबिक औषधोपचार तज्ञ आहे. कृपया आपली कोणतीही आरोग्य समस्या माझ्याशी मनमोकळेपणाने सांगा. मी आपल्या मदतीसाठी येथे आहे.",
        male: "नमस्ते! मी डॉ. राजेश कुमार. मी आपल्या आरोग्याच्या समस्यांमध्ये मदत करण्यासाठी येथे आहे. आज मी आपली कशी मदत करू शकतो?",
        neutral: "नमस्ते! मी मेडसहायक आहे. कृपया आपली लक्षणे सांगा किंवा प्रभावित क्षेत्राचा फोटो अपलोड करा."
      },
      onboarding: {
        welcome: "मेडसहायक मध्ये स्वागत आहे",
        step1Title: "तुमचे ठिकाण निवडा",
        step1Placeholder: "गाव, शहर किंवा नगर प्रविष्ट करा",
        step2Title: "तुमची भाषा निवडा",
        step3Title: "तुमचे डॉक्टर निवडा",
        nextBtn: "पुढे",
        skipBtn: "वगळा",
        detectLocation: "सध्याचे स्थान",
        personas: {
          female: { name: "डॉ. प्रिया शर्मा", desc: "महिला आरोग्य आणि कुटुंब काळजी तज्ञ" },
          male: { name: "डॉ. राजेश कुमार", desc: "सामान्य चिकित्सक" },
          neutral: { name: "मेडसहायक AI", desc: "आभासी वैद्यकीय मदतनीस" }
        }
      }
    }
  },
  gu: { 
    name: 'Gujarati', native: 'ગુજરાતી', code: 'gu-IN', flag: '🇮🇳',
    translations: {
      placeholder: "તમારા લક્ષણો વર્ણવો...",
      emergencyPlaceholder: "કટોકટીની સ્થિતિ મળી આવી",
      generateReport: "રિપોર્ટ બનાવો",
      emergencyTitle: "તબીબી કટોકટી",
      callBtn: "હમણાં જ 108 / 112 પર ક callલ કરો",
      hospitalMsg: "તરત જ નજીકની હોસ્પિટલમાં જાઓ.",
      reportUploadBtn: "પ્રિસ્ક્રિપ્શન અથવા રિપોર્ટ છે? વિશ્લેષણ કરો",
      reportModal: {
        title: "તબીબી દસ્તાવેજો અપલોડ કરો",
        dropzone: "પ્રિસ્ક્રિપ્શન અથવા રિપોર્ટ પસંદ કરવા માટે ટેપ કરો",
        analyzing: "તમારો રિપોર્ટ વાંચી રહ્યો છે...",
        analyzeBtn: "રિપોર્ટ વિશ્લેષણ કરો",
        cancelBtn: "રદ કરો",
        note: "રિપોર્ટ ગુજરાતીમાં સમજાવવામાં આવશે"
      },
      welcomeMessages: {
        female: "નમસ્તે! હું ડૉ. પ્રિયા શર્મા છું. હું મહિલા સ્વાસ્થ્ય અને કૌટુંબિક ચિકિત્સામાં નિષ્ણાત છું. કૃપા કરીને તમારી કોઈપણ સ્વાસ્થ્ય ચિંતા મારી સાથે શેર કરવામાં સંકોચ અનુભવશો નહીં. હું મદદ કરવા માટે અહીં છું.",
        male: "નમસ્તે! હું ડૉ. રાજેશ કુમાર છું. હું તમારી સ્વાસ્થ્ય સંબંધી ચિંતાઓમાં મદદ કરવા માટે અહીં છું. આજે હું તમારી કેવી મદદ કરી શકું?",
        neutral: "નમસ્તે! હું મેડસહાયક છું. કૃપા કરીને મને તમારા લક્ષણો જણાવો અથવા અસરગ્રસ્ત વિસ્તારનો ફોટો અપલોડ કરો."
      },
      onboarding: {
        welcome: "મેડસહાયકમાં આપનું સ્વાગત છે",
        step1Title: "તમારું સ્થાન પસંદ કરો",
        step1Placeholder: "ગામ, નગર અથવા શહેર દાખલ કરો",
        step2Title: "તમારી ભાષા પસંદ કરો",
        step3Title: "તમારા ડૉક્ટર પસંદ કરો",
        nextBtn: "આગળ",
        skipBtn: "છોડો",
        detectLocation: "વર્તમાન સ્થાન",
        personas: {
          female: { name: "ડૉ. પ્રિયા શર્મા", desc: "મહિલા સ્વાસ્થ્ય નિષ્ણાત" },
          male: { name: "ડૉ. રાજેશ કુમાર", desc: "સામાન્ય ચિકિત્સક" },
          neutral: { name: "મેડસહાયક AI", desc: "વર્ચ્યુઅલ મેડિકલ આસિસ્ટન્ટ" }
        }
      }
    }
  },
  kn: { 
    name: 'Kannada', native: 'ಕನ್ನಡ', code: 'kn-IN', flag: '🇮🇳',
    translations: {
      placeholder: "ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ವಿವರಿಸಿ...",
      emergencyPlaceholder: "ತುರ್ತು ಪರಿಸ್ಥಿತಿ ಪತ್ತೆಯಾಗಿದೆ",
      generateReport: "ವರದಿಯನ್ನು ರಚಿಸಿ",
      emergencyTitle: "ವೈದ್ಯಕೀಯ ತುರ್ತು ಪರಿಸ್ಥಿತಿ",
      callBtn: "ಈಗಲೇ 108 / 112 ಗೆ ಕರೆ ಮಾಡಿ",
      hospitalMsg: "ತಕ್ಷಣ ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆಗೆ ಹೋಗಿ.",
      reportUploadBtn: "ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಅಥವಾ ವರದಿ ಇದೆಯೇ? ವಿಶ್ಲೇಷಿಸಿ",
      reportModal: {
        title: "ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ",
        dropzone: "ಪ್ರಿಸ್ಕ್ರಿಪ್ಷನ್ ಅಥವಾ ವರದಿಯನ್ನು ಆಯ್ಕೆ ಮಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ",
        analyzing: "ನಿಮ್ಮ ವರದಿಯನ್ನು ಓದಲಾಗುತ್ತಿದೆ...",
        analyzeBtn: "ವರದಿಯನ್ನು ವಿಶ್ಲೇಷಿಸಿ",
        cancelBtn: "ರದ್ದುಮಾಡಿ",
        note: "ವರದಿಯನ್ನು ಕನ್ನಡದಲ್ಲಿ ವಿವರಿಸಲಾಗುವುದು"
      },
      welcomeMessages: {
        female: "ನಮಸ್ತೆ! ನಾನು ಡಾ. ಪ್ರಿಯಾ ಶರ್ಮಾ. ನಾನು ಮಹಿಳಾ ಆರೋಗ್ಯ ಮತ್ತು ಕೌಟುಂಬಿಕ ವೈದ್ಯಕೀಯದಲ್ಲಿ ಪರಿಣಿತೆ. ನಿಮ್ಮ ಯಾವುದೇ ಆರೋಗ್ಯ ಸಮಸ್ಯೆಯನ್ನು ನನ್ನೊಂದಿಗೆ ಹಂಚಿಕೊಳ್ಳಲು ಮುಕ್ತವಾಗಿರಿ. ನಾನು ಸಹಾಯ ಮಾಡಲು ಇಲ್ಲಿದ್ದೇನೆ.",
        male: "ನಮಸ್ತೆ! ನಾನು ಡಾ. ರಾಜೇಶ್ ಕುಮಾರ್. ನಿಮ್ಮ ಆರೋಗ್ಯ ಸಮಸ್ಯೆಗಳಿಗೆ ಸಹಾಯ ಮಾಡಲು ನಾನು ಇಲ್ಲಿದ್ದೇನೆ. ಇಂದು ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು?",
        neutral: "ನಮಸ್ತೆ! ನಾನು ಮೆಡ್‌ಸಹಾಯಕ್. ದಯವಿಟ್ಟು ನಿಮ್ಮ ರೋಗಲಕ್ಷಣಗಳನ್ನು ಹೇಳಿ ಅಥವಾ ಪೀಡಿತ ಪ್ರದೇಶದ ಫೋಟೋವನ್ನು ಅಪ್‌ಲೋಡ್ ಮಾಡಿ."
      },
      onboarding: {
        welcome: "ಮೆಡ್‌ಸಹಾಯಕ್‌ಗೆ ಸುಸ್ವಾಗತ",
        step1Title: "ನಿಮ್ಮ ಸ್ಥಳವನ್ನು ಆಯ್ಕೆಮಾಡಿ",
        step1Placeholder: "ಗ್ರಾಮ, ಪಟ್ಟಣ ಅಥವಾ ನಗರವನ್ನು ನಮೂದಿಸಿ",
        step2Title: "ನಿಮ್ಮ ಭಾಷೆಯನ್ನು ಆರಿಸಿ",
        step3Title: "ನಿಮ್ಮ ವೈದ್ಯರನ್ನು ಆರಿಸಿ",
        nextBtn: "ಮುಂದೆ",
        skipBtn: "ಬಿಟ್ಟುಬಿಡಿ",
        detectLocation: "ಪ್ರಸ್ತುತ ಸ್ಥಳ",
        personas: {
          female: { name: "ಡಾ. ಪ್ರಿಯಾ ಶರ್ಮಾ", desc: "ಮಹಿಳಾ ಆರೋಗ್ಯ ತಜ್ಞರು" },
          male: { name: "ಡಾ. ರಾಜೇಶ್ ಕುಮಾರ್", desc: "ಸಾಮಾನ್ಯ ವೈದ್ಯರು" },
          neutral: { name: "ಮೆಡ್‌ಸಹಾಯಕ್ AI", desc: "ವರ್ಚುವಲ್ ವೈದ್ಯಕೀಯ ಸಹಾಯಕ" }
        }
      }
    }
  },
  ml: { 
    name: 'Malayalam', native: 'മലയാളം', code: 'ml-IN', flag: '🇮🇳',
    translations: {
      placeholder: "നിങ്ങളുടെ ലക്ഷണങ്ങൾ വിവരിക്കുക...",
      emergencyPlaceholder: "അടിയന്തരാവസ്ഥ കണ്ടെത്തി",
      generateReport: "റിപ്പോർട്ട് സൃഷ്ടിക്കുക",
      emergencyTitle: "മെഡിക്കൽ എമർജൻസി",
      callBtn: "ഉടൻ 108 / 112 ൽ വിളിക്കുക",
      hospitalMsg: "ഉടൻ അടുത്തുള്ള ആശുപത്രിയിൽ പോകുക.",
      reportUploadBtn: "പ്രിിസ്ക്രിപ്ഷനോ റിപ്പോർട്ടോ ഉണ്ടോ? പരിശോധിക്കുക",
      reportModal: {
        title: "മെഡിക്കൽ രേഖകൾ അപ്‌ലോഡ് ചെയ്യുക",
        dropzone: "പ്രിിസ്ക്രിപ്ഷൻ അല്ലെങ്കിൽ റിപ്പോർട്ട് തിരഞ്ഞെടുക്കാൻ ടാപ്പുചെയ്യുക",
        analyzing: "നിങ്ങളുടെ റിപ്പോർട്ട് വായിക്കുന്നു...",
        analyzeBtn: "റിപ്പോർട്ട് വിശകലനം ചെയ്യുക",
        cancelBtn: "റദ്ദാക്കുക",
        note: "റിപ്പോർട്ട് മലയാളത്തിൽ വിശദീകരിക്കും"
      },
      welcomeMessages: {
        female: "നമസ്കാരം! ഞാൻ ഡോ. പ്രിയ ശർമ്മ. സ്ത്രീകളുടെ ആരോഗ്യത്തിലും കുടുംബ ചികിത്സയിലും ഞാൻ വിദഗ്ധയാണ്. നിങ്ങളുടെ ഏത് ആരോഗ്യ പ്രശ്നവും എന്നോട് തുറന്നു പറയാം. നിങ്ങളെ സഹായിക്കാൻ ഞാൻ ഇവിടെയുണ്ട്.",
        male: "നമസ്കാരം! ഞാൻ ഡോ. രാജേഷ് കുമാർ. നിങ്ങളുടെ ആരോഗ്യ പ്രശ്നങ്ങളിൽ സഹായിക്കാൻ ഞാൻ ഇവിടെയുണ്ട്. ഇന്ന് എനിക്ക് നിങ്ങളെ എങ്ങനെ സഹായിക്കാനാകും?",
        neutral: "നമസ്കാരം! ഞാൻ മെഡ്സഹായക്. ദയവായി നിങ്ങളുടെ ലക്ഷണങ്ങൾ പറയുക അല്ലെങ്കിൽ ബാധിച്ച ഭാഗത്തിന്റെ ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുക."
      },
      onboarding: {
        welcome: "മെഡ്സഹായക്കിലേക്ക് സ്വാഗതം",
        step1Title: "നിങ്ങളുടെ സ്ഥലം തിരഞ്ഞെടുക്കുക",
        step1Placeholder: "ഗ്രാമം, പട്ടണം അല്ലെങ്കിൽ നഗരം നൽകുക",
        step2Title: "നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക",
        step3Title: "നിങ്ങളുടെ ഡോക്ടറെ തിരഞ്ഞെടുക്കുക",
        nextBtn: "അടുത്തത്",
        skipBtn: "ഒഴിവാക്കുക",
        detectLocation: "നിലവിലെ സ്ഥലം",
        personas: {
          female: { name: "ഡോ. പ്രിയ ശർമ്മ", desc: "സ്ത്രീകളുടെ ആരോഗ്യ വിദഗ്ധ" },
          male: { name: "ഡോ. രാജേഷ് കുമാർ", desc: "ജനറൽ ഫിസിഷ്യൻ" },
          neutral: { name: "മെഡ്സഹായക് AI", desc: "വിർച്വൽ മെഡിക്കൽ അസിസ്റ്റന്റ്" }
        }
      }
    }
  },
  pa: { 
    name: 'Punjabi', native: 'ਪੰਜਾਬੀ', code: 'pa-IN', flag: '🇮🇳',
    translations: {
      placeholder: "ਆਪਣੇ ਲੱਛਣ ਦੱਸੋ...",
      emergencyPlaceholder: "ਐਮਰਜੈਂਸੀ ਦਾ ਪਤਾ ਲੱਗਾ",
      generateReport: "ਰਿਪੋਰਟ ਤਿਆਰ ਕਰੋ",
      emergencyTitle: "ਮੈਡੀਕਲ ਐਮਰਜੈਂਸੀ",
      callBtn: "ਹੁਣੇ 108 / 112 'ਤੇ ਕਾਲ ਕਰੋ",
      hospitalMsg: "ਤੁਰੰਤ ਨੇੜਲੇ ਹਸਪਤਾਲ ਜਾਓ।",
      reportUploadBtn: "ਕੀ ਕੋਈ ਨੁਸਖ਼ਾ ਜਾਂ ਰਿਪੋਰਟ ਹੈ? ਵਿਸ਼ਲੇਸ਼ਣ ਕਰੋ",
      reportModal: {
        title: "ਮੈਡੀਕਲ ਦਸਤਾਵੇਜ਼ ਅਪਲੋਡ ਕਰੋ",
        dropzone: "ਨੁਸਖ਼ਾ ਜਾਂ ਰਿਪੋਰਟ ਚੁਣਨ ਲਈ ਟੈਪ ਕਰੋ",
        analyzing: "ਤੁਹਾਡੀ ਰਿਪੋਰਟ ਪੜ੍ਹੀ ਜਾ ਰਹੀ ਹੈ...",
        analyzeBtn: "ਰਿਪੋਰਟ ਦਾ ਵਿਸ਼ਲੇਸ਼ਣ ਕਰੋ",
        cancelBtn: "ਰੱਦ ਕਰੋ",
        note: "ਰਿਪੋਰਟ ਪੰਜਾਬੀ ਵਿੱਚ ਸਮਝਾਈ ਜਾਵੇਗੀ"
      },
      welcomeMessages: {
        female: "ਸਤਿ ਸ਼੍ਰੀ ਅਕਾਲ! ਮੈਂ ਡਾ: ਪ੍ਰਿਆ ਸ਼ਰਮਾ ਹਾਂ। ਮੈਂ ਔਰਤਾਂ ਦੀ ਸਿਹਤ ਅਤੇ ਪਰਿਵਾਰਕ ਦਵਾਈਆਂ ਵਿੱਚ ਮਾਹਿਰ ਹਾਂ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣੀ ਕੋਈ ਵੀ ਸਿਹਤ ਸਮੱਸਿਆ ਮੇਰੇ ਨਾਲ ਸਾਂਝੀ ਕਰਨ ਵਿੱਚ ਸੰਕੋਚ ਨਾ ਕਰੋ। ਮੈਂ ਮਦਦ ਲਈ ਇੱਥੇ ਹਾਂ।",
        male: "ਸਤਿ ਸ਼੍ਰੀ ਅਕਾਲ! ਮੈਂ ਡਾ: ਰਾਜੇਸ਼ ਕੁਮਾਰ ਹਾਂ। ਮੈਂ ਤੁਹਾਡੀ ਸਿਹਤ ਸੰਬੰਧੀ ਚਿੰਤਾਵਾਂ ਵਿੱਚ ਮਦਦ ਕਰਨ ਲਈ ਇੱਥੇ ਹਾਂ। ਅੱਜ ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?",
        neutral: "ਸਤਿ ਸ਼੍ਰੀ ਅਕਾਲ! ਮੈਂ ਮੇਡਸਹਾਇਕ ਹਾਂ। ਕਿਰਪਾ ਕਰਕੇ ਮੈਨੂੰ ਆਪਣੇ ਲੱਛਣ ਦੱਸੋ ਜਾਂ ਪ੍ਰਭਾਵਿਤ ਖੇਤਰ ਦੀ ਫੋਟੋ ਅਪਲੋਡ ਕਰੋ।"
      },
      onboarding: {
        welcome: "ਮੇਡਸਹਾਇਕ ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ",
        step1Title: "ਆਪਣਾ ਟਿਕਾਣਾ ਚੁਣੋ",
        step1Placeholder: "ਪਿੰਡ, ਕਸਬਾ ਜਾਂ ਸ਼ਹਿਰ ਦਰਜ ਕਰੋ",
        step2Title: "ਆਪਣੀ ਭਾਸ਼ਾ ਚੁਣੋ",
        step3Title: "ਆਪਣੇ ਡਾਕਟਰ ਦੀ ਚੋਣ ਕਰੋ",
        nextBtn: "ਅਗਲਾ",
        skipBtn: "ਛੱਡੋ",
        detectLocation: "ਮੌਜੂਦਾ ਸਥਾਨ",
        personas: {
          female: { name: "ਡਾ: ਪ੍ਰਿਆ ਸ਼ਰਮਾ", desc: "ਔਰਤਾਂ ਦੀ ਸਿਹਤ ਮਾਹਿਰ" },
          male: { name: "ਡਾ: ਰਾਜੇਸ਼ ਕੁਮਾਰ", desc: "ਜਨਰਲ ਫਿਜ਼ੀਸ਼ੀਅਨ" },
          neutral: { name: "ਮੇਡਸਹਾਇਕ AI", desc: "ਵਰਚੁਅਲ ਮੈਡੀਕਲ ਸਹਾਇਕ" }
        }
      }
    }
  }
};

// --- Components ---

// ... (Existing Components: SUGGESTED_LOCATIONS, OnboardingScreen, ApiKeyModal, EmergencyBanner, ChatMessage, SeverityBadge, ResultPanel, ReportAnalysisModal)

const SUGGESTED_LOCATIONS = [
  "Rampur, Uttar Pradesh",
  "Kishanganj, Bihar",
  "Warangal, Telangana", 
  "Thanjavur, Tamil Nadu", 
  "Pune, Maharashtra", 
  "Ahmedabad, Gujarat", 
  "Mandya, Karnataka", 
  "Kochi, Kerala", 
  "Ludhiana, Punjab", 
  "Bardhaman, West Bengal", 
  "Jaipur, Rajasthan", 
  "Bhopal, Madhya Pradesh",
  "Guntur, Andhra Pradesh",
  "Cuttack, Odisha",
  "Guwahati, Assam",
  "Raipur, Chhattisgarh",
  "Ranchi, Jharkhand",
  "Shimla, Himachal Pradesh",
  "Dehradun, Uttarakhand"
];

const OnboardingScreen = ({ 
  onComplete, 
  initialStep = 1 
}: { 
  onComplete: (data: { location: string, language: Language, persona: DoctorPersona }) => void,
  initialStep?: number
}) => {
  const [step, setStep] = useState(initialStep);
  const [location, setLocation] = useState('');
  const [language, setLanguage] = useState<Language>('en');
  const [persona, setPersona] = useState<DoctorPersona>('neutral');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const t = LANGUAGES[language].translations.onboarding;

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => { if (step > 1) setStep(s => s - 1); };

  const handleComplete = () => {
    onComplete({ location, language, persona });
  };

  const handleLanguageSelect = (lang: Language) => {
    setLanguage(lang);
    setTimeout(() => setStep(2), 150);
  };

  const handlePersonaSelect = (p: DoctorPersona) => {
    setPersona(p);
    setStep(3);
  };

  const detectLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation(`Lat: ${position.coords.latitude.toFixed(4)}, Long: ${position.coords.longitude.toFixed(4)}`);
          setShowSuggestions(false);
        },
        () => alert("Could not access location. Please enter manually.")
      );
    }
  };

  const filteredLocations = SUGGESTED_LOCATIONS.filter(loc => 
    loc.toLowerCase().includes(location.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-50 flex flex-col items-center justify-center p-4 animate-fade-in overflow-y-auto">
      {/* Progress Bar & Header */}
      <div className="w-full max-w-md mb-8 relative">
        {step > 1 && (
          <button 
            onClick={handleBack}
            className="absolute -left-12 top-0 p-2 text-slate-400 hover:text-slate-600 hidden md:block"
            title="Go Back"
          >
            <ArrowLeft size={24} />
          </button>
        )}
        
        {step > 1 && (
          <button 
            onClick={handleBack}
            className="absolute left-0 -top-12 p-2 text-slate-400 hover:text-slate-600 md:hidden"
            title="Go Back"
          >
            <ArrowLeft size={24} />
          </button>
        )}

        <div className="flex justify-between text-xs text-slate-400 mb-2 uppercase font-semibold tracking-wider">
          <span className={step >= 1 ? 'text-blue-600' : ''}>Language</span>
          <span className={step >= 2 ? 'text-blue-600' : ''}>Doctor</span>
          <span className={step >= 3 ? 'text-blue-600' : ''}>Location</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div 
            className="h-full bg-blue-600 transition-all duration-500 ease-out" 
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>
      </div>

      <div className="max-w-md w-full text-center mb-6 animate-slide-up">
        <div className="bg-blue-600 w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-200">
          <Activity className="w-7 h-7 text-white" />
        </div>
        <h1 className="text-xl font-bold text-slate-800 mb-1">{t.welcome}</h1>
      </div>

      {/* STEP 1: LANGUAGE (Reordered) */}
      {step === 1 && (
        <div className="max-w-md w-full space-y-4 animate-slide-up">
           <h2 className="text-lg font-semibold text-slate-800 text-center mb-4">{t.step2Title}</h2>
           
           <div className="grid grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto p-1">
             {(Object.keys(LANGUAGES) as Language[]).map((langCode) => (
                <button
                  key={langCode}
                  onClick={() => handleLanguageSelect(langCode)}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${
                    language === langCode 
                      ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-200' 
                      : 'border-slate-100 bg-white hover:border-blue-200 hover:shadow-md'
                  }`}
                >
                  <span className="text-2xl mb-1 block">{LANGUAGES[langCode].flag}</span>
                  <div className="font-bold text-slate-800">{LANGUAGES[langCode].native}</div>
                  <div className="text-xs text-slate-400">{LANGUAGES[langCode].name}</div>
                </button>
             ))}
           </div>
        </div>
      )}

      {/* STEP 2: DOCTOR (Reordered & Staggered Animations) */}
      {step === 2 && (
        <div className="max-w-md w-full space-y-4">
          <h2 className="text-lg font-semibold text-slate-800 text-center mb-4 animate-slide-up">{t.step3Title}</h2>

          <button 
            onClick={() => handlePersonaSelect('female')}
            className="w-full bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-400 transition-all flex items-center gap-4 text-left group animate-slide-up"
            style={{ animationDelay: '100ms', animationFillMode: 'both' }}
          >
            <div className="w-14 h-14 rounded-full bg-pink-100 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform text-3xl">
               👩‍⚕️
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">{t.personas.female.name}</h3>
              <p className="text-sm text-slate-500 leading-snug">{t.personas.female.desc}</p>
            </div>
          </button>

          <button 
            onClick={() => handlePersonaSelect('male')}
            className="w-full bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-400 transition-all flex items-center gap-4 text-left group animate-slide-up"
            style={{ animationDelay: '200ms', animationFillMode: 'both' }}
          >
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform text-3xl">
               👨‍⚕️
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">{t.personas.male.name}</h3>
              <p className="text-sm text-slate-500 leading-snug">{t.personas.male.desc}</p>
            </div>
          </button>

          <button 
            onClick={() => handlePersonaSelect('neutral')}
            className="w-full bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-400 transition-all flex items-center gap-4 text-left group animate-slide-up"
            style={{ animationDelay: '300ms', animationFillMode: 'both' }}
          >
             <div className="w-14 h-14 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
               <Stethoscope className="w-8 h-8 text-slate-600" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-lg">{t.personas.neutral.name}</h3>
              <p className="text-sm text-slate-500 leading-snug">{t.personas.neutral.desc}</p>
            </div>
          </button>
        </div>
      )}

      {/* STEP 3: LOCATION (Reordered) */}
      {step === 3 && (
        <div className="max-w-md w-full space-y-4 animate-slide-up relative">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 relative z-20">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">{t.step1Title}</h2>
            
            <div className="space-y-3 relative">
              <div className="relative">
                <MapPin className="absolute left-3 top-3.5 text-slate-400" size={20} />
                <input
                  type="text"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  // Don't close immediately on blur to allow clicking list items
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                  placeholder={t.step1Placeholder}
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  autoComplete="off"
                />
                
                {/* Autocomplete Dropdown */}
                {showSuggestions && location.length > 0 && filteredLocations.length > 0 && (
                  <ul className="absolute z-50 w-full mt-1 bg-white border border-slate-100 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    {filteredLocations.map((loc, idx) => (
                      <li 
                        key={idx}
                        onClick={() => {
                          setLocation(loc);
                          setShowSuggestions(false);
                        }}
                        className="px-4 py-2 hover:bg-slate-50 cursor-pointer text-sm text-slate-700 flex items-center gap-2 border-b border-slate-50 last:border-0"
                      >
                        <MapPin size={14} className="text-slate-400" />
                        {loc}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              
              <button 
                onClick={detectLocation}
                className="w-full py-2.5 px-4 bg-blue-50 text-blue-700 rounded-xl text-sm font-medium hover:bg-blue-100 flex items-center justify-center gap-2 transition-colors"
              >
                <Navigation size={16} /> {t.detectLocation}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
             <button 
               onClick={handleComplete} 
               className="flex-1 text-slate-500 font-medium text-sm py-3"
             >
               {t.skipBtn}
             </button>
             <button 
               onClick={handleComplete} 
               className="flex-[2] bg-blue-600 text-white rounded-xl font-bold text-lg py-3 shadow-lg shadow-blue-200 hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
             >
               {t.nextBtn} <ArrowRight size={20} />
             </button>
          </div>
        </div>
      )}
    </div>
  );
};

const Header = ({ 
  language, 
  onOpenSettings, 
  onOpenSidebar,
  persona, 
  location 
}: { 
  language: Language, 
  onOpenSettings: () => void,
  onOpenSidebar: () => void,
  persona: DoctorPersona | null,
  location: string | null
}) => {
  const getPersonaDetails = () => {
    switch(persona) {
      case 'female': return { name: 'Dr. Priya Sharma', icon: '👩‍⚕️' };
      case 'male': return { name: 'Dr. Rajesh Kumar', icon: '👨‍⚕️' };
      default: return { name: 'MedSahayak', icon: '' };
    }
  };

  const { name, icon } = getPersonaDetails();
  const currentLang = LANGUAGES[language];

  return (
    <header className="bg-white shadow-sm sticky top-0 z-20">
      <div className="bg-blue-50 text-[10px] text-blue-600 text-center py-1 md:hidden">
         Tap <Menu size={10} className="inline" /> to Start New Consultation
      </div>

      <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSidebar}
            className="p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-full md:hidden"
          >
            <Menu size={24} />
          </button>
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 p-2 rounded-lg relative overflow-hidden">
               <Activity className="w-6 h-6 text-white relative z-10" />
            </div>
            <div>
              <h1 className="font-bold text-lg md:text-xl text-slate-800 tracking-tight flex items-center gap-2">
                {icon && <span className="text-xl">{icon}</span>}
                {name}
              </h1>
              <p className="text-xs text-slate-500 font-medium hidden sm:flex items-center gap-1">
                {location ? <><MapPin size={10} /> {location}</> : "Rural Health Assistant"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Location Display (Mobile) */}
          {location && (
            <div className="sm:hidden flex items-center gap-1 text-xs font-medium text-slate-500 bg-slate-50 px-2 py-1 rounded-full max-w-[100px] truncate">
              <MapPin size={10} className="flex-shrink-0" /> {location}
            </div>
          )}

          {/* Language Indicator (No Toggle) */}
          <div className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-700 text-sm font-medium flex items-center gap-1.5">
             <span className="text-base">{currentLang.flag}</span>
             <span className="hidden sm:inline">{currentLang.native}</span>
             <span className="sm:hidden">{language.toUpperCase()}</span>
          </div>

          <button 
            onClick={onOpenSettings}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            title="Settings / API Key"
          >
            <Settings size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};

const ApiKeyModal = ({ 
  isOpen, 
  onClose, 
  onSave, 
  onChangePersona,
  onChangeLocation,
  location
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onSave: (key: string) => void, 
  onChangePersona: () => void,
  onChangeLocation: () => void,
  location: string
}) => {
  const [key, setKey] = useState('');
  const isDemo = isUsingDemoKey();

  useEffect(() => {
    const stored = localStorage.getItem('medsahayak_api_key');
    if (stored) setKey(stored);
    else setKey('');
  }, [isOpen]);

  const handleClear = () => {
    localStorage.removeItem('medsahayak_api_key');
    setKey('');
    onSave('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6 animate-fade-in">
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
          <Settings className="text-blue-600" /> Settings
        </h2>
        
        <div className={`mb-4 p-3 rounded-lg text-sm ${isDemo ? 'bg-yellow-50 text-yellow-800 border border-yellow-200' : 'bg-blue-50 text-blue-800 border border-blue-200'}`}>
          <p className="font-semibold mb-1">
            Current Mode: {isDemo ? "Demo Key" : "Your Personal Key"}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Gemini API Key</label>
            <input 
              type="password" 
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="Paste your API key here..."
              className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
            />
          </div>

          <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-3">
             <button 
               onClick={() => { onChangeLocation(); onClose(); }}
               className="flex flex-col items-center justify-center p-3 bg-slate-50 text-slate-700 rounded-lg text-sm hover:bg-slate-100 border border-slate-200"
             >
               <MapPin size={20} className="mb-1 text-blue-600"/>
               <span className="font-medium">Change Location</span>
               <span className="text-xs text-slate-400 truncate max-w-full px-1">{location || 'Not set'}</span>
             </button>

             <button 
               onClick={() => { onChangePersona(); onClose(); }}
               className="flex flex-col items-center justify-center p-3 bg-slate-50 text-slate-700 rounded-lg text-sm hover:bg-slate-100 border border-slate-200"
             >
               <UserCheck size={20} className="mb-1 text-blue-600"/>
               <span className="font-medium">Switch Doctor</span>
               <span className="text-xs text-slate-400">Update preference</span>
             </button>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            {!isDemo && (
               <button 
                onClick={handleClear}
                className="mr-auto text-red-600 hover:text-red-700 text-sm font-medium underline decoration-dotted"
              >
                Clear & Use Demo
              </button>
            )}
            <button 
              onClick={onClose}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm font-medium"
            >
              Cancel
            </button>
            <button 
              onClick={() => onSave(key)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 flex items-center gap-2"
            >
              <Save size={16} /> Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const EmergencyBanner = ({ visible, text }: { visible: boolean, text: any }) => {
  if (!visible) return null;
  return (
    <div className="bg-red-600 text-white p-4 shadow-2xl flex flex-col items-center justify-center gap-6 border-b-8 border-red-800 sticky top-[68px] z-30 animate-[pulse_2s_cubic-bezier(0.4,0,0.6,1)_infinite]">
      
      <div className="flex items-center gap-3 font-bold text-lg md:text-2xl uppercase tracking-widest drop-shadow-md text-center">
        <ShieldAlert className="h-8 w-8 md:h-10 md:w-10 flex-shrink-0" />
        ⚠️ {text.emergencyTitle}
      </div>

      <a 
        href="tel:108"
        className="w-full max-w-lg bg-white text-red-600 hover:bg-red-50 px-6 py-5 rounded-2xl font-black text-2xl md:text-3xl shadow-xl flex items-center justify-center gap-4 transition-transform active:scale-95 animate-pulse border-4 border-red-200 text-center"
      >
        <Phone className="w-8 h-8 md:w-10 md:h-10 fill-current flex-shrink-0" />
        {text.callBtn}
      </a>
      
      <div className="text-center space-y-1">
        <p className="font-bold text-xl drop-shadow-sm">{text.hospitalMsg}</p>
        <p className="text-sm md:text-base opacity-90 font-medium">Nearest Hospital: PHC, CHC, or District Hospital.</p>
      </div>
    </div>
  );
};

const ChatMessage = ({ 
  message, 
  languageCode, 
  playingMessageId, 
  setPlayingMessageId 
}: { 
  message: Message, 
  languageCode: string, 
  playingMessageId: string | null, 
  setPlayingMessageId: (id: string | null) => void 
}) => {
  const isUser = message.sender === Sender.USER;
  const isPlaying = playingMessageId === message.id;

  const handleSpeak = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setPlayingMessageId(null);
      return;
    }
    
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(message.text);
    utterance.lang = languageCode;
    utterance.rate = 0.85;
    
    const voices = window.speechSynthesis.getVoices();
    const doctorPref = localStorage.getItem('medsahayak_doctor_preference') || 'female';
    
    // Step 1: Get ALL voices for this specific language code (e.g., hi-IN, ta-IN)
    let languageVoices = voices.filter(v => v.lang === languageCode);
    
    // Step 2: If no exact match, try base language (e.g., 'hi' from 'hi-IN')
    if (languageVoices.length === 0) {
      const baseLang = languageCode.split('-')[0];
      languageVoices = voices.filter(v => v.lang.startsWith(baseLang + '-'));
    }
    
    // Step 3: If still nothing, try just the base language code
    if (languageVoices.length === 0) {
      const baseLang = languageCode.split('-')[0];
      languageVoices = voices.filter(v => v.lang === baseLang);
    }
    
    console.log(`Found ${languageVoices.length} voices for ${languageCode}:`, languageVoices.map(v => v.name));
    
    // Step 4: Select voice based on gender
    let targetVoice = null;
    
    if (languageVoices.length > 0) {
      if (doctorPref === 'male') {
        // Try to find male voice
        targetVoice = languageVoices.find(v => 
          v.name.toLowerCase().includes('male') ||
          !v.name.toLowerCase().includes('female')
        );
        // Fallback: use second voice if multiple exist
        if (!targetVoice && languageVoices.length > 1) {
          targetVoice = languageVoices[1];
        }
      } else {
        // Female (default)
        targetVoice = languageVoices.find(v => 
          v.name.toLowerCase().includes('female') ||
          !v.name.toLowerCase().includes('male')
        );
        // Fallback: use first voice
        if (!targetVoice) {
          targetVoice = languageVoices[0];
        }
      }
    }
    
    // Step 5: Ultimate fallback - use first voice in list
    if (!targetVoice && languageVoices.length > 0) {
      targetVoice = languageVoices[0];
    }
    
    // Step 6: If we still don't have a voice, use any available voice
    if (!targetVoice && voices.length > 0) {
      targetVoice = voices[0];
    }
    
    console.log('TTS Debug - Lang:', languageCode, '| Persona:', doctorPref, '| Selected:', targetVoice?.name);
    
    if (targetVoice) {
      utterance.voice = targetVoice;
    }
    
    utterance.onend = () => setPlayingMessageId(null);
    utterance.onerror = () => setPlayingMessageId(null);
    
    setPlayingMessageId(message.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className={`flex w-full mb-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] md:max-w-[70%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
        <div 
          className={`relative px-4 py-3 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed ${
            isUser 
              ? 'bg-blue-600 text-white rounded-br-none' 
              : 'bg-white text-slate-800 border border-slate-100 rounded-bl-none pr-10'
          }`}
        >
          {message.image && (
            <img 
              src={message.image} 
              alt="User uploaded symptom" 
              className="mb-2 max-h-48 rounded-lg object-cover bg-black/10"
            />
          )}
          <p className="whitespace-pre-wrap">{message.text}</p>
          
          {!isUser && (
            <button
              onClick={handleSpeak}
              className={`absolute bottom-1 right-1 p-1.5 rounded-full transition-all ${
                isPlaying 
                  ? 'text-blue-600 bg-blue-50 animate-pulse ring-2 ring-blue-100' 
                  : 'text-slate-400 hover:text-blue-600 hover:bg-slate-50'
              }`}
              title={isPlaying ? "Stop speaking" : "Read aloud"}
            >
              {isPlaying ? <Square size={16} fill="currentColor" /> : <Volume2 size={18} />}
            </button>
          )}
        </div>
        <span className="text-[10px] text-slate-400 mt-1 px-1">
          {new Date(message.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
        </span>
      </div>
    </div>
  );
};

const SeverityBadge = ({ severity }: { severity: string }) => {
  const config = {
    [Severity.LOW]: { color: 'bg-green-100 text-green-700 border-green-200', icon: CheckCircle, label: 'Low Severity' },
    [Severity.MEDIUM]: { color: 'bg-yellow-100 text-yellow-700 border-yellow-200', icon: Info, label: 'Medium Severity' },
    [Severity.HIGH]: { color: 'bg-orange-100 text-orange-700 border-orange-200', icon: AlertTriangle, label: 'High Severity' },
    [Severity.EMERGENCY]: { color: 'bg-red-100 text-red-700 border-red-200', icon: ShieldAlert, label: 'Emergency' },
  };

  const normalizedSeverity = severity?.toLowerCase();
  // @ts-ignore
  const badgeConfig = config[normalizedSeverity] || config[Severity.LOW];
  const { color, icon: Icon, label } = badgeConfig;

  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${color} w-full`}>
      <Icon size={18} />
      <span className="font-semibold text-sm">{label}</span>
    </div>
  );
};

const ResultPanel = ({ report, onDownload }: { report: MedicalReport, onDownload: () => void }) => {
  if (!report) return null;

  return (
    <div className="bg-white rounded-xl shadow-lg border border-slate-100 overflow-hidden mt-4 animate-fade-in">
      <div className="bg-slate-50 border-b border-slate-100 p-4 flex justify-between items-center">
        <h3 className="font-semibold text-slate-800">Assessment Report</h3>
        <button 
          onClick={onDownload}
          className="text-blue-600 hover:text-blue-700 text-sm font-medium flex items-center gap-1"
        >
          <FileText size={14} /> Download PDF
        </button>
      </div>
      
      <div className="p-4 space-y-4">
        <SeverityBadge severity={report.severity} />
        
        <div>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Summary</h4>
          <p className="text-slate-700 text-sm leading-relaxed">{report.summary}</p>
        </div>

        <div>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Potential Conditions</h4>
          <div className="flex flex-wrap gap-2">
            {report.potentialConditions.map((c, i) => (
              <span key={i} className="px-2 py-1 bg-slate-100 text-slate-600 text-xs rounded-md">
                {c}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Recommended Actions</h4>
          <ul className="list-disc pl-4 space-y-1">
            {report.recommendations.map((r, i) => (
              <li key={i} className="text-slate-700 text-sm">{r}</li>
            ))}
          </ul>
        </div>

        <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
          <p className="text-[10px] text-blue-800 text-center italic">
            {report.disclaimer}
          </p>
        </div>
      </div>
    </div>
  );
};

const ReportAnalysisModal = ({ 
  isOpen, 
  onClose, 
  onAnalyze, 
  language 
}: { 
  isOpen: boolean, 
  onClose: () => void, 
  onAnalyze: (images: string[]) => void, 
  language: Language 
}) => {
  const [images, setImages] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  
  const t = LANGUAGES[language].translations.reportModal;

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processFiles(Array.from(e.target.files));
    }
  };

  const processFiles = (files: File[]) => {
    const validFiles = files.filter(f => f.type.startsWith('image/')).slice(0, 3);
    validFiles.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages(prev => [...prev, reader.result as string].slice(0, 3));
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
           <h3 className="font-bold text-slate-800 flex items-center gap-2">
             <ClipboardList className="text-blue-600" /> {t.title}
           </h3>
           <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
             <X size={20} />
           </button>
        </div>
        
        <div className="p-6 overflow-y-auto">
          <div 
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50'}`}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => document.getElementById('report-upload-input')?.click()}
          >
            <input 
              id="report-upload-input" 
              type="file" 
              multiple 
              accept="image/*" 
              className="hidden" 
              onChange={handleFileChange}
            />
            <div className="bg-blue-100 p-3 rounded-full mb-3">
              <Upload className="text-blue-600 w-6 h-6" />
            </div>
            <p className="text-slate-600 font-medium text-sm">{t.dropzone}</p>
            <p className="text-xs text-slate-400 mt-1">Max 3 images</p>
          </div>

          {images.length > 0 && (
            <div className="mt-4 grid grid-cols-3 gap-2">
              {images.map((img, idx) => (
                <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200 group">
                  <img src={img} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                  <button 
                    onClick={() => setImages(prev => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
          
          <div className="mt-6 bg-blue-50 p-3 rounded-lg flex items-start gap-2">
            <Info className="text-blue-600 w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-blue-800">{t.note}</p>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 py-3 text-slate-600 font-medium text-sm hover:bg-slate-100 rounded-xl"
          >
            {t.cancelBtn}
          </button>
          <button 
            onClick={() => onAnalyze(images)}
            disabled={images.length === 0}
            className="flex-1 py-3 bg-blue-600 text-white font-bold text-sm rounded-xl shadow-lg shadow-blue-200 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {t.analyzeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};

// --- Main App Component ---

type OnboardingStep = 'location' | 'language' | 'persona' | 'complete';

const App: React.FC = () => {
  // State
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<MedicalReport | null>(null);
  const [history, setHistory] = useState<Consultation[]>([]);
  const [showHistorySidebar, setShowHistorySidebar] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [isEmergencyAlert, setIsEmergencyAlert] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(isUsingDemoKey());
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  
  // Report Analysis State
  const [showReportModal, setShowReportModal] = useState(false);
  const [analyzingReport, setAnalyzingReport] = useState(false);

  // New Onboarding State
  const [onboardingStep, setOnboardingStep] = useState<OnboardingStep>('location');
  const [userLocation, setUserLocation] = useState<string | null>(null);
  const [language, setLanguage] = useState<Language>('en');
  const [doctorPersona, setDoctorPersona] = useState<DoctorPersona | null>(null);
  const [onboardingResetStep, setOnboardingResetStep] = useState<number>(1); // To jump to specific step if re-opening onboarding

  // Refs
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Ensure voices are loaded on mount
  useEffect(() => {
    const loadVoices = () => {
       const voices = window.speechSynthesis.getVoices();
       console.log('Voices loaded:', voices.length);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    
    // Cleanup
    return () => {
        window.speechSynthesis.cancel();
    }
  }, []);

  // Force stop speech if persona changes
  useEffect(() => {
    window.speechSynthesis.cancel();
    setPlayingMessageId(null);
  }, [doctorPersona]);

  // Initialize App (Load from localStorage)
  useEffect(() => {
    const savedHistory = localStorage.getItem('medsahayak_history');
    if (savedHistory) setHistory(JSON.parse(savedHistory));
    
    const savedLocation = localStorage.getItem('medsahayak_user_location');
    const savedLanguage = localStorage.getItem('medsahayak_selected_language') as Language;
    const savedPersona = localStorage.getItem('medsahayak_doctor_preference') as DoctorPersona;
    const isComplete = localStorage.getItem('medsahayak_onboarding_complete') === 'true';

    if (isComplete && savedLanguage && savedPersona) {
      setUserLocation(savedLocation || '');
      setLanguage(savedLanguage);
      setDoctorPersona(savedPersona);
      setOnboardingStep('complete');
      
      // If no messages (first load), add welcome
      if (messages.length === 0) {
        addWelcomeMessage(savedPersona, savedLanguage);
      }
    } else {
      // Start fresh onboarding
      setOnboardingStep('location');
    }
  }, []);

  // Save history updates
  useEffect(() => {
    localStorage.setItem('medsahayak_history', JSON.stringify(history));
  }, [history]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, analyzingReport]);

  const addWelcomeMessage = (persona: DoctorPersona, lang: Language) => {
    const welcomeText = LANGUAGES[lang].translations.welcomeMessages[persona] || LANGUAGES['en'].translations.welcomeMessages[persona];
    setMessages([{ id: 'init', text: welcomeText, sender: Sender.BOT, timestamp: Date.now() }]);
  };

  const handleOnboardingComplete = (data: { location: string, language: Language, persona: DoctorPersona }) => {
    setUserLocation(data.location);
    setLanguage(data.language);
    setDoctorPersona(data.persona);
    
    // Save to storage
    localStorage.setItem('medsahayak_user_location', data.location);
    localStorage.setItem('medsahayak_selected_language', data.language);
    localStorage.setItem('medsahayak_doctor_preference', data.persona);
    localStorage.setItem('medsahayak_onboarding_complete', 'true');
    
    setOnboardingStep('complete');
    addWelcomeMessage(data.persona, data.language);
  };

  const handleResetLocation = () => {
    setOnboardingResetStep(3);
    setOnboardingStep('location');
  };

  const handleResetPersona = () => {
    setOnboardingResetStep(2);
    setOnboardingStep('location'); // Technically re-uses component but we pass initialStep prop
  };

  const handleSaveApiKey = (key: string) => {
    if (key.trim()) {
      localStorage.setItem('medsahayak_api_key', key.trim());
    } else {
      localStorage.removeItem('medsahayak_api_key');
    }
    setIsDemoMode(isUsingDemoKey());
    setShowSettings(false);
  };
  
  const handleAnalyzeReport = async (images: string[]) => {
    setShowReportModal(false);
    setAnalyzingReport(true);
    
    // Add user message indicating upload
    const userMsg: Message = {
      id: Date.now().toString(),
      text: "📄 I uploaded a medical document for analysis.",
      image: images[0], // Show first image as thumbnail in chat
      sender: Sender.USER,
      timestamp: Date.now()
    };
    setMessages(prev => [...prev, userMsg]);
    
    // Call API
    const analysisText = await analyzeMedicalReport(images, language);
    
    setAnalyzingReport(false);
    
    const botMsg: Message = {
      id: (Date.now() + 1).toString(),
      text: analysisText,
      sender: Sender.BOT,
      timestamp: Date.now()
    };
    
    setMessages(prev => [...prev, botMsg]);
  };

  const handleSendMessage = async () => {
    if ((!input.trim() && !selectedImage) || loading || !doctorPersona || isEmergencyAlert) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: input,
      image: selectedImage || undefined,
      sender: Sender.USER,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setSelectedImage(null);
    setLoading(true);

    // Call Gemini for Chat with Persona
    // Note: We could pass location here if the API supported it
    const response = await sendMessageToGemini(messages, input, selectedImage, language, doctorPersona);

    const botMsg: Message = {
      id: (Date.now() + 1).toString(),
      text: response.text,
      sender: Sender.BOT,
      timestamp: Date.now()
    };

    const updatedMessages = [...messages, userMsg, botMsg];
    setMessages(prev => [...prev, botMsg]);
    setLoading(false);
    
    // Handle Emergency Flag
    if (response.isEmergency) {
      setIsEmergencyAlert(true);
      generateMedicalReport(updatedMessages, language).then(rep => {
        setReport(rep);
        const newConsultation: Consultation = {
           id: Date.now().toString(),
           date: new Date().toISOString(),
           messages: updatedMessages,
           report: rep
        };
        setHistory(prev => [newConsultation, ...prev]);
      });
    }
  };

  // ... (handleImageSelect, handleVoiceInput, handleGenerateReport, downloadPDF, etc. remain the same)
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isEmergencyAlert) return;
    const file = e.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert("Please upload an image file (JPG, PNG, etc.)");
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => setSelectedImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleVoiceInput = () => {
    if (isEmergencyAlert) return;
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      alert("Voice input is not supported in this browser.");
      return;
    }
    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = LANGUAGES[language].code;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = (event: any) => { console.error(event.error); setIsListening(false); };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(prev => prev + (prev ? ' ' : '') + transcript);
    };
    recognition.start();
  };

  const handleGenerateReport = async () => {
    if (messages.length < 2) return;
    setLoading(true);
    const generatedReport = await generateMedicalReport(messages, language);
    setReport(generatedReport);
    setLoading(false);
    const newConsultation: Consultation = {
      id: Date.now().toString(),
      date: new Date().toISOString(),
      messages: messages,
      report: generatedReport
    };
    setHistory(prev => [newConsultation, ...prev]);
  };

  const downloadPDF = () => {
    if (!report) return;
    const doc = new jsPDF();
    const cleanText = (text: string) => text.replace(/[^\x00-\x7F]/g, "").trim();
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 210, 20, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text("MedSahayak Report", 10, 13);
    const severityColors: Record<string, [number, number, number]> = {
      low: [46, 204, 113], medium: [241, 196, 15], high: [230, 126, 34], emergency: [231, 76, 60]
    };
    const severityKey = (report.severity || 'low').toLowerCase();
    const color = severityColors[severityKey] || [100, 100, 100];
    doc.setFillColor(color[0], color[1], color[2]);
    doc.roundedRect(10, 25, 190, 12, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    const severityText = `SEVERITY: ${(cleanText(report.severity || 'LOW')).toUpperCase()}`;
    doc.text(severityText, 105, 33, { align: 'center' });
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 10, 45);
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text("(Report generated in English for compatibility)", 10, 50);
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Summary:", 10, 60);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const summaryClean = cleanText(report.summary);
    const splitSummary = doc.splitTextToSize(summaryClean, 190);
    doc.text(splitSummary, 10, 66);
    let currentY = 66 + (splitSummary.length * 5) + 10;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Potential Conditions:", 10, currentY);
    currentY += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    report.potentialConditions.forEach(c => {
      const cleanC = cleanText(c);
      doc.text(`- ${cleanC}`, 10, currentY);
      currentY += 5;
    });
    currentY += 5;
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("Recommendations:", 10, currentY);
    currentY += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    report.recommendations.forEach(r => {
      const cleanR = cleanText(r);
      const splitR = doc.splitTextToSize(`- ${cleanR}`, 190);
      doc.text(splitR, 10, currentY);
      currentY += (splitR.length * 5);
    });
    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    const disclaimerClean = cleanText(report.disclaimer);
    const splitDisclaimer = doc.splitTextToSize(`DISCLAIMER: ${disclaimerClean}`, 190);
    doc.text(splitDisclaimer, 10, 280);
    doc.save('medsahayak-report.pdf');
  };

  const loadConsultation = (c: Consultation) => {
    setMessages(c.messages);
    setReport(c.report || null);
    setShowHistorySidebar(false);
    setIsEmergencyAlert(c.report?.severity === Severity.EMERGENCY);
  };

  const deleteConsultation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(c => c.id !== id));
  };

  const startNewConsultation = () => {
    if (doctorPersona) {
      addWelcomeMessage(doctorPersona, language);
    } else {
      setMessages([]);
    }
    setReport(null);
    setShowHistorySidebar(false);
    setIsEmergencyAlert(false);
  };

  const isAnalyzingImage = messages.length > 0 && 
    messages[messages.length - 1].sender === Sender.USER && 
    !!messages[messages.length - 1].image;

  const currentTranslations = LANGUAGES[language].translations;

  // Render Onboarding if step is not complete
  if (onboardingStep !== 'complete') {
    return (
      <OnboardingScreen 
        initialStep={onboardingResetStep} 
        onComplete={handleOnboardingComplete} 
      />
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-50 overflow-hidden">
      <ApiKeyModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
        onSave={handleSaveApiKey}
        onChangePersona={handleResetPersona}
        onChangeLocation={handleResetLocation}
        location={userLocation || ''}
      />
      
      <ReportAnalysisModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        onAnalyze={handleAnalyzeReport}
        language={language}
      />
      
      <Header 
        language={language} 
        onOpenSettings={() => setShowSettings(true)}
        onOpenSidebar={() => setShowHistorySidebar(true)}
        persona={doctorPersona}
        location={userLocation}
      />

      <div className="flex flex-1 overflow-hidden max-w-6xl mx-auto w-full">
        <aside className={`
          absolute inset-y-0 left-0 z-30 w-72 bg-white border-r border-slate-200 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 shadow-xl md:shadow-none
          ${showHistorySidebar ? 'translate-x-0' : '-translate-x-full'}
        `}>
          <div className="flex flex-col h-full">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-semibold text-slate-700 flex items-center gap-2">
                <History size={18} /> Past Consultations
              </h2>
              <button 
                onClick={() => setShowHistorySidebar(false)} 
                className="md:hidden text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2">
              {history.length === 0 ? (
                <div className="text-center p-8 text-slate-400 text-sm">
                  No past consultations found.
                </div>
              ) : (
                history.map((c) => (
                  <div 
                    key={c.id}
                    onClick={() => loadConsultation(c)}
                    className="p-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 cursor-pointer group transition-all"
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs font-medium text-slate-500">
                        {new Date(c.date).toLocaleDateString()}
                      </span>
                      <button 
                        onClick={(e) => deleteConsultation(c.id, e)}
                        className="text-slate-400 hover:text-red-500 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <p className="text-sm text-slate-700 font-medium line-clamp-1">
                      {c.report?.summary || c.messages[1]?.text || "New Consultation"}
                    </p>
                    {c.report && (
                      <div className={`mt-2 text-[10px] inline-block px-1.5 py-0.5 rounded ${
                        c.report.severity === Severity.EMERGENCY ? 'bg-red-100 text-red-700' :
                        c.report.severity === Severity.HIGH ? 'bg-orange-100 text-orange-700' :
                        'bg-blue-50 text-blue-600'
                      }`}>
                        {c.report.severity?.toUpperCase()}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="p-4 border-t border-slate-100">
              <button
                onClick={startNewConsultation}
                className="w-full py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Start New Consultation
              </button>
            </div>
          </div>
        </aside>

        {showHistorySidebar && (
          <div 
            className="fixed inset-0 bg-black/20 z-20 md:hidden"
            onClick={() => setShowHistorySidebar(false)}
          />
        )}

        <main className="flex-1 flex flex-col h-full relative">
          
          <EmergencyBanner visible={isEmergencyAlert} text={currentTranslations} />

          <div className="flex-1 overflow-y-auto p-4 md:p-6 pb-32">
             <div className="max-w-2xl mx-auto">
                {/* Upload Report Button (Pinned at top of chat stream or after welcome) */}
                {!isEmergencyAlert && messages.length < 3 && !analyzingReport && (
                  <div className="mb-6 animate-fade-in flex justify-center">
                    <button
                      onClick={() => setShowReportModal(true)}
                      className="bg-white border-2 border-blue-100 hover:border-blue-400 text-blue-700 px-5 py-3 rounded-xl shadow-sm hover:shadow-md transition-all flex items-center gap-3 text-sm md:text-base font-semibold group w-full md:w-auto"
                    >
                      <div className="bg-blue-100 p-2 rounded-lg group-hover:bg-blue-200 transition-colors">
                        <ClipboardList className="w-5 h-5" />
                      </div>
                      {currentTranslations.reportUploadBtn}
                    </button>
                  </div>
                )}
             
                {messages.map((msg) => (
                  <ChatMessage 
                    key={msg.id} 
                    message={msg} 
                    languageCode={LANGUAGES[language].code}
                    playingMessageId={playingMessageId}
                    setPlayingMessageId={setPlayingMessageId}
                  />
                ))}
                
                {(loading || analyzingReport) && (
                  <div className="flex justify-start w-full mb-4">
                     <div className="bg-white px-4 py-3 rounded-2xl rounded-bl-none shadow-sm border border-slate-100 flex items-center gap-2">
                        {analyzingReport ? (
                           <>
                             <FileText size={18} className="text-blue-500 animate-pulse" />
                             <span className="text-sm text-slate-500 font-medium">{currentTranslations.reportModal.analyzing}</span>
                           </>
                        ) : isAnalyzingImage ? (
                          <>
                            <ImageIcon size={18} className="text-blue-500 animate-pulse" />
                            <span className="text-sm text-slate-500 font-medium">Analyzing image...</span>
                          </>
                        ) : (
                          <>
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                          </>
                        )}
                     </div>
                  </div>
                )}
                
                {report && (
                   <div className="mb-6">
                     <ResultPanel report={report} onDownload={downloadPDF} />
                   </div>
                )}
                <div ref={messagesEndRef} />
             </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-3 md:p-4">
             <div className="max-w-2xl mx-auto flex flex-col gap-2">
                {selectedImage && (
                  <div className="relative inline-block w-20 h-20 rounded-lg overflow-hidden border border-slate-300">
                    <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => setSelectedImage(null)}
                      className="absolute top-0 right-0 bg-black/50 text-white p-1 hover:bg-black/70"
                    >
                      <X size={12} />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isEmergencyAlert}
                    className={`p-3 rounded-full transition-colors flex-shrink-0 ${isEmergencyAlert ? 'text-slate-300 cursor-not-allowed bg-slate-100' : 'text-slate-500 hover:bg-slate-100'}`}
                    title="Upload Image"
                  >
                    <ImageIcon size={22} />
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleImageSelect} 
                      accept="image/*" 
                      className="hidden" 
                      disabled={isEmergencyAlert}
                    />
                  </button>

                  <div className="flex-1 relative">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      disabled={isEmergencyAlert}
                      placeholder={isEmergencyAlert ? currentTranslations.emergencyPlaceholder : currentTranslations.placeholder}
                      className={`w-full p-3 pr-10 border rounded-2xl focus:outline-none resize-none max-h-32 text-sm md:text-base transition-colors ${
                        isEmergencyAlert 
                          ? 'bg-red-50 border-red-200 text-red-400 cursor-not-allowed placeholder-red-300' 
                          : 'bg-slate-50 border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                      }`}
                      rows={1}
                      style={{ minHeight: '46px' }}
                    />
                    <button 
                      onClick={handleVoiceInput}
                      disabled={isEmergencyAlert}
                      className={`absolute right-2 bottom-2 p-1.5 rounded-full transition-colors ${
                        isListening 
                          ? 'bg-red-100 text-red-500 animate-pulse' 
                          : isEmergencyAlert 
                            ? 'text-slate-300 cursor-not-allowed'
                            : 'text-slate-400 hover:text-blue-500'
                      }`}
                    >
                      <Mic size={18} />
                    </button>
                  </div>

                  <button 
                    onClick={handleSendMessage}
                    disabled={(!input.trim() && !selectedImage) || loading || isEmergencyAlert}
                    className={`p-3 rounded-full shadow-md transition-all active:scale-95 flex-shrink-0 ${
                      isEmergencyAlert 
                        ? 'bg-slate-300 text-white cursor-not-allowed opacity-70' 
                        : 'bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed'
                    }`}
                  >
                    <Send size={20} />
                  </button>
                </div>

                <div className="flex justify-between items-center px-1">
                   <button 
                      onClick={() => setShowSettings(true)}
                      className="text-[10px] text-slate-400 hover:text-blue-600 transition-colors flex items-center gap-1"
                   >
                      {isDemoMode ? (
                         <>🔑 Demo Mode: Using rate-limited key. <span className="underline">Use Your Own Key</span></>
                      ) : (
                         <>🔑 Using your API key. <span className="underline">Change Key</span></>
                      )}
                   </button>
                   {!report && messages.length > 2 && !loading && !isEmergencyAlert && !analyzingReport && (
                     <button 
                       onClick={handleGenerateReport}
                       className="text-xs font-medium text-blue-600 hover:bg-blue-50 px-3 py-1.5 rounded-full border border-blue-200 transition-colors"
                     >
                       {currentTranslations.generateReport}
                     </button>
                   )}
                </div>
             </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;