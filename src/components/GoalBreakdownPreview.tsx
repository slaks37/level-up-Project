import {dreamInterview} from '../engine/dreamCoach';
import React, { useMemo } from 'react';
import { CalendarClock, CheckCircle2, Layers, Sparkles, Target } from 'lucide-react';
import type { DailyBreakdown, Language } from '../types';
import { analyzeGoalText, getGoalDomainLabel } from '../engine/goalBreakdown';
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
  lang,
  compact = false,
}) => {
  const id = lang === 'id';
  const trimmed = goal.trim();

  const analysis = useMemo(
    () => analyzeGoalText(trimmed, profession, lang),
    [trimmed, profession, lang]
  );

  if (analysis.subGoals.length > 10) return <p role="alert">{id ? 'Pilih maksimal 10 impian untuk peta ini.' : 'Choose up to 10 dreams for this map.'}</p>;
  if (trimmed.length < 4) {
    return (
      <div className="mt-2 rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
        {id
          ? 'Tulis satu impian per baris. Level Up Coach akan menanyakan titik awalmu untuk masing-masing impian.'
          : 'Write one dream per line. Level Up Coach will ask where you are starting for each dream.'}
      </div>
    );
  }



  return (
    <div className="mt-2.5 rounded-lg border border-sky-300 bg-sky-50/70 p-3 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className="inline-flex items-center gap-1.5 font-hud font-bold text-sky-950">
          <Sparkles className="size-3.5 text-orange-500" />
          {id ? 'Rencana per impian' : 'Your dreams'}
        </span>
        <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-sky-900 border border-sky-200">
          {analysis.subGoals.length} {id ? 'impian' : 'goals'}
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

      <div className="rounded-lg border border-sky-200 bg-white p-3">
        <strong>{id?'Pertanyaan pertama di Peta Impian':'First question in your Dream Map'}</strong>
        {analysis.subGoals.slice(0,compact ? 1 : undefined).map(sg=>
          <p key={sg.text} className="mt-2">{dreamInterview(sg.text,{},lang).next?.text}</p>)}
        <p className="mt-2 text-teal-800">{id?'Jawab di Peta Impian untuk mendapatkan langkah yang sesuai dengan kondisimu.':'Answer in your Dream Map to tailor your next steps.'}</p>
      </div>
    </div>
  );
};
