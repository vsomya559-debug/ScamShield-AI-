import type { CountryOption, GlobalHotspot, LanguageCode, ScannerMode } from '../types.ts';

export const COUNTRY_OPTIONS: CountryOption[] = [
  { iso: 'US', name: 'United States', dialCode: '+1', sampleLength: 10 },
  { iso: 'IN', name: 'India', dialCode: '+91', sampleLength: 10 },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', sampleLength: 10 },
  { iso: 'CA', name: 'Canada', dialCode: '+1', sampleLength: 10 },
  { iso: 'AU', name: 'Australia', dialCode: '+61', sampleLength: 9 },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', sampleLength: 9 },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', sampleLength: 8 },
  { iso: 'DE', name: 'Germany', dialCode: '+49', sampleLength: 11 },
  { iso: 'FR', name: 'France', dialCode: '+33', sampleLength: 9 },
  { iso: 'ES', name: 'Spain', dialCode: '+34', sampleLength: 9 },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', sampleLength: 10 },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', sampleLength: 10 },
  { iso: 'BR', name: 'Brazil', dialCode: '+55', sampleLength: 11 },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', sampleLength: 9 },
  { iso: 'JP', name: 'Japan', dialCode: '+81', sampleLength: 10 },
  { iso: 'CN', name: 'China', dialCode: '+86', sampleLength: 11 },
];

export const BASE_GLOBAL_HOTSPOTS: GlobalHotspot[] = [
  {
    id: 'hs-jamtara',
    country: 'India',
    city: 'Jamtara / Delhi NCR',
    lat: 23.96,
    lng: 86.8,
    riskLevel: 'Critical',
    riskScore: 91,
    primaryThreats: ['KYC & OTP Vishing', 'UPI Refund Fraud', 'Fake Bank Support'],
    reportedCases30d: 4820,
    advisory: 'High volume of impersonation calls claiming bank KYC suspension or electricity disconnection.',
  },
  {
    id: 'hs-lagos',
    country: 'Nigeria',
    city: 'Lagos',
    lat: 6.52,
    lng: 3.37,
    riskLevel: 'Critical',
    riskScore: 89,
    primaryThreats: ['Business Email Compromise', 'Romance & Advance-Fee Scams'],
    reportedCases30d: 3940,
    advisory: 'Elevated BEC invoice-redirect attacks and social media impersonation schemes.',
  },
  {
    id: 'hs-manila',
    country: 'Philippines',
    city: 'Manila',
    lat: 14.59,
    lng: 120.98,
    riskLevel: 'Critical',
    riskScore: 87,
    primaryThreats: ['Crypto Pig-Butchering', 'Fake Job Offers', 'SMS Smishing'],
    reportedCases30d: 3610,
    advisory: 'Organized cross-border messaging operations targeting global users via WhatsApp & Telegram.',
  },
  {
    id: 'hs-phnom-penh',
    country: 'Cambodia',
    city: 'Phnom Penh',
    lat: 11.55,
    lng: 104.92,
    riskLevel: 'Critical',
    riskScore: 93,
    primaryThreats: ['Investment / Crypto Fraud', 'Task & Pig-Butchering Scams'],
    reportedCases30d: 4290,
    advisory: 'Major hub for long-con cryptocurrency investment platforms and fake remote-work task traps.',
  },
  {
    id: 'hs-moscow',
    country: 'Russia',
    city: 'Moscow',
    lat: 55.75,
    lng: 37.61,
    riskLevel: 'High',
    riskScore: 84,
    primaryThreats: ['Credential Stealing', 'Phishing Kits', 'Ransomware'],
    reportedCases30d: 2980,
    advisory: 'Frequent origin of automated credential-stuffing and lookalike banking infrastructure.',
  },
  {
    id: 'hs-nyc',
    country: 'United States',
    city: 'New York',
    lat: 40.71,
    lng: -74.0,
    riskLevel: 'High',
    riskScore: 76,
    primaryThreats: ['Toll/USPS Smishing', 'Tech Support Fraud', 'Wire Fraud'],
    reportedCases30d: 3450,
    advisory: 'Heavy targeting of retail consumers via delivery-fee SMS links and spoofed toll notices.',
  },
  {
    id: 'hs-london',
    country: 'United Kingdom',
    city: 'London',
    lat: 51.5,
    lng: -0.12,
    riskLevel: 'High',
    riskScore: 74,
    primaryThreats: ['Authorised Push Payment Fraud', 'HMRC Impersonation'],
    reportedCases30d: 2640,
    advisory: 'High incidence of urgent bank-transfer scams impersonating fraud departments.',
  },
  {
    id: 'hs-sao-paulo',
    country: 'Brazil',
    city: 'São Paulo',
    lat: -23.55,
    lng: -46.63,
    riskLevel: 'High',
    riskScore: 79,
    primaryThreats: ['Pix Instant Payment Scams', 'WhatsApp Cloning'],
    reportedCases30d: 3120,
    advisory: 'Frequent WhatsApp account takeover requests asking contacts for emergency Pix transfers.',
  },
  {
    id: 'hs-bucharest',
    country: 'Romania',
    city: 'Bucharest',
    lat: 44.42,
    lng: 26.1,
    riskLevel: 'Elevated',
    riskScore: 68,
    primaryThreats: ['Auction & Escrow Phishing', 'Marketplace Fraud'],
    reportedCases30d: 1490,
    advisory: 'Fake escrow payment links circulating on peer-to-peer vehicle and electronics marketplaces.',
  },
  {
    id: 'hs-dubai',
    country: 'United Arab Emirates',
    city: 'Dubai',
    lat: 25.2,
    lng: 55.27,
    riskLevel: 'Elevated',
    riskScore: 65,
    primaryThreats: ['Fake Police/Visa Calls', 'Crypto Signal Groups'],
    reportedCases30d: 1320,
    advisory: 'Spoofed calls impersonating immigration or telecom authorities demanding immediate card verification.',
  },
  {
    id: 'hs-jakarta',
    country: 'Indonesia',
    city: 'Jakarta',
    lat: -6.2,
    lng: 106.84,
    riskLevel: 'High',
    riskScore: 77,
    primaryThreats: ['APK Malware Links', 'Fake Wedding/Courier Invites'],
    reportedCases30d: 2510,
    advisory: 'Malicious Android .apk files disguised as parcel receipts sent over WhatsApp.',
  },
];

