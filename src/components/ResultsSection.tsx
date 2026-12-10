
import React, { Suspense } from 'react';
import { AnalysisResult } from '../types/types';
import dynamic from 'next/dynamic';
import { RotateCcw, Layout, FileText, AlertTriangle, Lightbulb, Target, Sparkles, Wand2, Edit, ListChecks, CircleCheck, CircleX } from 'lucide-react';

const GaugeChart = dynamic(() => import('./GaugeChart'), {
  ssr: false,
  loading: () => <div className="flex items-center justify-center h-48 w-full"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500"></div></div>
});

interface ResultsSectionProps {
  result: AnalysisResult;
  onReset: () => void;
  onOptimize?: () => void;
  /** A job description was given, so the scores and keywords are about that job. */
  hasJob?: boolean;
}

const ResultsSection: React.FC<ResultsSectionProps> = ({ result, onReset, onOptimize, hasJob = false }) => {
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-[var(--motion-reveal)] [animation-timing-function:var(--motion-settle)]">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white dark:bg-white/[0.025] p-4 md:p-6 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07] gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-zinc-800 dark:text-white">Analysis Results</h2>
          <p className="text-xs md:text-sm text-zinc-500 dark:text-zinc-400">Here&apos;s how your resume stacks up.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 md:gap-4 w-full sm:w-auto">
          {onOptimize && (
            <button
              onClick={onOptimize}
              className="px-4 md:px-6 py-2.5 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl shadow-lg shadow-orange-500/20 hover:shadow-orange-500/40 hover:scale-105 transition-all font-bold flex items-center justify-center gap-2 text-sm md:text-base order-1 sm:order-2"
            >
              <Wand2 className="w-4 h-4 md:w-5 md:h-5" />
              {hasJob ? 'Fix resume for this job' : 'Improve my resume'}
            </button>
          )}
          <button
            onClick={onReset}
            className="text-zinc-500 dark:text-zinc-400 hover:text-orange-600 dark:hover:text-orange-400 font-medium flex items-center justify-center gap-2 px-4 py-2 text-sm md:text-base order-2 sm:order-1"
          >
            <RotateCcw className="w-4 h-4 md:w-5 md:h-5" />
            Re-upload
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6">
        <div className="bg-white dark:bg-white/[0.025] p-4 md:p-6 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07] flex flex-col justify-between">
          <Suspense fallback={<div className="flex items-center justify-center h-32 md:h-48 w-full"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div></div>}>
            <GaugeChart value={result.score} label="Overall Score" color="#f97316" />
          </Suspense>
        </div>
        <div className="bg-white dark:bg-white/[0.025] p-4 md:p-6 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
          <Suspense fallback={<div className="flex items-center justify-center h-32 md:h-48 w-full"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div></div>}>
            <GaugeChart value={result.atsCompatibility} label="ATS Score" color="#10b981" />
          </Suspense>
        </div>
        <div className="bg-white dark:bg-white/[0.025] p-4 md:p-6 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
          <Suspense fallback={<div className="flex items-center justify-center h-32 md:h-48 w-full"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div></div>}>
            <GaugeChart value={result.grammarAndStyleScore} label="Grammar" color="#8b5cf6" />
          </Suspense>
        </div>
        <div className="bg-white dark:bg-white/[0.025] p-4 md:p-6 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
          <Suspense fallback={<div className="flex items-center justify-center h-32 md:h-48 w-full"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-orange-500"></div></div>}>
            <GaugeChart value={result.experienceRelevanceScore} label={hasJob ? "Job match" : "Career fit"} color="#f43f5e" />
          </Suspense>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
            <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 md:w-6 md:h-6 text-orange-500" />
              Summary
            </h3>
            <p className="text-zinc-600 dark:text-zinc-400 leading-relaxed text-sm md:text-base">
              {result.summary}
            </p>
          </section>

          {result.checks && result.checks.length > 0 && (
            <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
              <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-1 flex items-center gap-2">
                <ListChecks className="w-5 h-5 md:w-6 md:h-6 text-emerald-500" />
                ATS checks: {result.checks.filter((check) => check.ok).length} of {result.checks.length} passed
              </h3>
              <p className="mb-5 text-xs md:text-sm text-zinc-500 dark:text-zinc-400">Measured on your file&apos;s text, not guessed by the AI. These make up your ATS score.</p>
              <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                {[...result.checks].sort((a, b) => Number(a.ok) - Number(b.ok)).map((check) => (
                  <li key={check.id} className={`flex gap-2.5 text-sm ${check.ok ? '' : 'sm:col-span-2'}`}>
                    {check.ok ? <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label="Passed" /> : <CircleX className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" aria-label="Needs work" />}
                    <span><span className="font-semibold text-zinc-800 dark:text-zinc-100">{check.label}</span>{!check.ok && <span className="block text-zinc-600 dark:text-zinc-400">{check.detail}</span>}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
            <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-6 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 md:w-6 md:h-6 text-red-500" />
              What to fix first
            </h3>
            <div className="space-y-4">
              {result.weaknesses.map((point, idx) => (
                <div key={idx} className="p-4 md:p-5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-white/[0.03] hover:border-red-200 dark:hover:border-red-500 transition-colors">
                  <div className="flex flex-col sm:flex-row justify-between items-start mb-2 gap-2">
                    <div>
                      <h4 className="font-bold text-zinc-800 dark:text-white text-sm md:text-base">{point.issue}</h4>
                      <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                        Location: {point.location}
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase ${point.impact === 'High' ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300' :
                      point.impact === 'Medium' ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300' :
                        'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                      }`}>
                      {point.impact} Impact
                    </span>
                  </div>
                  <p className="text-zinc-600 dark:text-zinc-400 text-sm leading-relaxed">
                    <span className="font-semibold text-orange-600 dark:text-orange-400">How to fix:</span> {point.suggestion}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {result.missingKeywords && result.missingKeywords.length > 0 && (
            <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
              <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-6 flex items-center gap-2">
                <Target className="w-5 h-5 md:w-6 md:h-6 text-orange-500" />
                {hasJob ? 'Skills from the job post' : 'Skills worth adding'}
              </h3>
              <p className="text-zinc-500 dark:text-zinc-400 text-xs md:text-sm mb-4">
                {hasJob ? `Your resume shows ${result.matchedKeywords?.length ?? 0} of ${(result.matchedKeywords?.length ?? 0) + result.missingKeywords.length} skills this job asks for. Add a missing one only if you really have it.` : 'Common for your background but not in your resume. Add the ones you really have.'}
              </p>
              <div className="flex flex-wrap gap-2">
                {result.matchedKeywords?.map((keyword) => (
                  <span key={keyword} className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 rounded-lg text-[11px] md:text-sm font-bold border border-emerald-100 dark:border-emerald-800/50">
                    ✓ {keyword}
                  </span>
                ))}
                {result.missingKeywords.map((keyword, idx) => (
                  <span key={idx} className="px-2.5 py-1 bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 rounded-lg text-[11px] md:text-sm font-bold border border-orange-100 dark:border-orange-800/50">
                    + {keyword}
                  </span>
                ))}
              </div>
            </section>
          )}

          {result.improvementTips && result.improvementTips.length > 0 && (
            <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
              <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-4 flex items-center gap-2">
                <Lightbulb className="w-5 h-5 md:w-6 md:h-6 text-blue-500" />
                Tips to stand out
              </h3>
              <ul className="space-y-3 md:space-y-4">
                {result.improvementTips.map((tip, idx) => (
                  <li key={idx} className="flex gap-3 md:gap-4 p-3 md:p-4 rounded-xl bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-800/30 text-zinc-700 dark:text-zinc-300 text-xs md:text-sm leading-relaxed">
                    <span className="flex-shrink-0 w-5 h-5 md:w-6 md:h-6 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-[10px] md:text-xs">
                      {idx + 1}
                    </span>
                    {tip}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.layoutSuggestions && result.layoutSuggestions.length > 0 && (
            <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
              <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-4 flex items-center gap-2">
                <Layout className="w-5 h-5 md:w-6 md:h-6 text-emerald-500" />
                ATS-Friendly Layout
              </h3>
              <ul className="space-y-2 md:space-y-3">
                {result.layoutSuggestions.map((tip, idx) => (
                  <li key={idx} className="flex gap-3 text-zinc-700 dark:text-zinc-300 text-xs md:text-sm leading-relaxed">
                    <span className="mt-2 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    {tip}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.grammarIssues && result.grammarIssues.length > 0 && (
            <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
              <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-6 flex items-center gap-2">
                <Edit className="w-5 h-5 md:w-6 md:h-6 text-violet-500" />
                Grammar & Style Fixes
              </h3>
              <div className="space-y-4">
                {result.grammarIssues.map((g, idx) => (
                  <div key={idx} className="p-4 md:p-5 rounded-xl border border-zinc-100 dark:border-zinc-800 bg-zinc-50 dark:bg-white/[0.03]">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h4 className="font-bold text-zinc-800 dark:text-white text-sm md:text-base">{g.issue}</h4>
                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 font-bold uppercase tracking-wider mt-0.5">
                          Location: {g.location}
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-lg border border-red-100 dark:border-red-900/40 bg-white/60 dark:bg-zinc-900/30 p-3">
                        <p className="text-[10px] font-bold text-red-600 dark:text-red-400 mb-1">Before</p>
                        <p className="text-xs md:text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">{g.originalText}</p>
                      </div>
                      <div className="rounded-lg border border-emerald-100 dark:border-emerald-900/40 bg-white/60 dark:bg-zinc-900/30 p-3">
                        <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mb-1">After</p>
                        <p className="text-xs md:text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">{g.correctedText}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-zinc-600 dark:text-zinc-400 text-xs md:text-sm leading-relaxed">
                      <span className="font-semibold">Why:</span> {g.explanation}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {result.ats100Checklist && result.ats100Checklist.length > 0 && (
            <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
              <h3 className="text-lg md:text-xl font-bold text-zinc-800 dark:text-white mb-4 flex items-center gap-2">
                <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-orange-500" />
                Your to-do list
              </h3>
              <ul className="space-y-2 md:space-y-3">
                {result.ats100Checklist.map((item, idx) => (
                  <li key={idx} className="flex gap-3 p-2.5 md:p-3 rounded-xl bg-orange-50/60 dark:bg-orange-900/10 border border-orange-100/60 dark:border-orange-800/30 text-zinc-700 dark:text-zinc-300 text-xs md:text-sm leading-relaxed">
                    <span className="flex-shrink-0 w-5 h-5 md:w-6 md:h-6 rounded-full bg-orange-500 text-white flex items-center justify-center font-bold text-[10px] md:text-xs">
                      {idx + 1}
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <div className="space-y-8 lg:sticky lg:top-24 self-start">
          <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
            <h3 className="text-base md:text-lg font-bold text-zinc-800 dark:text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-emerald-500" />
              Key Strengths
            </h3>
            <ul className="space-y-2 md:space-y-3">
              {result.strengths.map((strength, idx) => (
                <li key={idx} className="flex items-start gap-3 text-zinc-600 dark:text-zinc-400 text-xs md:text-sm">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 md:mt-2 shrink-0"></span>
                  {strength}
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white dark:bg-white/[0.025] p-5 md:p-8 rounded-3xl border border-zinc-200/80 dark:border-white/[0.07]">
            <h3 className="text-base md:text-lg font-bold text-zinc-800 dark:text-white mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 md:w-6 md:h-6 text-indigo-500" />
              Suggested Roles
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.suggestedRoles.map((role, idx) => (
                <span key={idx} className="px-3 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-lg text-xs md:text-sm font-semibold border border-indigo-100 dark:border-indigo-800">
                  {role}
                </span>
              ))}
            </div>
          </section>
        </div>
      </div>

    </div>
  );
};

export default ResultsSection;
