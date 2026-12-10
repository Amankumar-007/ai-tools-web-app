import React from 'react';
import TomatoLoader from './TomatoLoader';

interface ProcessingOverlayProps {
  status: 'extracting' | 'analyzing' | 'optimizing';
  onCancel?: () => void;
}

const ProcessingOverlay: React.FC<ProcessingOverlayProps> = ({ status, onCancel }) => {
  const titles = {
    extracting: 'Reading Resume...',
    analyzing: 'TomatoAI Analysis...',
    optimizing: 'Tailoring Resume...'
  };

  const descriptions = {
    extracting: 'Getting the text out of your file. It stays in your browser until you analyze it.',
    analyzing: 'Checking your resume the way a recruiter and a job portal would. Usually 10 to 40 seconds.',
    optimizing: 'Rewriting your resume using only the facts in it. Usually 10 to 40 seconds.'
  };

  return (
    <div className="fixed inset-0 bg-zinc-950/50 backdrop-blur-md z-50 flex items-center justify-center p-6">
      <div className="bg-white dark:bg-zinc-900 rounded-3xl p-10 max-w-sm w-full shadow-2xl text-center border border-zinc-100 dark:border-white/10">
        <div className="mb-8">
          <TomatoLoader />
        </div>
        <h2 className="text-2xl font-bold text-zinc-800 dark:text-white mb-2">
          {titles[status]}
        </h2>
        <p className="text-zinc-500 dark:text-zinc-400">
          {descriptions[status]}
        </p>
        <div className="mt-8 h-1.5 w-full bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
          <div className={`h-full bg-gradient-to-r from-orange-500 to-rose-500 transition-all duration-1000 ${status === 'extracting' ? 'w-1/4' :
            status === 'analyzing' ? 'w-2/3' : 'w-5/6'
            }`}></div>
        </div>
        {onCancel && <button type="button" onClick={onCancel} className="mt-6 text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">Cancel</button>}
      </div>
    </div>
  );
};

export default ProcessingOverlay;
