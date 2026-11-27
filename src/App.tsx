import { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Bot,
  CheckCircle2,
  Clock,
  CreditCard,
  Globe,
  History,
  Link2,
  MailCheck,
  MessageSquareWarning,
  Phone,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AiAssistantDrawer } from './components/AiAssistantDrawer.tsx';
import { AnalysisDashboard } from './components/AnalysisDashboard.tsx';
import { GlobalThreatMap } from './components/GlobalThreatMap.tsx';
import {
  BASE_GLOBAL_HOTSPOTS,
  COUNTRY_OPTIONS,
  SAFETY_TIPS_BY_LANG,
  SAMPLE_SCENARIOS,
} from './data/mockScenariosAndMap.ts';
import { LANGUAGE_OPTIONS, TRANSLATIONS } from './i18n/translations.ts';
import type {
  AnalysisResult,
  GuardianAlert,
  LanguageCode,
  ScanHistoryItem,
  ScannerMode,
} from './types.ts';

const HISTORY_STORAGE_KEY = 'scamshield_scan_history_v1';
const GUARDIAN_STORAGE_KEY = 'scamshield_linked_guardian_v1';
const HERO_SHIELD_IMAGE = '/src/assets/images/hero_cyber_shield_1795760872603.jpg';

export default function App() {
  const [language, setLanguage] = useState<LanguageCode>('en');
  const t = TRANSLATIONS[language];
  const langMeta = LANGUAGE_OPTIONS.find((l) => l.code === language) || LANGUAGE_OPTIONS[0];

  // Active Scanner Mode & Inputs
  const [mode, setMode] = useState<ScannerMode>('message');
  const [msgChannel, setMsgChannel] = useState<'SMS' | 'WhatsApp' | 'Email'>('SMS');
  const [msgContent, setMsgContent] = useState('');

  const [urlInput, setUrlInput] = useState('');

  const [phoneCountryIso, setPhoneCountryIso] = useState('US');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneContext, setPhoneContext] = useState('');

  const [payAccount, setPayAccount] = useState('');
  const [payName, setPayName] = useState('');
  const [payAmount, setPayAmount] = useState('');
  const [payCurrency, setPayCurrency] = useState('USD');
  const [payPurpose, setPayPurpose] = useState('');

  const [emailAddress, setEmailAddress] = useState('');
  const [emailAlertContent, setEmailAlertContent] = useState('');

  // Results, Loading, Errors
  const [activeResult, setActiveResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);

  // Scan History
  const [history, setHistory] = useState<ScanHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as ScanHistoryItem[]) : [];
    } catch {
      return [];
    }
  });

  // Linked Guardian Number & Real-time Alert Feed
  const [guardianCountryIso, setGuardianCountryIso] = useState('US');
  const [guardianInput, setGuardianInput] = useState('');
  const [linkedGuardian, setLinkedGuardian] = useState<string>(() => {
    try {
      return localStorage.getItem(GUARDIAN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [guardianAlerts, setGuardianAlerts] = useState<GuardianAlert[]>([]);
  const [toastAlert, setToastAlert] = useState<string | null>(null);

  // AI Assistant Drawer
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = langMeta.dir;
  }, [language, langMeta.dir]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history.slice(0, 25)));
    } catch {
      // Ignore storage quota issues
    }
  }, [history]);

  const allHotspots = BASE_GLOBAL_HOTSPOTS;

  // Dynamic Green / Red Theme State based on current result
  const threatTheme = useMemo(() => {
    if (!activeResult) return 'neutral';
    return activeResult.classification === 'Safe' ? 'safe' : 'threat';
  }, [activeResult]);

  const selectedPhoneCountry =
    COUNTRY_OPTIONS.find((c) => c.iso === phoneCountryIso) || COUNTRY_OPTIONS[0];

  const selectedGuardianCountry =
    COUNTRY_OPTIONS.find((c) => c.iso === guardianCountryIso) || COUNTRY_OPTIONS[0];

  const dispatchGuardianNotification = (res: AnalysisResult) => {
    if (!linkedGuardian || res.classification === 'Safe') return;

    const target =
      res.mode === 'phone' && res.metadata?.formattedNumber
        ? `${linkedGuardian} (re: ${res.metadata.formattedNumber})`
        : linkedGuardian;

    const alertEntry: GuardianAlert = {
      id: crypto.randomUUID(),
      targetNumber: target,
      subject: res.inputPreview,
      classification: res.classification,
      riskScore: res.riskScore,
      message: `${t.guardianNotifySent}: ${linkedGuardian} · ${res.classification} (${res.riskScore}/100)`,
      timestamp: new Date().toISOString(),
    };

    setGuardianAlerts((prev) => [alertEntry, ...prev].slice(0, 12));
    setToastAlert(alertEntry.message);
    setTimeout(() => setToastAlert(null), 5000);

    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        new Notification(`ScamShield AI · ${res.classification}`, {
          body: `${res.riskScore}/100 — ${res.inputPreview}`,
        });
      } catch {
        // Ignore notification errors inside sandboxed iframes
      }
    }
  };

  const handleLinkGuardian = () => {
    const digits = guardianInput.replace(/[^\d]/g, '');
    if (digits.length < 5) return;
    const formatted = `${selectedGuardianCountry.dialCode}${digits}`;
    setLinkedGuardian(formatted);
    try {
      localStorage.setItem(GUARDIAN_STORAGE_KEY, formatted);
    } catch {
      // ignore
    }
    setGuardianInput('');
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
  };

  const handleUnlinkGuardian = () => {
    setLinkedGuardian('');
    try {
      localStorage.removeItem(GUARDIAN_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const handleClearCurrent = () => {
    setActiveResult(null);
    setScanError(null);
    if (mode === 'message') setMsgContent('');
    if (mode === 'url') setUrlInput('');
    if (mode === 'phone') {
      setPhoneNumber('');
      setPhoneContext('');
    }
    if (mode === 'payment') {
      setPayAccount('');
      setPayName('');
      setPayAmount('');
      setPayPurpose('');
    }
    if (mode === 'email') {
      setEmailAddress('');
      setEmailAlertContent('');
    }
  };

  const runScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setScanError(null);
    setIsAnalyzing(true);

    try {
      let endpoint = '/api/analyze/message';
      let payload: Record<string, unknown> = { language };

      if (mode === 'message') {
        endpoint = '/api/analyze/message';
        payload = { content: msgContent, channel: msgChannel, language };
      } else if (mode === 'url') {
        endpoint = '/api/analyze/url';
        payload = { url: urlInput, language };
      } else if (mode === 'phone') {
        endpoint = '/api/analyze/phone';
        payload = {
          countryIso: selectedPhoneCountry.iso,
          countryName: selectedPhoneCountry.name,
          dialCode: selectedPhoneCountry.dialCode,
          phoneNumber,
          callerContext: phoneContext,
          language,
        };
      } else if (mode === 'payment') {
        endpoint = '/api/analyze/payment';
        payload = {
          receiverAccount: payAccount,
          receiverName: payName,
          amount: payAmount,
          currency: payCurrency,
          purpose: payPurpose,
          language,
        };
      } else if (mode === 'email') {
        endpoint = '/api/analyze/email-security';
        payload = {
          emailAddress,
          alertContent: emailAlertContent,
          language,
        };
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Analysis failed.');
      }

      const result = data as AnalysisResult;
      setActiveResult(result);
      setHistory((prev) => [
        {
          id: result.id,
          mode: result.mode,
          inputPreview: result.inputPreview,
          classification: result.classification,
          riskScore: result.riskScore,
          timestamp: result.timestamp,
          result,
        },
        ...prev.slice(0, 24),
      ]);
      dispatchGuardianNotification(result);
    } catch (err: unknown) {
      setScanError(err instanceof Error ? err.message : 'Scan failed.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applySampleScenario = (scenarioId: string) => {
    const sc = SAMPLE_SCENARIOS.find((s) => s.id === scenarioId);
    if (!sc) return;
    setMode(sc.mode);
    setActiveResult(null);
    setScanError(null);

    if (sc.mode === 'message') {
      setMsgChannel((sc.payload.channel as 'SMS' | 'WhatsApp' | 'Email') || 'SMS');
      setMsgContent(sc.payload.content || '');
    } else if (sc.mode === 'url') {
      setUrlInput(sc.payload.url || '');
    } else if (sc.mode === 'phone') {
      setPhoneCountryIso(sc.payload.countryIso || 'US');
      setPhoneNumber(sc.payload.phoneNumber || '');
      setPhoneContext(sc.payload.callerContext || '');
    } else if (sc.mode === 'payment') {
      setPayAccount(sc.payload.receiverAccount || '');
      setPayName(sc.payload.receiverName || '');
      setPayAmount(sc.payload.amount || '');
      setPayCurrency(sc.payload.currency || 'USD');
      setPayPurpose(sc.payload.purpose || '');
    } else if (sc.mode === 'email') {
      setEmailAddress(sc.payload.emailAddress || '');
      setEmailAlertContent(sc.payload.alertContent || '');
    }
  };

  const outerAccentClass =
    threatTheme === 'safe'
      ? 'border-emerald-500/40'
      : threatTheme === 'threat'
        ? 'border-red-500/45'
        : 'border-slate-800';

  const heroAmbientGlow =
    threatTheme === 'safe'
      ? 'from-emerald-950/35 via-[#0b1324] to-[#070d19]'
      : threatTheme === 'threat'
        ? 'from-red-950/40 via-[#0b1324] to-[#070d19]'
        : 'from-blue-950/35 via-[#0b1324] to-[#070d19]';

  const safetyTips = SAFETY_TIPS_BY_LANG[language] || SAFETY_TIPS_BY_LANG.en;

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100">
      {/* Real-time Linked Guardian Alert Toast */}
      {toastAlert && (
        <div
          role="alert"
          className="fixed left-1/2 top-4 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-xl border border-red-500/60 bg-red-950/95 px-4 py-2.5 text-xs font-medium text-red-100 shadow-xl"
        >
          <BellRing className="h-4 w-4 shrink-0 text-red-400" />
          <span>{toastAlert}</span>
        </div>
      )}

      {/* Top Navigation Bar: Strict 3-Zone Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070d19]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-3.5">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            {t.brandName}
          </a>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex">
            <a
              href="#scanner"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.navScanner}
            </a>
            <button
              type="button"
              onClick={() => {
                setMode('phone');
                document.getElementById('scanner')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.navPhonePay}
            </button>
            <a
              href="#global-map"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.navGlobalMap}
            </a>
            <a
              href="#history"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.navHistory}
            </a>
            <a
              href="#tips"
              className="transition-colors hover:text-white hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              {t.navTips}
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => setIsAssistantOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>{t.assistantTitle}</span>
          </button>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-7xl space-y-10 px-6 py-8">
        {/* Workspace Control Strip: Language Switcher + Linked Guardian Number + Assistant Trigger */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0b1324] px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="language-select"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300"
            >
              <Globe className="h-4 w-4 text-blue-400" />
              <span>{t.languageLabel}:</span>
            </label>
            <select
              id="language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 focus:border-blue-500 focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Link My Number (Optional Scam Alert Notification) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-300">
              {t.guardianLinkLabel}
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span className={linkedGuardian ? 'text-emerald-400' : 'text-slate-400'}>
                {linkedGuardian ? `${linkedGuardian} (${t.guardianLinkedStatus})` : t.guardianUnlinkedStatus}
              </span>
            </span>

            {!linkedGuardian ? (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={t.guardianCountryLabel}
                  value={guardianCountryIso}
                  onChange={(e) => setGuardianCountryIso(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none"
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.iso} value={c.iso}>
                      {c.iso} ({c.dialCode})
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={guardianInput}
                  onChange={(e) => setGuardianInput(e.target.value)}
                  placeholder={t.guardianPhonePlaceholder}
                  className="w-48 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleLinkGuardian}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-600/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-600/30 whitespace-nowrap shrink-0"
                >
                  {t.guardianConnectBtn}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleUnlinkGuardian}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                {t.guardianDisconnectBtn}
              </button>
            )}
          </div>
        </section>

        {/* Welcoming Hero Section */}
        <section
          className={`overflow-hidden rounded-2xl border bg-gradient-to-br transition-colors duration-300 ${outerAccentClass} ${heroAmbientGlow}`}
        >
          <div className="grid grid-cols-1 items-stretch lg:grid-cols-12">
            <div className="flex flex-col justify-center p-8 lg:col-span-7 lg:p-10">
              <p className="text-xs font-semibold text-emerald-400">
                {t.brandName} · {t.brandSubtitle}
              </p>
              <h1
                className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                {t.tagline}
              </h1>
              <p className="mt-3 max-w-2xl text-base font-medium text-blue-200">{t.heroTitle}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">{t.heroDesc}</p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href="#scanner"
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{t.analyzeBtn}</span>
                </a>
                <button
                  type="button"
                  onClick={() => setIsAssistantOpen(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
                >
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <span>{t.assistantMicStart}</span>
                </button>
              </div>
            </div>

            <div className="relative min-h-[240px] border-t border-slate-800/80 bg-[#060b16] lg:col-span-5 lg:border-l lg:border-t-0">
              {!heroImgFailed ? (
                <img
                  src={HERO_SHIELD_IMAGE}
                  alt="ScamShield AI Digital Security Core"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-blue-950/60 to-emerald-950/40 p-8 text-center">
                  <Shield className="h-16 w-16 text-blue-400" />
                  <p className="mt-3 text-sm font-semibold text-slate-200">{t.brandName}</p>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Primary Interactive Threat Scanner + Analysis Results */}
        <section id="scanner" className="space-y-6">
          <div className={`rounded-2xl border bg-[#0b1324] p-6 transition-colors ${outerAccentClass}`}>
            {/* 5-Mode Segmented Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-900/90 p-1.5">
              {(
                [
                  { id: 'message', label: t.tabMessage, Icon: MessageSquareWarning },
                  { id: 'url', label: t.tabUrl, Icon: Link2 },
                  { id: 'phone', label: t.tabPhone, Icon: Phone },
                  { id: 'payment', label: t.tabPayment, Icon: CreditCard },
                  { id: 'email', label: t.tabEmail, Icon: MailCheck },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setMode(id);
                      setScanError(null);
                    }}
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-3.5 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Scanner Input Form */}
            <form onSubmit={runScan} className="mt-6 space-y-5">
              {mode === 'message' && (
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold text-white">{t.messageTitle}</h2>
                      <p className="mt-1 text-xs text-slate-400">{t.messageDesc}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">{t.messageChannelLabel}:</span>
                      {(['SMS', 'WhatsApp', 'Email'] as const).map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setMsgChannel(ch)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                            msgChannel === ch
                              ? 'bg-slate-700 text-white'
                              : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    rows={5}
                    value={msgContent}
                    onChange={(e) => setMsgContent(e.target.value)}
                    placeholder={t.messagePlaceholder}
                    className="mt-4 w-full rounded-xl border border-slate-700 bg-[#070d19] p-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              {mode === 'url' && (
                <div>
                  <h2 className="text-lg font-bold text-white">{t.urlTitle}</h2>
                  <p className="mt-1 text-xs text-slate-400">{t.urlDesc}</p>
                  <input
                    type="text"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder={t.urlPlaceholder}
                    className="mt-4 w-full rounded-xl border border-slate-700 bg-[#070d19] px-4 py-3 font-mono-tabular text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <p className="mt-2 text-xs text-emerald-400/90">{t.urlSafetyWarning}</p>
                </div>
              )}

              {mode === 'phone' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">{t.phoneTitle}</h2>
                    <p className="mt-1 text-xs text-slate-400">{t.phoneDesc}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        {t.countrySelectLabel}
                      </label>
                      <select
                        value={phoneCountryIso}
                        onChange={(e) => setPhoneCountryIso(e.target.value)}
                        className="w-full rounded-xl border border-slate-700 bg-[#070d19] px-3 py-3 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                      >
                        {COUNTRY_OPTIONS.map((c) => (
                          <option key={c.iso} value={c.iso}>
                            {c.name} ({c.dialCode})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-8">
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        {t.tabPhone}
                      </label>
                      <div className="flex items-center overflow-hidden rounded-xl border border-slate-700 bg-[#070d19] focus-within:border-blue-500">
                        <span className="border-r border-slate-800 bg-slate-900 px-3.5 py-3 font-mono-tabular text-sm font-semibold text-blue-300">
                          {selectedPhoneCountry.dialCode}
                        </span>
                        <input
                          type="tel"
                          value={phoneNumber}
                          onChange={(e) => setPhoneNumber(e.target.value)}
                          placeholder={t.phonePlaceholder}
                          className="w-full bg-transparent px-4 py-3 font-mono-tabular text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      {t.phoneContextLabel}
                    </label>
                    <input
                      type="text"
                      value={phoneContext}
                      onChange={(e) => setPhoneContext(e.target.value)}
                      placeholder={t.phoneContextPlaceholder}
                      className="w-full rounded-xl border border-slate-700 bg-[#070d19] px-4 py-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {mode === 'payment' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">{t.paymentTitle}</h2>
                    <p className="mt-1 text-xs text-slate-400">{t.paymentDesc}</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        {t.receiverAccountLabel}
                      </label>
                      <input
                        type="text"
                        value={payAccount}
                        onChange={(e) => setPayAccount(e.target.value)}
                        placeholder={t.receiverAccountPlaceholder}
                        className="w-full rounded-xl border border-slate-700 bg-[#070d19] px-4 py-2.5 font-mono-tabular text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        {t.receiverNameLabel}
                      </label>
                      <input
                        type="text"
                        value={payName}
                        onChange={(e) => setPayName(e.target.value)}
                        placeholder={t.receiverNamePlaceholder}
                        className="w-full rounded-xl border border-slate-700 bg-[#070d19] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        {t.amountLabel}
                      </label>
                      <div className="flex gap-2">
                        <select
                          aria-label={t.currencyLabel}
                          value={payCurrency}
                          onChange={(e) => setPayCurrency(e.target.value)}
                          className="rounded-xl border border-slate-700 bg-[#070d19] px-3 py-2.5 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
                        >
                          <option value="USD">USD</option>
                          <option value="INR">INR</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                          <option value="AED">AED</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={payAmount}
                          onChange={(e) => setPayAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full rounded-xl border border-slate-700 bg-[#070d19] px-4 py-2.5 font-mono-tabular text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-slate-300">
                        {t.purposeLabel}
                      </label>
                      <input
                        type="text"
                        value={payPurpose}
                        onChange={(e) => setPayPurpose(e.target.value)}
                        placeholder={t.purposePlaceholder}
                        className="w-full rounded-xl border border-slate-700 bg-[#070d19] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {mode === 'email' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-white">{t.emailTitle}</h2>
                    <p className="mt-1 text-xs text-slate-400">{t.emailDesc}</p>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      {t.emailAddressLabel}
                    </label>
                    <input
                      type="email"
                      value={emailAddress}
                      onChange={(e) => setEmailAddress(e.target.value)}
                      placeholder={t.emailAddressPlaceholder}
                      className="w-full rounded-xl border border-slate-700 bg-[#070d19] px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">
                      {t.emailAlertLabel}
                    </label>
                    <textarea
                      rows={4}
                      value={emailAlertContent}
                      onChange={(e) => setEmailAlertContent(e.target.value)}
                      placeholder={t.emailAlertPlaceholder}
                      className="w-full rounded-xl border border-slate-700 bg-[#070d19] p-4 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Submit + Clear Actions */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={isAnalyzing}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>{isAnalyzing ? t.analyzingBtn : t.analyzeBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearCurrent}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
                  >
                    {t.clearBtn}
                  </button>
                </div>

                {/* Sample Scenarios Bar */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-slate-400">{t.samplesHeading}:</span>
                  {SAMPLE_SCENARIOS.map((sc) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => applySampleScenario(sc.id)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sc.isRisky
                          ? 'border-red-500/30 bg-red-950/25 text-red-300 hover:border-red-500/60'
                          : 'border-emerald-500/30 bg-emerald-950/25 text-emerald-300 hover:border-emerald-500/60'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))}
                </div>
              </div>
            </form>
          </div>

          {/* Analysis Results Dashboard */}
          <div>
            <h2 className="mb-3 text-base font-bold text-slate-200">{t.resultsHeading}</h2>
            <AnalysisDashboard
              result={activeResult}
              isLoading={isAnalyzing}
              error={scanError}
              onClear={handleClearCurrent}
              t={t}
            />
          </div>
        </section>

        {/* Linked Guardian Alerts Feed (if any alerts triggered) */}
        {guardianAlerts.length > 0 && (
          <section className="rounded-xl border border-red-500/35 bg-red-950/20 p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-red-200">
              <BellRing className="h-4 w-4 text-red-400" />
              <span>{t.guardianAlertsTitle}</span>
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              {guardianAlerts.map((alert) => (
                <li
                  key={alert.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-500/25 bg-[#0b1324] px-3.5 py-2"
                >
                  <span className="font-medium text-slate-200">{alert.message}</span>
                  <span className="font-mono-tabular text-slate-400">
                    {new Date(alert.timestamp).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Global Scam & Cybercrime Hotspot Map */}
        <GlobalThreatMap hotspots={allHotspots} t={t} />

        {/* Scan History & Daily Safety Tips */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Scan History */}
          <div id="history" className="rounded-xl border border-slate-800 bg-[#0b1324] p-6 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-100">
                <History className="h-4 w-4 text-blue-400" />
                <span>{t.historyHeading}</span>
              </h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => setHistory([])}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>{t.historyClearBtn}</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-slate-400">{t.historyEmpty}</p>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {history.map((item) => {
                  const isSafe = item.classification === 'Safe';
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setMode(item.mode);
                        setActiveResult(item.result);
                        document.getElementById('scanner')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="flex w-full items-center justify-between gap-4 py-3 text-left transition-colors hover:bg-slate-800/35 px-2 rounded-lg"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span className="font-semibold uppercase text-slate-300">{item.mode}</span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono-tabular">
                            <Clock className="h-3 w-3" />
                            {new Date(item.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-sm font-medium text-slate-200">
                          {item.inputPreview}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isSafe ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <ShieldAlert className="h-4 w-4 text-red-400" />
                        )}
                        <span
                          className={`font-mono-tabular text-xs font-bold ${
                            isSafe ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {item.riskScore}/100
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Daily Online Safety Tips */}
          <div id="tips" className="rounded-xl border border-slate-800 bg-[#0b1324] p-6 lg:col-span-5">
            <h2 className="text-lg font-bold text-slate-100">{t.tipsHeading}</h2>
            <p className="mt-1 text-xs text-slate-400">{t.tipsSubheading}</p>
            <div className="mt-4 divide-y divide-slate-800/80">
              {safetyTips.map((tip, idx) => (
                <div key={idx} className="py-3 first:pt-0 last:pb-0">
                  <h3 className="text-sm font-semibold text-emerald-300">
                    0{idx + 1}. {tip.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{tip.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="mt-12 border-t border-slate-800/80 bg-[#060b16] px-6 py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
          <span>{t.brandName} · {t.tagline}</span>
          <span>{t.footerDisclaimer}</span>
        </div>
      </footer>

      {/* Floating AI Assistant Trigger */}
      {!isAssistantOpen && (
        <button
          type="button"
          onClick={() => setIsAssistantOpen(true)}
          aria-label={t.assistantTitle}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-blue-500/50 bg-blue-600 px-4 py-3 text-xs font-semibold text-white shadow-xl transition-transform hover:scale-105 hover:bg-blue-500"
        >
          <Bot className="h-4 w-4" />
          <span>{t.assistantTitle}</span>
        </button>
      )}

      <AiAssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        language={language}
        t={t}
      />
    </div>
  );
}