export interface SampleScenario {
  id: string;
  mode: ScannerMode;
  label: string;
  isRisky: boolean;
  payload: Record<string, string>;
}

export const SAMPLE_SCENARIOS: SampleScenario[] = [
  {
    id: 'sc-sms-scam',
    mode: 'message',
    label: 'Urgent Bank KYC + OTP Scam SMS',
    isRisky: true,
    payload: {
      channel: 'SMS',
      content:
        'URGENT ALERT: Your National Bank account will be SUSPENDED in 2 hours due to expired KYC! Update immediately at http://natbank-kyc-verify.xyz/auth and share the 6-digit OTP sent to your phone to avoid permanent freeze.',
    },
  },
  {
    id: 'sc-msg-safe',
    mode: 'message',
    label: 'Legitimate Appointment Reminder',
    isRisky: false,
    payload: {
      channel: 'SMS',
      content:
        'Hi! This is a reminder from City Dental Clinic for your routine checkup tomorrow at 10:30 AM. Reply YES to confirm or call our front desk number listed on citydental.example if you need to reschedule.',
    },
  },
  {
    id: 'sc-url-phish',
    mode: 'url',
    label: 'Lookalike PayPal Credential Phish URL',
    isRisky: true,
    payload: {
      url: 'http://paypal-secure-resolution-center.login-verify.xyz/signin?token=8812',
    },
  },
  {
    id: 'sc-url-safe',
    mode: 'url',
    label: 'Official Google Security Portal',
    isRisky: false,
    payload: {
      url: 'https://myaccount.google.com/security',
    },
  },
  {
    id: 'sc-phone-scam',
    mode: 'phone',
    label: 'Suspicious VoIP Refund Call',
    isRisky: true,
    payload: {
      countryIso: 'US',
      dialCode: '+1',
      countryName: 'United States',
      phoneNumber: '8005550199',
      callerContext:
        'Caller claimed to be from Amazon Fraud Dept saying a $1,299 laptop was ordered and asked me to install AnyDesk to cancel and receive a refund.',
    },
  },
  {
    id: 'sc-pay-fraud',
    mode: 'payment',
    label: 'Prize Fee UPI Scam Transfer',
    isRisky: true,
    payload: {
      receiverAccount: 'reward.claim99@oksbi',
      receiverName: 'Official Lottery Processing Desk',
      amount: '450',
      currency: 'USD',
      purpose: 'Urgent refundable verification fee to unlock $25,000 prize payout',
    },
  },
  {
    id: 'sc-email-phish',
    mode: 'email',
    label: 'Spoofed Google Sign-In Trap',
    isRisky: true,
    payload: {
      emailAddress: 'alex.miller@gmail.com',
      alertContent:
        'From: security-alert@google-account-support-desk.top\nSubject: CRITICAL: Unauthorized login from Moscow!\nYour Gmail was accessed 3 minutes ago. Click http://g00gle-verify-session.top/reset and enter your current password + backup codes within 15 minutes or your account will be deleted.',
    },
  },
];

