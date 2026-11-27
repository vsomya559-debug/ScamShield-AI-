export type ThreatClassification = 'Safe' | 'Suspicious' | 'High Risk';

export type LanguageCode = 'en' | 'hi' | 'es' | 'fr' | 'ar' | 'zh';

export type ScannerMode =
  | 'message'
  | 'url'
  | 'phone'
  | 'payment'
  | 'email';

export interface ScamDna {
  urgencyFear: number;
  impersonation: number;
  financialPressure: number;
  credentialStealing: number;
  rewardBait: number;
  manipulation: number;
}

export interface AnalysisResult {
  id: string;
  mode: ScannerMode;
  inputPreview: string;
  classification: ThreatClassification;
  riskScore: number;
  spamLikelihood?: number;
  summary: string;
  warningSigns: string[];
  socialEngineeringTechniques: string[];
  recommendations: string[];
  scamDna: ScamDna;
  uncertaintyNote: string;
  timestamp: string;
  metadata?: {
    // URL specific
    domain?: string;
    protocol?: string;
    structuralFlags?: string[];
    // Phone specific
    formattedNumber?: string;
    countryName?: string;
    countryIso?: string;
    carrierOrNetwork?: string;
    registeredEntityProfile?: string;
    registeredOwnerNumber?: string;
    suspiciousCallsToDate?: number;
    // Payment specific
    paymentVerdict?: 'SECURED' | 'FRAUD ALERT';
    receiverAccount?: string;
    receiverName?: string;
    amount?: string;
    currency?: string;
    // Email / Gmail specific
    checkedEmail?: string;
    loginRiskStatus?: 'Verified Pattern' | 'Review Recommended' | 'Phishing Alert';
    suspiciousIndicators?: string[];
  };
}

export interface ScanHistoryItem {
  id: string;
  mode: ScannerMode;
  inputPreview: string;
  classification: ThreatClassification;
  riskScore: number;
  timestamp: string;
  result: AnalysisResult;
}

export interface CountryOption {
  iso: string;
  name: string;
  dialCode: string;
  sampleLength: number;
}

export interface GlobalHotspot {
  id: string;
  country: string;
  city: string;
  lat: number;
  lng: number;
  riskLevel: 'Critical' | 'High' | 'Elevated';
  riskScore: number;
  primaryThreats: string[];
  reportedCases30d: number;
  advisory: string;
}

export interface GuardianAlert {
  id: string;
  targetNumber: string;
  subject: string;
  classification: ThreatClassification;
  riskScore: number;
  message: string;
  timestamp: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
