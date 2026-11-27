import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Community suspicious call tracker (in-memory counter augmented by phone analysis)
const suspiciousCallRegistry = new Map<string, number>([
  ['+18005550199', 142],
  ['+919876543210', 87],
  ['+447700900077', 53],
  ['+2348012345678', 219],
]);

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी)',
  es: 'Spanish (Español)',
  fr: 'French (Français)',
  ar: 'Arabic (العربية)',
  zh: 'Simplified Chinese (简体中文)',
};

function getLanguageName(code?: string): string {
  return LANGUAGE_NAMES[code || 'en'] || 'English';
}

function clampScore(value: unknown): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function deriveClassification(score: number): 'Safe' | 'Suspicious' | 'High Risk' {
  if (score >= 70) return 'High Risk';
  if (score >= 35) return 'Suspicious';
  return 'Safe';
}

const scamAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    riskScore: {
      type: Type.INTEGER,
      description: 'Overall fraud/scam risk score from 0 to 100.',
    },
    spamLikelihood: {
      type: Type.INTEGER,
      description: 'Likelihood from 0 to 100 that the message/item is unsolicited spam.',
    },
    classification: {
      type: Type.STRING,
      description: 'Must be exactly one of: Safe, Suspicious, High Risk',
    },
    summary: {
      type: Type.STRING,
      description:
        'Plain-language explanation of why the AI assigned this risk level, social engineering tactics used, and honest uncertainty.',
    },
    warningSigns: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Concrete suspicious patterns or warning signs detected.',
    },
    socialEngineeringTechniques: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Named psychological or social engineering tactics found.',
    },
    recommendations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Clear, actionable safety steps for the user.',
    },
    scamDna: {
      type: Type.OBJECT,
      properties: {
        urgencyFear: { type: Type.INTEGER },
        impersonation: { type: Type.INTEGER },
        financialPressure: { type: Type.INTEGER },
        credentialStealing: { type: Type.INTEGER },
        rewardBait: { type: Type.INTEGER },
        manipulation: { type: Type.INTEGER },
      },
      required: [
        'urgencyFear',
        'impersonation',
        'financialPressure',
        'credentialStealing',
        'rewardBait',
        'manipulation',
      ],
    },
    uncertaintyNote: {
      type: Type.STRING,
      description:
        'A transparent reminder about verification limits and why no automated scan guarantees 100% safety.',
    },
  },
  required: [
    'riskScore',
    'spamLikelihood',
    'classification',
    'summary',
    'warningSigns',
    'socialEngineeringTechniques',
    'recommendations',
    'scamDna',
    'uncertaintyNote',
  ],
};

function sanitizeScamDna(raw: Record<string, unknown> | undefined) {
  return {
    urgencyFear: clampScore(raw?.urgencyFear),
    impersonation: clampScore(raw?.impersonation),
    financialPressure: clampScore(raw?.financialPressure),
    credentialStealing: clampScore(raw?.credentialStealing),
    rewardBait: clampScore(raw?.rewardBait),
    manipulation: clampScore(raw?.manipulation),
  };
}

