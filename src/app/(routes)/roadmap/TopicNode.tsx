import { Handle, Position } from '@xyflow/react';
import { BookOpen, Check, Flag, Sparkles } from 'lucide-react';

export default function TopicNode({ data, selected }: any) {
  const isCheckpoint = data.type === 'checkpoint';
  const horizontal = data.direction === 'LR';
  const level = typeof data.level === 'string' ? data.level : 'Step';

  return (
    <div className={`w-[292px] rounded-2xl border bg-white p-4 text-left shadow-[0_10px_30px_rgba(15,23,42,0.06)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:bg-zinc-900 ${selected ? 'border-orange-500 ring-4 ring-orange-500/10 dark:border-orange-400' : 'border-zinc-200 dark:border-white/10'}`}>
      <Handle type="target" position={horizontal ? Position.Left : Position.Top} className="!h-2.5 !w-2.5 !border-2 !border-white !bg-orange-500" />
      <div className="flex items-start gap-3">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${data.done ? 'bg-emerald-600 text-white' : isCheckpoint ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300' : 'bg-orange-50 text-orange-600 dark:bg-orange-500/20 dark:text-orange-300'}`}>
          {data.done ? <Check size={18} /> : isCheckpoint ? <Flag size={18} /> : <BookOpen size={18} />}
        </span>
        <div className="min-w-0 flex-1">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400">{level} · {isCheckpoint ? 'Milestone' : `Step ${data.stepNumber}`}</span>
          <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 text-zinc-900 dark:text-white">{data.label}</h3>
        </div>
      </div>
      {data.description && <p className="mt-3 line-clamp-2 text-xs leading-5 text-zinc-500 dark:text-zinc-400">{data.description}</p>}
      <div className="mt-4 flex items-center gap-3 border-t border-zinc-100 pt-3 text-[11px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        {data.skills?.length > 0 && <span className="flex items-center gap-1"><Sparkles size={12} /> {data.skills.length} skills</span>}
        {data.projects?.length > 0 && <span className="flex items-center gap-1"><Check size={12} /> {data.projects.length} {data.projects.length === 1 ? 'project' : 'projects'}</span>}
        <span className="ml-auto font-medium text-orange-600 dark:text-orange-400">View step →</span>
      </div>
      <Handle type="source" position={horizontal ? Position.Right : Position.Bottom} className="!h-2.5 !w-2.5 !border-2 !border-white !bg-orange-500" />
    </div>
  );
}
