import React, { useState, useRef } from 'react';
import { extractTextFromPdf } from '@/services/pdfService';

interface SummarizationFileUploaderProps {
  onFileProcessed: (text: string, fileType: 'pdf' | 'text', fileName: string) => void;
  onError: (error: string) => void;
  disabled?: boolean;
}

const SummarizationFileUploader: React.FC<SummarizationFileUploaderProps> = ({ 
  onFileProcessed, 
  onError, 
  disabled 
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePdfExtraction = async (file: File): Promise<string> => {
    return await extractTextFromPdf(file);
  };

  const extractTextFromTextFile = async (file: File): Promise<string> => {
    return await file.text();
  };

  const processFile = async (file: File) => {
    if (disabled || isProcessing) return;

    setIsProcessing(true);
    
    try {
      let text: string;
      let fileType: 'pdf' | 'text';

      if (file.type === 'application/pdf') {
        fileType = 'pdf';
        text = await handlePdfExtraction(file);
      } else if (file.type.startsWith('text/') || file.name.endsWith('.txt')) {
        fileType = 'text';
        text = await extractTextFromTextFile(file);
      } else {
        throw new Error('Unsupported file type. Please upload PDF or text files.');
      }

      if (!text || text.length < 10) {
        throw new Error('Could not extract enough text from the file. It might be empty or corrupted.');
      }

      onFileProcessed(text, fileType, file.name);
    } catch (error) {
      onError((error instanceof Error && error.message) || 'Failed to process file');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;

    const file = e.dataTransfer.files[0];
    if (file) {
      processFile(file);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && !disabled) {
      processFile(file);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative border-2 border-dashed rounded-[1.25rem] px-6 py-12 sm:p-12 transition-all duration-200 text-center ${
        isDragging
          ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/20'
          : 'border-zinc-200 hover:border-zinc-300 dark:border-white/10 dark:hover:border-white/20'
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      onClick={() => !disabled && !isProcessing && fileInputRef.current?.click()}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileInputChange}
        accept=".pdf,.txt,text/*"
        className="hidden"
        disabled={disabled}
      />
      
      <div className="flex flex-col items-center">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${
          isProcessing 
            ? 'bg-orange-100 dark:bg-orange-900/30' 
            : 'bg-orange-50 dark:bg-orange-900/20'
        }`}>
          {isProcessing ? (
            <div className="w-8 h-8 border-2 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <svg className="w-8 h-8 text-orange-600 dark:text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          )}
        </div>
        <h3 className="text-xl font-semibold text-zinc-800 dark:text-white mb-2">
          {isProcessing ? 'Processing File...' : 'Upload Document for Summarization'}
        </h3>
        <p className="text-zinc-500 dark:text-zinc-400 mb-6 max-w-xs mx-auto">
          {isProcessing 
            ? 'Extracting text from your file...'
            : 'Drag and drop PDF or text files here, or click to browse files.'
          }
        </p>
        <button
          disabled={disabled || isProcessing}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isProcessing ? 'Processing...' : 'Select Files'}
        </button>
        <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-4">
          Supported formats: PDF, TXT, and other text files
        </p>
      </div>
    </div>
  );
};

export default SummarizationFileUploader;
