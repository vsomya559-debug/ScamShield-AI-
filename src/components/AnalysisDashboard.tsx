import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations.ts';
import type { AnalysisResult } from '../types.ts';
import { ScamDnaFingerprint } from './ScamDnaFingerprint.tsx';

interface AnalysisDashboardProps {
  result: AnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  onClear: () => void;
  t: TranslationBundle;
}

export function AnalysisDashboard({
  result,
  isLoading,
  error,
  onClear,
  t,
}: AnalysisDashboardProps) {
  const [copied, setCopied] = useState(false);
  const [paymentActionState, setPaymentActionState] = useState<'none' | 'blocked' | 'proceeded'>('none');

  const handleCopy = async () => {
    if (!result) return;
    const text = [
      `${t.brandName} — ${t.resultsHeading}`,
      `${t.riskScoreLabel}: ${result.riskScore}/100 (${result.classification})`,
      `${t.explanationHeading}: ${result.summary}`,
      `${t.warningSignsHeading}:\n- ${result.warningSigns.join('\n- ') || 'None'}`,
      `${t.recommendationsHeading}:\n- ${result.recommendations.join('\n- ') || 'None'}`,
      `${t.uncertaintyHeading}: ${result.uncertaintyNote}`,
    ].join('\n\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored cleanly
    }
  };

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0c1528] p-6">
        <div className="mb-4 flex items-center justify-between">
          <div className="h-5 w-48 animate-pulse rounded bg-slate-800" />
          <div className="h-5 w-24 animate-pulse rounded bg-slate-800" />
        </div>
        <div className="mb-6 h-3 w-full animate-pulse rounded bg-slate-800" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-lg bg-slate-800/70" />
          <div className="h-44 animate-pulse rounded-lg bg-slate-800/70" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-950/30 p-6 text-red-100">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
          <div>
            <h3 className="font-semibold text-red-200">{error}</h3>
            <p className="mt-1 text-sm text-red-300/80">
              {t.uncertaintyHeading}: {t.footerDisclaimer}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h3 className="text-lg font-semibold text-slate-100">{t.emptyResultsTitle}</h3>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">{t.emptyResultsDesc}</p>
      </div>
    );
  }

  const isSafe = result.classification === 'Safe';
  const isHighRisk = result.classification === 'High Risk';

  // Dynamic Green / Red threat theme styling
  const bannerClasses = isSafe
    ? 'border-emerald-500/45 bg-emerald-950/35'
    : 'border-red-500/50 bg-red-950/35';

  const badgeIcon = isSafe ? (
    <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400" />
  ) : isHighRisk ? (
    <ShieldAlert className="h-6 w-6 shrink-0 text-red-400" />
  ) : (
    <AlertTriangle className="h-6 w-6 shrink-0 text-amber-400" />
  );

  const classificationLabel = isSafe
    ? t.classificationSafe
    : isHighRisk
      ? t.classificationHighRisk
      : t.classificationSuspicious;

  const progressColor = isSafe
    ? 'bg-emerald-500'
    : isHighRisk
      ? 'bg-red-500'
      : 'bg-amber-500';

  const scoreTextClass = isSafe
    ? 'text-emerald-400'
    : isHighRisk
      ? 'text-red-400'
      : 'text-amber-400';

  return (
    <div className="space-y-5">
      {/* Primary Verdict & Risk Score Header */}
      <div className={`rounded-xl border p-5 transition-colors duration-200 ${bannerClasses}`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {badgeIcon}
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-300">
                <span>{isSafe ? t.themeGreenLabel : t.themeRedLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-slate-400">
                  {new Date(result.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <h3 className={`mt-1 text-2xl font-bold tracking-tight ${scoreTextClass}`}>
                {classificationLabel}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? t.copiedLabel : t.copyResultsBtn}
            </button>
            <button
              type="button"
              onClick={() => {
                setPaymentActionState('none');
                onClear();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-slate-500 hover:text-white whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.clearBtn}
            </button>
          </div>
        </div>

        {/* Risk Score & Spam Meter */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 flex items-baseline justify-between">
              <span className="text-xs font-medium text-slate-300">{t.riskScoreLabel}</span>
              <span className={`font-mono-tabular text-lg font-bold ${scoreTextClass}`}>
                {result.riskScore} / 100
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/90">
              <div
                className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
                style={{ width: `${result.riskScore}%` }}
              />
            </div>
          </div>

          {typeof result.spamLikelihood === 'number' && (
            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="text-xs font-medium text-slate-300">{t.spamLikelihoodLabel}</span>
                <span className="font-mono-tabular text-lg font-bold text-slate-200">
                  {result.spamLikelihood} / 100
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/90">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all duration-300"
                  style={{ width: `${result.spamLikelihood}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mode-specific Intelligence Strip: Phone Lookup */}
      {result.mode === 'phone' && result.metadata && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-[#0b1324] p-5 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <p className="text-xs text-slate-400">{t.phoneCountryOut}</p>
            <p className="mt-1 text-sm font-semibold text-slate-100">
              {result.metadata.countryName || 'Unknown'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">{t.phoneCarrierOut}</p>
            <p className="mt-1 text-sm font-semibold text-slate-100">
              {result.metadata.carrierOrNetwork}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">{t.phoneRegisteredEntityOut}</p>
            <p className="mt-1 text-sm font-semibold text-slate-100">
              {result.metadata.registeredEntityProfile}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">{t.phoneRegisteredNumberOut}</p>
            <p className="mt-1 font-mono-tabular text-sm font-semibold text-blue-300">
              {result.metadata.registeredOwnerNumber}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">{t.phoneSuspiciousCallsOut}</p>
            <p
              className={`mt-1 flex items-center gap-1.5 font-mono-tabular text-lg font-bold ${
                (result.metadata.suspiciousCallsToDate || 0) > 0 ? 'text-red-400' : 'text-emerald-400'
              }`}
            >
              <PhoneCall className="h-4 w-4" />
              {result.metadata.suspiciousCallsToDate ?? 0}
            </p>
          </div>
        </div>
      )}

      {/* Mode-specific Intelligence Strip: Payment Pre-Transaction Decision */}
      {result.mode === 'payment' && result.metadata && (
        <div
          className={`rounded-xl border p-5 ${
            result.metadata.paymentVerdict === 'SECURED'
              ? 'border-emerald-500/40 bg-emerald-950/25'
              : 'border-red-500/45 bg-red-950/30'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-slate-300">
                {result.metadata.receiverName} ·{' '}
                <span className="font-mono-tabular">{result.metadata.receiverAccount}</span> ·{' '}
                <span className="font-mono-tabular font-semibold">
                  {result.metadata.currency} {result.metadata.amount}
                </span>
              </p>
              <p
                className={`mt-1 text-lg font-bold ${
                  result.metadata.paymentVerdict === 'SECURED'
                    ? 'text-emerald-400'
                    : 'text-red-400'
                }`}
              >
                {result.metadata.paymentVerdict === 'SECURED'
                  ? t.paymentVerdictSecured
                  : t.paymentVerdictFraud}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {result.metadata.paymentVerdict === 'SECURED' ? (
                <button
                  type="button"
                  onClick={() => setPaymentActionState('proceeded')}
                  className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-500 whitespace-nowrap shrink-0"
                >
                  {t.paymentProceedBtn}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPaymentActionState('blocked')}
                  className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-500 whitespace-nowrap shrink-0"
                >
                  {t.paymentBlockBtn}
                </button>
              )}
            </div>
          </div>

          {paymentActionState !== 'none' && (
            <p className="mt-3 text-xs font-medium text-slate-200">
              {paymentActionState === 'proceeded'
                ? t.paymentProceededNotice
                : `${t.paymentBlockBtn} — ${result.metadata.receiverAccount}`}
            </p>
          )}
        </div>
      )}

      {/* Mode-specific Strip: URL Inspection */}
      {result.mode === 'url' && result.metadata && (
        <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span>
              Domain: <strong className="font-mono-tabular text-slate-100">{result.metadata.domain}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Protocol: <strong className="font-mono-tabular text-slate-100">{result.metadata.protocol}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">{t.urlSafetyWarning}</span>
          </div>
        </div>
      )}

      {/* Mode-specific Strip: Email / Gmail Check */}
      {result.mode === 'email' && result.metadata && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0b1324] p-4">
          <div className="text-xs text-slate-300">
            <span>{result.metadata.checkedEmail || 'Email Check'}</span>
            <span aria-hidden="true" className="mx-2">·</span>
            <strong className={scoreTextClass}>{result.metadata.loginRiskStatus}</strong>
          </div>
          <a
            href="https://myaccount.google.com/device-activity"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3 py-1.5 text-xs font-medium text-blue-300 transition-colors hover:bg-blue-600/25 whitespace-nowrap shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t.emailOfficialLinkBtn}
          </a>
        </div>
      )}

      {/* Explanation */}
      <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-5">
        <h4 className="text-sm font-semibold text-slate-100">{t.explanationHeading}</h4>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{result.summary}</p>
      </div>

      {/* Scam DNA Fingerprint */}
      <ScamDnaFingerprint dna={result.scamDna} classification={result.classification} t={t} />

      {/* Warning Signs & Recommendations */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-5">
          <h4 className="text-sm font-semibold text-slate-100">{t.warningSignsHeading}</h4>
          {result.warningSigns.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              {result.warningSigns.map((sign, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertTriangle
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isSafe ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  />
                  <span>{sign}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-slate-400">—</p>
          )}

          {result.socialEngineeringTechniques.length > 0 && (
            <div className="mt-5 border-t border-slate-800 pt-4">
              <h5 className="text-xs font-semibold text-slate-300">{t.tacticsHeading}</h5>
              <p className="mt-1.5 text-xs text-slate-400">
                {result.socialEngineeringTechniques.join(' · ')}
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-800 bg-[#0b1324] p-5">
          <h4 className="text-sm font-semibold text-slate-100">{t.recommendationsHeading}</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-300">
            {result.recommendations.map((rec, i) => (
              <li key={i} className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>

          <div className="mt-5 border-t border-slate-800 pt-4">
            <div className="flex items-start gap-2 text-xs text-slate-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-400" />
              <div>
                <span className="font-semibold text-slate-300">{t.uncertaintyHeading}: </span>
                <span>{result.uncertaintyNote}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
