import React, { useMemo } from 'react';
import { CalendarClock, CheckCircle2, Layers, Sparkles, Target } from 'lucide-react';
import type { DailyBreakdown, Language } from '../types';
import { analyzeGoalText, buildDigestedDreamSteps, getGoalDomainLabel } from '../engine/goalBreakdown';
import { getDimensionLabel } from '../engine/v2/dimensions';

interface GoalBreakdownPreviewProps {
  goal: string;
  profession: string;
  targetLevel: number;
  dailyBreakdown: DailyBreakdown;
  lang: Language;
  compact?: boolean;
}

export const GoalBreakdownPreview: React.FC<GoalBreakdownPreviewProps> = ({
  goal,
  profession,
  targetLevel,
  dailyBreakdown,
  lang,
  compact = false,
}) => {
  const id = lang === 'id';
  const trimmed = goal.trim();

  const analysis = useMemo(
    () => analyzeGoalText(trimmed, profession, lang),
    [trimmed, profession, lang]
  );

  const previewSteps = useMemo(
    () =>
      trimmed.length >= 4
        ? buildDigestedDreamSteps(trimmed, profession, targetLevel, dailyBreakdown, lang)
        : [],
    [trimmed, profession, targetLevel, dailyBreakdown, lang]
  );

  if (analysis.subGoals.length > 10) return <p role="alert">{id ? 'Pilih maksimal 10 impian untuk peta ini.' : 'Choose up to 10 dreams for this map.'}</p>;
  if (trimmed.length < 4) {
    return (
      <div className="mt-2 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
        {id
          ? 'Tulis tujuanmu secara bebas (boleh gabung beberapa target, angka, dan tenggat waktu — mis. "Buka kedai kopi omzet 15 juta/bulan dan turun 5 kg dalam 3 bulan"). Sistem akan langsung mencerna dan memecahnya menjadi 5 tahap & langkah kecil di sini.'
          : 'Write your goal naturally (you can combine multiple targets, numbers, and timelines). Level Up will instantly digest and break it into 5 milestones and concrete steps here.'}
      </div>
    );
  }

  const firstStep = previewSteps[0];

  return (
    <div className="mt-2.5 rounded-lg border border-sky-300 bg-sky-50/70 p-3 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 font-hud font-bold text-sky-950">
          <Sparkles className="size-3.5 text-orange-500" />
          {id ? 'Rencana per impian' : 'Automatic Goal Digestion & Breakdown'}
        </span>
        <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-sky-900 border border-sky-200">
          {previewSteps.length} {id ? 'Tahap Siap' : 'Milestones Ready'}
        </span>
      </div>

      <p className="text-[11px] font-medium text-sky-950">{analysis.summaryLine}</p>

      {/* Digested metadata chips */}
      <div className="flex flex-wrap gap-1.5">
        {analysis.domains.map((domain) => (
          <span
            key={domain}
            className="inline-flex items-center gap-1 rounded bg-indigo-100 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-900"
          >
            <Layers className="size-3" />
            {getGoalDomainLabel(domain, lang)}
          </span>
        ))}
        {analysis.metrics.map((metric) => (
          <span
            key={metric}
            className="inline-flex items-center gap-1 rounded bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-900"
          >
            <Target className="size-3" />
            {metric}
          </span>
        ))}
        {analysis.timeframe && (
          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
            <CalendarClock className="size-3" />
            {analysis.timeframe}
          </span>
        )}
      </div>

      {/* Multi-part sub-goals detected */}
      {analysis.subGoals.length > 1 && (
        <div className="rounded border border-sky-200 bg-white p-2 space-y-1">
          <p className="font-mono text-[10px] font-bold text-slate-600 uppercase">
            {id ? 'Impian yang terdeteksi · pisahkan dengan baris baru jika perlu' : 'Sub-goals digested from your input:'}
          </p>
          <ul className="space-y-1">
            {analysis.subGoals.map((sg, idx) => (
              <li key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-800">
                <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900">{getDimensionLabel(sg.dimension, lang)}:</strong> {sg.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Breakdown preview list */}
      <div className="rounded border border-sky-200 bg-white p-2.5 space-y-2">
        <p className="font-mono text-[10px] font-bold text-slate-600 uppercase">
          {id ? 'Pratinjau Peta Impian' : 'Dream Map Preview'}
        </p>
        <ol className="space-y-1.5">
          {(compact ? previewSteps.slice(0, 3) : previewSteps).map((step, idx) => (
            <li key={step.id} className="text-[11px] leading-snug text-slate-800">
              <span className="font-mono text-[10px] font-bold text-orange-700 mr-1">
                #{idx + 1}
              </span>
              <strong className="text-slate-900">{step.title}</strong>
              {step.dimension && (
                <span className="ml-1.5 rounded bg-slate-100 px-1 py-0.5 font-mono text-[9px] text-slate-600">
                  {getDimensionLabel(step.dimension, lang)}
                </span>
              )}
            </li>
          ))}
          {compact && previewSteps.length > 3 && (
            <li className="text-[10px] font-semibold text-slate-500">
              +{previewSteps.length - 3} {id ? 'tahap lanjutan sampai target tercapai' : 'more stages through goal completion'}
            </li>
          )}
        </ol>

        {!compact && firstStep?.actions && firstStep.actions.length > 0 && (
          <div className="border-t border-slate-100 pt-2 space-y-1">
            <p className="font-mono text-[10px] font-bold text-emerald-800 uppercase">
              {id ? 'Langkah kecil langsung siap di Tahap 1:' : 'Immediate small steps ready for Phase 1:'}
            </p>
            <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
              {firstStep.actions.slice(0, 3).map((action) => (
                <li key={action}>{action}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
