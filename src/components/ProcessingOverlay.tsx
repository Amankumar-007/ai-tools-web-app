import React from 'react';
import TomatoLoader from './TomatoLoader';

interface ProcessingOverlayProps {
  status: 'extracting' | 'structuring' | 'analyzing' | 'optimizing';
}

const ProcessingOverlay: React.FC<ProcessingOverlayProps> = ({ status }) => {
  const titles = {
    extracting: 'Reading Resume...',
    structuring: 'Structuring Data...',
    analyzing: 'TomatoAI Analysis...',
    optimizing: 'Tailoring Resume...'
  };

  const descriptions = {
    extracting: 'Extracting text and content from your PDF file.',
    structuring: 'Parsing your resume into a structured JSON format for precise AI analysis.',
    analyzing: 'TomatoAI is evaluating your structured profile against modern industry standards.',
    optimizing: 'TomatoAI is crafting a perfectly tailored version for your target role.'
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
            status === 'structuring' ? 'w-2/4' :
              status === 'analyzing' ? 'w-3/4' : 'w-full'
            }`}></div>
        </div>
      </div>
    </div>
  );
};

export default ProcessingOverlay;