export const SAFETY_TIPS_BY_LANG: Record<LanguageCode, { title: string; body: string }[]> = {
  en: [
    {
      title: 'Zero-OTP Rule',
      body: 'No legitimate bank, courier, government agency, or support agent will ever ask you to read back a 6-digit OTP or PIN.',
    },
    {
      title: 'Inspect Domain Roots Right-to-Left',
      body: 'In "paypal.login-verify.xyz", the real owner is "login-verify.xyz", not PayPal. Always read the domain right before the first single slash.',
    },
    {
      title: 'Pause on Artificial Urgency',
      body: 'Scammers manufacture 15-minute deadlines ("account suspended", "arrest warrant") to bypass your rational verification instincts.',
    },
    {
      title: 'Never Install Remote Screen Apps for Support',
      body: 'Requests to install AnyDesk, TeamViewer, or unknown .apk files during an inbound call are almost always financial takeover attempts.',
    },
    {
      title: 'Verify Payments via Independent Channels',
      body: 'If a friend or vendor asks for money or changes bank details suddenly, call them back on a previously saved number.',
    },
  ],
  hi: [
    {
      title: 'OTP कभी साझा न करें',
      body: 'कोई भी असली बैंक, कूरियर या सरकारी अधिकारी कभी भी आपका 6-अंकीय OTP या UPI PIN नहीं मांगता।',
    },
    {
      title: 'असली डोमेन ध्यान से पढ़ें',
      body: '"bank.verify-secure.xyz" में असली वेबसाइट "verify-secure.xyz" है, बैंक नहीं। क्लिक करने से पहले मुख्य डोमेन देखें।',
    },
    {
      title: 'जल्दबाज़ी के दबाव में न आएं',
      body: 'ठग 2 घंटे में खाता बंद होने या गिरफ्तारी का डर दिखाकर आपको बिना सोचे निर्णय लेने के लिए मजबूर करते हैं।',
    },
    {
      title: 'रिमोट स्क्रीन ऐप इंस्टॉल न करें',
      body: 'अनजान कॉल पर AnyDesk, TeamViewer या .apk फ़ाइल डाउनलोड करने को कहा जाए तो तुरंत कॉल काट दें।',
    },
    {
      title: 'भुगतान से पहले अलग नंबर से पुष्टि करें',
      body: 'यदि कोई मित्र या विक्रेता अचानक नए खाते में पैसे मांगे तो पुराने सहेजे गए नंबर पर कॉल करके पुष्टि करें।',
    },
  ],
  es: [
    {
      title: 'Regla Cero OTP',
      body: 'Ningún banco, mensajería o entidad oficial te pedirá jamás que compartas códigos OTP o contraseñas por teléfono o chat.',
    },
    {
      title: 'Lee el Dominio Real',
      body: 'En "paypal.login-verify.xyz", el dominio real es "login-verify.xyz". Verifica siempre la raíz antes de hacer clic.',
    },
    {
      title: 'Desconfía de la Urgencia Extrema',
      body: 'Los estafadores crean amenazas de suspensión inmediata para evitar que pienses con calma.',
    },
    {
      title: 'No Instales Apps de Acceso Remoto',
      body: 'Nunca instales AnyDesk ni archivos .apk desconocidos a pedido de una llamada entrante.',
    },
    {
      title: 'Confirma Pagos por Otro Canal',
      body: 'Si alguien cambia repentinamente su cuenta bancaria, llámalo directamente a su número conocido antes de transferir.',
    },
  ],
  fr: [
    {
      title: 'Règle Zéro OTP',
      body: 'Aucune banque ni aucun service officiel ne vous demandera jamais votre code SMS OTP ou votre mot de passe.',
    },
    {
      title: 'Vérifiez le Domaine Principal',
      body: 'Dans "paypal.login-verify.xyz", le vrai propriétaire est "login-verify.xyz", pas PayPal.',
    },
    {
      title: 'Méfiez-vous de l’Urgence Artificielle',
      body: 'Les fraudeurs imposent des délais très courts pour empêcher toute vérification.',
    },
    {
      title: 'Refusez les Outils d’Accès à Distance',
      body: 'N’installez jamais AnyDesk ou un fichier .apk inconnu lors d’un appel entrant.',
    },
    {
      title: 'Confirmez Tout Changement de RIB',
      body: 'Appelez votre contact sur son numéro habituel avant d’effectuer un virement inhabituel.',
    },
  ],
  ar: [
    {
      title: 'لا تشارك رمز التحقق OTP أبداً',
      body: 'لن يطلب منك أي بنك أو جهة رسمية مشاركة رمز OTP أو كلمة المرور عبر الهاتف أو الرسائل.',
    },
    {
      title: 'تحقق من النطاق الحقيقي للرابط',
      body: 'في رابط مثل "bank.verify-login.xyz"، النطاق الفعلي هو "verify-login.xyz" وليس البنك.',
    },
    {
      title: 'توقف عند الشعور بالاستعجال المصطنع',
      body: 'يستخدم المحتالون التهديد بإيقاف الحساب فوراً لمنعك من التحقق بهدوء.',
    },
    {
      title: 'لا تثبت تطبيقات التحكم عن بُعد',
      body: 'ارفض دائماً تثبيت برامج مثل AnyDesk أو ملفات APK غير معروفة أثناء المكالمات الواردة.',
    },
    {
      title: 'تأكد من المدفوعات عبر قناة مستقلة',
      body: 'اتصل بالمستلم على رقمه المحفوظ مسبقاً قبل إرسال أي أموال غير قابلة للاسترداد.',
    },
  ],
  zh: [
    {
      title: '绝不泄露验证码',
      body: '任何正规银行、快递或政府机构都不会向您索要短信 OTP 验证码或银行卡密码。',
    },
    {
      title: '核对真实主域名',
      body: '在“paypal.login-verify.xyz”中，真正的所有者是“login-verify.xyz”，而非 PayPal。',
    },
    {
      title: '警惕制造恐慌的倒计时',
      body: '骗子常以“账户即将冻结”或“涉嫌违法”施压，迫使您在慌乱中转账或点击链接。',
    },
    {
      title: '切勿安装陌生远程控制软件',
      body: '接到自称客服的来电并要求下载屏幕共享软件或 .apk 安装包时，请立即挂断。',
    },
    {
      title: '转账前通过官方渠道二次核实',
      body: '遇到熟人或商家临时变更收款账户，务必通过原本保存的电话号码当面或通话确认。',
    },
  ],
};
