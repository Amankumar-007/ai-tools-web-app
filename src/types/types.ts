
export interface ImprovementPoint {
  issue: string;
  suggestion: string;
  location: string;
  impact: 'High' | 'Medium' | 'Low';
}

export interface GrammarIssue {
  issue: string;
  location: string;
  originalText: string;
  correctedText: string;
  explanation: string;
}

export interface AnalysisResult {
  score: number;
  summary: string;
  strengths: string[];
  weaknesses: ImprovementPoint[];
  missingKeywords: string[];
  /** Skills the job post asks for that the resume already has, and their share in percent (only with a job description). */
  matchedKeywords?: string[];
  keywordMatch?: number;
  /** Measured checks on the resume's text (see lib/ai/resume-checks). */
  checks?: { id: string; label: string; ok: boolean; detail: string }[];
  improvementTips: string[];
  atsCompatibility: number;
  grammarAndStyleScore: number;
  experienceRelevanceScore: number;
  suggestedRoles: string[];
  layoutSuggestions?: string[];
  grammarIssues?: GrammarIssue[];
  ats100Checklist?: string[];
}
