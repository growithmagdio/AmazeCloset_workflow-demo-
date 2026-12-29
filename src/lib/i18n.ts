import { useD } from './store'
import type { Lang } from './types'

/** English text is the key. Add a language by adding a column. Hindi and Tamil need a native review before launch. */
const T: Record<string, [hi: string, ta: string]> = {
  'Rent an Outfit': ['पोशाक किराए पर लें', 'ஆடையை வாடகைக்கு எடுக்க'], 'Buy an Outfit': ['पोशाक खरीदें', 'ஆடையை வாங்க'], 'Find My Look': ['मेरा लुक खोजें', 'என் தோற்றத்தைத் தேடு'],
  Rent: ['किराया', 'வாடகை'], Buy: ['खरीदें', 'வாங்க'], Home: ['होम', 'முகப்பு'], Bag: ['बैग', 'பை'], Orders: ['ऑर्डर', 'ஆர்டர்கள்'], Occasions: ['अवसर', 'நிகழ்வுகள்'], 'All collections': ['सभी संग्रह', 'அனைத்து தொகுப்புகள்'],
  'Fitting and styling': ['फिटिंग और स्टाइलिंग', 'ஃபிட்டிங் மற்றும் ஸ்டைலிங்'], 'B2B partners': ['बी2बी पार्टनर', 'பி2பி கூட்டாளர்கள்'], Support: ['सहायता', 'உதவி'], Account: ['खाता', 'கணக்கு'], Wishlist: ['पसंदीदा', 'விருப்பப்பட்டியல்'], Menu: ['मेनू', 'மெனு'],
  'Every occasion deserves a masterpiece.': ['हर अवसर एक उत्कृष्ट कृति का हक़दार है।', 'ஒவ்வொரு நிகழ்வும் ஒரு தலைசிறந்த படைப்புக்கு உரியது.'],
  'Rent a designer outfit for your date, or buy one to keep. Fittings, delivery and garment care are looked after for you.': ['अपनी तारीख के लिए डिज़ाइनर पोशाक किराए पर लें, या हमेशा के लिए खरीदें। फिटिंग, डिलीवरी और देखभाल हमारी ज़िम्मेदारी है।', 'உங்கள் நாளுக்கு ஒரு டிசைனர் ஆடையை வாடகைக்கு எடுங்கள், அல்லது வாங்கி வைத்துக்கொள்ளுங்கள். ஃபிட்டிங், டெலிவரி, பராமரிப்பு எங்கள் பொறுப்பு.'],
  'Explore all collections': ['सभी संग्रह देखें', 'அனைத்து தொகுப்புகளையும் காண்க'], 'Book a fitting': ['फिटिंग बुक करें', 'ஃபிட்டிங் பதிவு செய்க'], 'Talk to a stylist': ['स्टाइलिस्ट से बात करें', 'ஸ்டைலிஸ்டுடன் பேசுங்கள்'], 'B2B partnerships': ['बी2बी साझेदारी', 'பி2பி கூட்டாண்மை'],
  'Shop by occasion': ['अवसर के अनुसार', 'நிகழ்வு வாரியாக'], 'Shop by who it is for': ['किसके लिए', 'யாருக்காக'], 'Rent it for the day, or keep it for good': ['एक दिन के लिए किराए पर, या हमेशा के लिए', 'ஒரு நாளுக்கு வாடகை, அல்லது என்றும் உங்களுடையது'],
  'Reserve This Look': ['यह लुक आरक्षित करें', 'இந்த தோற்றத்தை முன்பதிவு செய்க'], 'Add to Rental Bag': ['किराया बैग में जोड़ें', 'வாடகைப் பையில் சேர்'], 'Book a Fitting': ['फिटिंग बुक करें', 'ஃபிட்டிங் பதிவு'], 'Ask a Stylist': ['स्टाइलिस्ट से पूछें', 'ஸ்டைலிஸ்டிடம் கேளுங்கள்'], 'Buy Now': ['अभी खरीदें', 'இப்போது வாங்கு'], 'Add to Bag': ['बैग में जोड़ें', 'பையில் சேர்'],
  'Event date': ['कार्यक्रम की तारीख', 'நிகழ்வு தேதி'], Size: ['साइज़', 'அளவு'], 'Size guide': ['साइज़ गाइड', 'அளவு வழிகாட்டி'], 'Rental duration': ['किराया अवधि', 'வாடகை காலம்'], 'Refundable deposit': ['वापसी योग्य जमा', 'திரும்பப்பெறும் வைப்புத்தொகை'], 'Rental charge': ['किराया शुल्क', 'வாடகைக் கட்டணம்'], 'Total payable': ['कुल देय', 'மொத்தம் செலுத்த வேண்டியது'], Delivery: ['डिलीवरी', 'டெலிவரி'], Quantity: ['मात्रा', 'எண்ணிக்கை'],
  'Your bag': ['आपका बैग', 'உங்கள் பை'], 'Items to rent': ['किराए की वस्तुएं', 'வாடகைப் பொருட்கள்'], 'Items to buy': ['खरीद की वस्तुएं', 'வாங்கும் பொருட்கள்'], Checkout: ['चेकआउट', 'செக்அவுட்'], 'Continue to payment': ['भुगतान पर जाएं', 'பணம் செலுத்த தொடரவும்'], 'Check availability': ['उपलब्धता देखें', 'கிடைப்பதைச் சரிபார்'],
  Wedding: ['शादी', 'திருமணம்'], Reception: ['रिसेप्शन', 'வரவேற்பு'], Engagement: ['सगाई', 'நிச்சயதார்த்தம்'], Sangeet: ['संगीत', 'சங்கீத்'], Mehendi: ['मेहंदी', 'மெஹந்தி'], Haldi: ['हल्दी', 'ஹல்தி'], 'Pre-wedding shoot': ['प्री-वेडिंग शूट', 'திருமணத்திற்கு முந்தைய படப்பிடிப்பு'], Cocktail: ['कॉकटेल', 'காக்டெய்ல்'], 'Festive celebration': ['त्योहार', 'பண்டிகை கொண்டாட்டம்'], 'Corporate & special': ['कॉर्पोरेट और विशेष', 'கார்ப்பரேட் மற்றும் சிறப்பு'],
  Bridal: ['दुल्हन', 'மணப்பெண்'], Groom: ['दूल्हा', 'மணமகன்'], Womenswear: ['महिलाओं के लिए', 'பெண்கள் ஆடை'], Menswear: ['पुरुषों के लिए', 'ஆண்கள் ஆடை'], 'Wedding guests': ['शादी के मेहमान', 'திருமண விருந்தினர்கள்'],
  'Track my rental': ['मेरा किराया ट्रैक करें', 'என் வாடகையைக் கண்காணி'], 'Contact concierge': ['कॉन्सिएर्ज से संपर्क', 'உதவியாளரைத் தொடர்புகொள்ள'], 'My rentals': ['मेरे किराए', 'என் வாடகைகள்'], 'My orders': ['मेरे ऑर्डर', 'என் ஆர்டர்கள்'],
}
export const LANGS: { id: Lang; label: string }[] = [{ id: 'en', label: 'English' }, { id: 'hi', label: 'हिन्दी' }, { id: 'ta', label: 'தமிழ்' }]
export const translate = (lang: Lang, s: string) => (lang === 'en' ? s : T[s]?.[lang === 'hi' ? 0 : 1] ?? s)
export const useT = () => { const { lang } = useD(); return (s: string) => translate(lang, s) }