function inspectUrlStructure(rawUrl: string): {
  normalizedUrl: string;
  domain: string;
  protocol: string;
  flags: string[];
  heuristicBoost: number;
} {
  let candidate = rawUrl.trim();
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  const flags: string[] = [];
  let heuristicBoost = 0;

  try {
    const parsed = new URL(candidate);
    const hostname = parsed.hostname.toLowerCase();
    const protocol = parsed.protocol.replace(':', '').toUpperCase();

    if (parsed.protocol === 'http:') {
      flags.push('Unencrypted HTTP connection (no TLS)');
      heuristicBoost += 15;
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      flags.push('Raw IP address used instead of a registered domain');
      heuristicBoost += 35;
    }
    if (parsed.username || parsed.password || rawUrl.includes('@')) {
      flags.push('Contains "@" symbol / embedded credential redirect trick');
      heuristicBoost += 40;
    }
    if (hostname.includes('xn--')) {
      flags.push('Punycode / internationalized domain homograph indicator (xn--)');
      heuristicBoost += 30;
    }
    const labels = hostname.split('.');
    if (labels.length >= 4) {
      flags.push(`Excessive subdomain depth (${labels.length} levels)`);
      heuristicBoost += 18;
    }
    const suspiciousTlds = ['.xyz', '.top', '.club', '.click', '.tk', '.ml', '.gq', '.cf', '.icu', '.vip'];
    if (suspiciousTlds.some((tld) => hostname.endsWith(tld))) {
      flags.push('Uses a high-abuse or low-cost TLD frequently seen in phishing');
      heuristicBoost += 22;
    }
    const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'rb.gy', 'is.gd', 'ow.ly', 'cutt.ly'];
    if (shorteners.includes(hostname)) {
      flags.push('Shortened URL hides final destination domain');
      heuristicBoost += 25;
    }
    const sensitiveTerms = ['login', 'verify', 'kyc', 'update', 'secure', 'wallet', 'bank', 'signin', 'account', 'otp'];
    const matchedTerms = sensitiveTerms.filter((t) => hostname.includes(t) || parsed.pathname.toLowerCase().includes(t));
    if (matchedTerms.length >= 2) {
      flags.push(`Multiple credential-harvesting path/domain terms (${matchedTerms.join(', ')})`);
      heuristicBoost += 20;
    }

    return {
      normalizedUrl: parsed.href,
      domain: hostname,
      protocol,
      flags,
      heuristicBoost,
    };
  } catch {
    return {
      normalizedUrl: rawUrl.trim(),
      domain: rawUrl.trim(),
      protocol: 'UNKNOWN',
      flags: ['Malformed URL syntax'],
      heuristicBoost: 30,
    };
  }
}

const app = express();
app.use(express.json({ limit: '12mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// A. SMS, WhatsApp & Email Message Scanner (+ Spam Detection)
app.post('/api/analyze/message', async (req, res) => {
  try {
    const { content, channel, language } = req.body as {
      content?: string;
      channel?: string;
      language?: string;
    };
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Please provide message text to analyze.' });
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this ${channel || 'SMS/Message'} content for fraud, phishing, social engineering, and spam.\n\nCONTENT:\n"""\n${content.trim().slice(0, 6000)}\n"""`,
      config: {
        systemInstruction: `You are ScamShield AI, an objective cybersecurity analyst. Analyze the actual meaning, context, and social engineering tactics of the submitted message rather than simple keyword matching.
Detect: urgency/panic, OTP/password/banking requests, fake bank or government impersonation, suspicious payment requests, unrealistic prizes/lotteries, spelling mistakes/unusual links, requests to install unknown apps (APKs/remote access tools), and unsolicited spam.
Rules:
- Explain findings in clear, simple language in ${targetLang}. All text fields (summary, warningSigns, socialEngineeringTechniques, recommendations, uncertaintyNote) MUST be written in ${targetLang}.
- classification must stay exactly one of the English enum tokens: "Safe", "Suspicious", or "High Risk".
- Never guarantee 100% safety even if safe; clearly communicate uncertainty.
- Never ask the user to share real OTPs, passwords, or financial details.
- Provide honest 0-100 scores for all 6 Scam DNA dimensions.`,
        responseMimeType: 'application/json',
        responseSchema: scamAnalysisSchema,
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const riskScore = clampScore(parsed.riskScore);
    const classification = deriveClassification(riskScore);

    return res.json({
      id: crypto.randomUUID(),
      mode: 'message',
      inputPreview: content.trim().slice(0, 120),
      classification,
      riskScore,
      spamLikelihood: clampScore(parsed.spamLikelihood),
      summary: parsed.summary || 'Analysis completed.',
      warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns : [],
      socialEngineeringTechniques: Array.isArray(parsed.socialEngineeringTechniques)
        ? parsed.socialEngineeringTechniques
        : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      scamDna: sanitizeScamDna(parsed.scamDna),
      uncertaintyNote:
        parsed.uncertaintyNote ||
        'Automated analysis highlights risk indicators and cannot guarantee 100% safety. Always verify through official channels.',
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    console.error('Message analysis error:', err);
    const message = err instanceof Error ? err.message : 'Failed to analyze message.';
    return res.status(500).json({ error: message });
  }
});

// B. URL & Website Scanner (Static structural + AI inspection; never opens/fetches target URL)
app.post('/api/analyze/url', async (req, res) => {
  try {
    const { url, language } = req.body as { url?: string; language?: string };
    if (!url || !url.trim()) {
      return res.status(400).json({ error: 'Please enter a website URL to inspect.' });
    }

    const structure = inspectUrlStructure(url);
    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Inspect this website URL safely WITHOUT visiting it. Analyze domain spelling, brand impersonation/typosquatting, suspicious TLDs, subdomain deception, URL structure, and phishing likelihood.

Submitted URL: ${url.trim()}
Parsed Domain: ${structure.domain}
Protocol: ${structure.protocol}
Structural Signals Detected: ${structure.flags.length ? structure.flags.join('; ') : 'None'}`,
      config: {
        systemInstruction: `You are ScamShield AI, an expert URL & phishing analyst. Never tell the user to open a suspicious link.
Write all human-readable fields (summary, warningSigns, socialEngineeringTechniques, recommendations, uncertaintyNote) in ${targetLang}.
Keep classification strictly one of "Safe", "Suspicious", or "High Risk".
Communicate uncertainty honestly (static URL inspection cannot inspect live server content or hidden redirects).`,
        responseMimeType: 'application/json',
        responseSchema: scamAnalysisSchema,
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const riskScore = clampScore(parsed.riskScore);
    const classification = deriveClassification(riskScore);

    return res.json({
      id: crypto.randomUUID(),
      mode: 'url',
      inputPreview: url.trim().slice(0, 120),
      classification,
      riskScore,
      spamLikelihood: clampScore(parsed.spamLikelihood),
      summary: parsed.summary || 'URL inspection completed.',
      warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns : structure.flags,
      socialEngineeringTechniques: Array.isArray(parsed.socialEngineeringTechniques)
        ? parsed.socialEngineeringTechniques
        : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      scamDna: sanitizeScamDna(parsed.scamDna),
      uncertaintyNote:
        parsed.uncertaintyNote ||
        'Static URL inspection evaluates domain structure and known phishing patterns without opening the webpage.',
      timestamp: new Date().toISOString(),
      metadata: {
        domain: structure.domain,
        protocol: structure.protocol,
        structuralFlags: structure.flags,
      },
    });
  } catch (err: unknown) {
    console.error('URL analysis error:', err);
    const message = err instanceof Error ? err.message : 'Failed to analyze URL.';
    return res.status(500).json({ error: message });
  }
});

// D. Phone Number & Caller Intelligence
app.post('/api/analyze/phone', async (req, res) => {
  try {
    const {
      countryName,
      countryIso,
      dialCode,
      phoneNumber,
      callerContext,
      language,
    } = req.body as {
      countryName?: string;
      countryIso?: string;
      dialCode?: string;
      phoneNumber?: string;
      callerContext?: string;
      language?: string;
    };

    const digitsOnly = (phoneNumber || '').replace(/[^\d]/g, '');
    if (digitsOnly.length < 5 || digitsOnly.length > 15) {
      return res.status(400).json({ error: 'Please enter a valid phone number (5 to 15 digits).' });
    }

    const cleanDial = dialCode || '+1';
    const fullNumber = `${cleanDial}${digitsOnly}`;

    const prevCount = suspiciousCallRegistry.get(fullNumber) || 0;
    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const phoneSchema = {
      type: Type.OBJECT,
      properties: {
        ...scamAnalysisSchema.properties,
        carrierOrNetwork: {
          type: Type.STRING,
          description: 'Estimated telecom carrier category, line type (Mobile/VoIP/Toll-Free/Landline), and region.',
        },
        registeredEntityProfile: {
          type: Type.STRING,
          description:
            'Likely registered caller/organization profile or community alias based on numbering plan/context, clearly stating when private subscriber KYC is restricted.',
        },
        registeredOwnerNumber: {
          type: Type.STRING,
          description:
            'Formatted subscriber line / trunk identifier (mask private digits if unverified, or display official public helpline if known public entity).',
        },
        estimatedSuspiciousCalls: {
          type: Type.INTEGER,
          description:
            'Estimated cumulative suspicious call reports based on risk profile (0 if safe, higher if toll-free/VoIP scam pattern).',
        },
      },
      required: [
        ...scamAnalysisSchema.required,
        'carrierOrNetwork',
        'registeredEntityProfile',
        'registeredOwnerNumber',
        'estimatedSuspiciousCalls',
      ],
    };

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this suspected phone number for scam/spam risk and telecom numbering intelligence.
Country: ${countryName || 'Unknown'} (${countryIso || 'N/A'})
Dial Code: ${cleanDial}
Full Phone Number: ${fullNumber}
User Context / What the caller said or texted: ${callerContext?.trim() || 'No additional call context provided'}
Local Registry Prior Reports: ${prevCount}`,
      config: {
        systemInstruction: `You are ScamShield AI Caller Intelligence.
Analyze the phone number's country, numbering prefix, line type (e.g., VoIP, toll-free, mobile range), and any caller behavior context provided.
CRITICAL HONESTY RULE: Private personal subscriber names and private KYC records are protected by telecom laws and are NOT available without official carrier authorization. Never fabricate a specific private person's real-world full name as verified fact unless it is a well-known public institution's official helpline or clearly labeled as an unverified/community-reported caller alias or telecom carrier profile. Always explain this clearly in uncertaintyNote.
All text fields must be written in ${targetLang}. Keep classification strictly "Safe", "Suspicious", or "High Risk".`,
        responseMimeType: 'application/json',
        responseSchema: phoneSchema,
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const riskScore = clampScore(parsed.riskScore);
    const classification = deriveClassification(riskScore);

    const baseCalls = Math.max(
      prevCount,
      typeof parsed.estimatedSuspiciousCalls === 'number' ? Math.max(0, Math.round(parsed.estimatedSuspiciousCalls)) : 0
    );
    const totalCalls = classification === 'Safe' ? prevCount : Math.max(baseCalls, prevCount + 1);
    if (classification !== 'Safe') {
      suspiciousCallRegistry.set(fullNumber, totalCalls);
    }

    return res.json({
      id: crypto.randomUUID(),
      mode: 'phone',
      inputPreview: `${fullNumber} (${countryName || cleanDial})`,
      classification,
      riskScore,
      spamLikelihood: clampScore(parsed.spamLikelihood),
      summary: parsed.summary || 'Phone intelligence completed.',
      warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns : [],
      socialEngineeringTechniques: Array.isArray(parsed.socialEngineeringTechniques)
        ? parsed.socialEngineeringTechniques
        : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      scamDna: sanitizeScamDna(parsed.scamDna),
      uncertaintyNote:
        parsed.uncertaintyNote ||
        'Private individual subscriber identities are restricted by telecom privacy laws. Caller profiles combine numbering plan analysis, community reports, and context.',
      timestamp: new Date().toISOString(),
      metadata: {
        formattedNumber: fullNumber,
        countryName: countryName || 'Unknown',
        countryIso: countryIso || '',
        carrierOrNetwork: parsed.carrierOrNetwork || 'Standard Carrier Network',
        registeredEntityProfile:
          parsed.registeredEntityProfile || 'Unverified Subscriber (Private Telecom Record)',
        registeredOwnerNumber: parsed.registeredOwnerNumber || fullNumber,
        suspiciousCallsToDate: totalCalls,
      },
    });
  } catch (err: unknown) {
    console.error('Phone analysis error:', err);
    const message = err instanceof Error ? err.message : 'Failed to analyze phone number.';
    return res.status(500).json({ error: message });
  }
});

// E. Pre-Transaction Payment & Receiver Fraud Shield
app.post('/api/analyze/payment', async (req, res) => {
  try {
    const {
      receiverAccount,
      receiverName,
      amount,
      currency,
      purpose,
      language,
    } = req.body as {
      receiverAccount?: string;
      receiverName?: string;
      amount?: string;
      currency?: string;
      purpose?: string;
      language?: string;
    };

    if (!receiverAccount || !receiverAccount.trim()) {
      return res.status(400).json({ error: 'Please enter the receiver account, UPI ID, IBAN, or wallet address.' });
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Perform a pre-transaction fraud risk check before the user sends money.
Receiver Account / UPI / IBAN / Wallet: ${receiverAccount.trim()}
Stated Receiver Name: ${receiverName?.trim() || 'Not provided'}
Amount: ${amount || 'Not specified'} ${currency || 'USD'}
Payment Purpose / Note: ${purpose?.trim() || 'Not provided'}`,
      config: {
        systemInstruction: `You are ScamShield AI Financial Fraud Shield. Evaluate whether this payment transaction exhibits signs of fraud (e.g., mismatched payee name vs handle, scam handle patterns like "reward", "claim", "kyc", "verify", "refund", urgency/fee-advance scams, lottery tax, crypto doubling, impersonation).
Write all human-readable fields in ${targetLang}. Keep classification strictly "Safe", "Suspicious", or "High Risk".
Never guarantee 100% safety. Remind the user to confirm via an independent official channel before transferring irreversible funds.`,
        responseMimeType: 'application/json',
        responseSchema: scamAnalysisSchema,
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const riskScore = clampScore(parsed.riskScore);
    const classification = deriveClassification(riskScore);

    const paymentVerdict = classification === 'Safe' ? 'SECURED' : 'FRAUD ALERT';

    return res.json({
      id: crypto.randomUUID(),
      mode: 'payment',
      inputPreview: `${receiverAccount.trim()} · ${currency || 'USD'} ${amount || '0'}`,
      classification,
      riskScore,
      spamLikelihood: clampScore(parsed.spamLikelihood),
      summary: parsed.summary || 'Payment risk check completed.',
      warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns : [],
      socialEngineeringTechniques: Array.isArray(parsed.socialEngineeringTechniques)
        ? parsed.socialEngineeringTechniques
        : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      scamDna: sanitizeScamDna(parsed.scamDna),
      uncertaintyNote:
        parsed.uncertaintyNote ||
        'Pre-transaction screening analyzes account identifiers and payment context; always verify recipient identity independently before sending money.',
      timestamp: new Date().toISOString(),
      metadata: {
        paymentVerdict,
        receiverAccount: receiverAccount.trim(),
        receiverName: receiverName?.trim() || 'Unspecified',
        amount: amount || '0',
        currency: currency || 'USD',
      },
    });
  } catch (err: unknown) {
    console.error('Payment analysis error:', err);
    const message = err instanceof Error ? err.message : 'Failed to analyze payment.';
    return res.status(500).json({ error: message });
  }
});

// F. Email & Gmail Security Assurance Check (Privacy-First, No OAuth)
app.post('/api/analyze/email-security', async (req, res) => {
  try {
    const { emailAddress, alertContent, language } = req.body as {
      emailAddress?: string;
      alertContent?: string;
      language?: string;
    };

    if ((!emailAddress || !emailAddress.trim()) && (!alertContent || !alertContent.trim())) {
      return res.status(400).json({
        error: 'Please enter an email address or paste a security alert email to verify.',
      });
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Analyze this Gmail / email security check request without accessing private Google servers.
Email Address Checked: ${emailAddress?.trim() || 'Not specified'}
Pasted Security Alert / Login Notification / Suspicious Email Content:
"""
${alertContent?.trim().slice(0, 5000) || 'No alert email pasted; user wants to verify account login safety and best practices for their Gmail ID.'}
"""`,
      config: {
        systemInstruction: `You are ScamShield AI Account & Email Security Specialist.
1. If alertContent is provided, detect whether the security alert / login notice is genuine-looking or a phishing trap (spoofed sender domain, urgent password reset links, fake "unusual sign-in" buttons) and detect spam indicators.
2. If only emailAddress is provided, explain clearly that direct device login lists can only be viewed inside Google's official Security Console (myaccount.google.com/device-activity) for user privacy, check the email address format/domain for spoofing risks, and provide a concrete verification & 2FA checklist.
All human-readable text must be in ${targetLang}. Keep classification strictly "Safe", "Suspicious", or "High Risk".`,
        responseMimeType: 'application/json',
        responseSchema: scamAnalysisSchema,
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const riskScore = clampScore(parsed.riskScore);
    const classification = deriveClassification(riskScore);

    return res.json({
      id: crypto.randomUUID(),
      mode: 'email',
      inputPreview: emailAddress?.trim() || alertContent?.trim().slice(0, 90) || 'Email Security Check',
      classification,
      riskScore,
      spamLikelihood: clampScore(parsed.spamLikelihood),
      summary: parsed.summary || 'Email security check completed.',
      warningSigns: Array.isArray(parsed.warningSigns) ? parsed.warningSigns : [],
      socialEngineeringTechniques: Array.isArray(parsed.socialEngineeringTechniques)
        ? parsed.socialEngineeringTechniques
        : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      scamDna: sanitizeScamDna(parsed.scamDna),
      uncertaintyNote:
        parsed.uncertaintyNote ||
        'For your privacy, active Google session devices must be verified directly in your official Google Account Security Activity page.',
      timestamp: new Date().toISOString(),
      metadata: {
        checkedEmail: emailAddress?.trim() || '',
        loginRiskStatus:
          classification === 'High Risk'
            ? 'Phishing Alert'
            : classification === 'Suspicious'
              ? 'Review Recommended'
              : 'Verified Pattern',
      },
    });
  } catch (err: unknown) {
    console.error('Email security check error:', err);
    const message = err instanceof Error ? err.message : 'Failed to run email security check.';
    return res.status(500).json({ error: message });
  }
});

// H. AI Cybersecurity Assistant Chat
app.post('/api/assistant', async (req, res) => {
  try {
    const { message, history, language } = req.body as {
      message?: string;
      history?: { role: 'user' | 'assistant'; content: string }[];
      language?: string;
    };

    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Please enter a question for ScamShield AI.' });
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const formattedHistory = Array.isArray(history)
      ? history
          .slice(-8)
          .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
          .join('\n')
      : '';

    const prompt = formattedHistory
      ? `Previous conversation:\n${formattedHistory}\n\nLatest User Query:\n${message.trim()}`
      : message.trim();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction: `You are ScamShield AI – Your Digital Safety Guardian, an empathetic, sharp cybersecurity assistant helping everyday people recognize online scams, phishing, fake calls, suspicious payments, and account compromises.
Rules:
- Respond strictly in ${targetLang}.
- Keep explanations clear, practical, and jargon-free.
- Identify social engineering tactics when the user describes a situation.
- Never ask users for real OTPs, PINs, passwords, or bank credentials.
- Never guarantee 100% safety; communicate uncertainty clearly and advise verifying through official channels.`,
      },
    });

    return res.json({
      reply: (response.text || '').trim(),
    });
  } catch (err: unknown) {
    console.error('Assistant error:', err);
    const message = err instanceof Error ? err.message : 'Assistant request failed.';
    return res.status(500).json({ error: message });
  }
});

// Microphone Audio Transcription using gemini-3.5-transcribe
app.post('/api/transcribe', async (req, res) => {
  try {
    const { audioBase64, mimeType, language } = req.body as {
      audioBase64?: string;
      mimeType?: string;
      language?: string;
    };

    if (!audioBase64) {
      return res.status(400).json({ error: 'No audio recording provided.' });
    }

    const ai = getAiClient();
    const targetLang = getLanguageName(language);

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType || 'audio/webm',
              data: audioBase64,
            },
          },
          {
            text: `Transcribe this spoken cybersecurity question accurately. Primary expected language: ${targetLang}. Return only the clean transcription text.`,
          },
        ],
      },
    });

    return res.json({
      transcript: (response.text || '').trim(),
    });
  } catch (err: unknown) {
    console.error('Transcription error:', err);
    const message = err instanceof Error ? err.message : 'Failed to transcribe audio.';
    return res.status(500).json({ error: message });
  }
});

// Start Vite dev middleware or static production server
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamShield AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
