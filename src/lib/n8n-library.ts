import 'server-only';

import fs from 'fs/promises';
import path from 'path';

/** The n8n template library, read from the files in public/data. Used by the list API and by the AI template finder. */

export interface TemplateInfo {
  id: string; name: string; description: string; category: string; fileName: string;
  nodeCount: number; integrations: string[]; path: string; tags: string[];
}
type Located = TemplateInfo & { file: string };

const templatesDir = () => path.join(process.cwd(), 'public', 'data', 'n8n-templates');

/** The template files only change with a deployment, so the list is built once per server instance. */
let cached: Promise<Located[]> | null = null;

async function build(): Promise<Located[]> {
  const directories = (await fs.readdir(templatesDir(), { withFileTypes: true })).filter((entry) => entry.isDirectory());
  const templates: Located[] = [];
  for (const categoryDir of directories) {
    const files = (await fs.readdir(path.join(templatesDir(), categoryDir.name))).filter((file) => file.endsWith('.json'));
    for (const file of files) {
      const filePath = path.join(templatesDir(), categoryDir.name, file);
      let jsonData: any;
      try { jsonData = JSON.parse(await fs.readFile(filePath, 'utf-8')); } catch (error) {
        console.error(`n8n template ${categoryDir.name}/${file} could not be read:`, error instanceof Error ? error.message : error);
        continue;
      }
      // Extract basic info from the JSON
      const nodes: Array<{ type?: string }> = Array.isArray(jsonData.nodes) ? jsonData.nodes : [];
      const integrations = [...new Set(nodes.flatMap((node) => {
        if (typeof node?.type !== 'string') return [];
        const name = node.type.split('.').at(-1) ?? '';
        if (!name || /^(stickyNote|code|set|if|switch|merge|noOp|manualTrigger|scheduleTrigger|splitInBatches)$/i.test(name)) return [];
        return [name.replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase())];
      }))];
      templates.push({
        file: filePath,
        id: file.replace('.json', '').toLowerCase().replace(/[^a-z0-9]/g, '-'),
        name: jsonData.name || file.replace('.json', '').replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
        description: extractDescription(jsonData, file),
        category: mapDirectoryNameToCategory(categoryDir.name),
        fileName: file,
        nodeCount: nodes.filter((node) => typeof node?.type === 'string' && !node.type.endsWith('.stickyNote')).length,
        integrations,
        // The workflow itself is not in the list (all of them together are several MB): the page fetches one file when
        // someone copies or downloads it.
        path: `/data/n8n-templates/${encodeURIComponent(categoryDir.name)}/${encodeURIComponent(file)}`,
        tags: generateTags(file, jsonData.name || '', categoryDir.name)
      });
    }
  }
  return templates;
}

function load(): Promise<Located[]> {
  cached ??= build().catch((error) => { cached = null; throw error; });
  return cached;
}

export async function listTemplates(): Promise<TemplateInfo[]> {
  return (await load()).map(({ file: _file, ...info }) => info);
}

/** One template and its workflow, looked up by the public path from the list (so only library files can be opened). */
export async function openTemplate(publicPath: string): Promise<{ info: TemplateInfo; workflow: any } | null> {
  const found = (await load()).find((template) => template.path === publicPath);
  if (!found) return null;
  const { file, ...info } = found;
  return { info, workflow: JSON.parse(await fs.readFile(file, 'utf-8')) };
}

function extractDescription(jsonData: any, fileName: string): string {
  // Try to extract description from the workflow data
  if (jsonData.nodes && jsonData.nodes.length > 0) {
    // Look for description in nodes or other metadata
    const descriptionNode = jsonData.nodes.find((node: any) => 
      typeof node?.parameters?.description === 'string' && node.parameters.description.trim()
    );
    if (descriptionNode) {
      return descriptionNode.parameters.description.trim().replace(/^=+\s*/, '').slice(0, 240);
    }
  }
  
  // Fallback descriptions based on filename and directory
  const name = jsonData.name || fileName;
  const lowerName = name.toLowerCase();
  
  if (lowerName.includes('gmail') || lowerName.includes('email')) {
    return 'AI-powered email automation that processes messages, categorizes content, drafts responses, and manages email workflows.';
  }
  if (lowerName.includes('marketing') || lowerName.includes('newsletter')) {
    return 'AI automation for marketing tasks including content creation, newsletter generation, and campaign management.';
  }
  if (lowerName.includes('dental')) {
    return 'AI-powered voice agent for dental practices that handles appointment scheduling and patient management.';
  }
  if (lowerName.includes('whatsapp')) {
    return 'AI-powered WhatsApp chatbot for customer service with personalized responses and automation.';
  }
  if (lowerName.includes('web') && lowerName.includes('develop')) {
    return 'AI-powered web development agent that can scrape websites, analyze content, and build modern web applications.';
  }
  if (lowerName.includes('scrap')) {
    return 'AI workflow for scraping web content and transforming it into structured data for analysis and processing.';
  }
  if (lowerName.includes('twitter') || lowerName.includes('social')) {
    return 'AI automation for social media monitoring, content generation, and intelligent engagement.';
  }
  if (lowerName.includes('seo')) {
    return 'AI-powered SEO optimization tool that generates optimized content and improves search rankings.';
  }
  if (lowerName.includes('video')) {
    return 'AI automation for video content creation, editing, and optimization across multiple platforms.';
  }
  if (lowerName.includes('image')) {
    return 'AI-powered image processing and generation workflow for creating and optimizing visual content.';
  }
  if (lowerName.includes('voice') || lowerName.includes('audio')) {
    return 'AI voice automation for speech-to-text, text-to-speech, and voice assistant workflows.';
  }
  if (lowerName.includes('chatbot')) {
    return 'AI chatbot automation for customer service, lead generation, and interactive conversations.';
  }
  
  return 'AI automation workflow template for n8n.';
}

function mapDirectoryNameToCategory(directoryName: string): string {
  const categoryMap: Record<string, string> = {
    'AI_Research_RAG_and_Data_Analysis': 'AI Research & Data Analysis',
    'Airtable': 'Database & Storage',
    'Database_and_Storage': 'Database & Storage',
    'Discord': 'Social Media',
    'Forms_and_Surveys': 'Forms & Surveys',
    'Gmail_and_Email_Automation': 'Email Automation',
    'Google_Drive_and_Google_Sheets': 'Google Workspace',
    'HR_and_Recruitment': 'HR & Recruitment',
    'Instagram_Twitter_Social_Media': 'Social Media',
    'Notion': 'Productivity',
    'OpenAI_and_LLMs': 'AI & LLMs',
    'Other': 'Other',
    'Other_Integrations_and_Use_Cases': 'Other',
    'PDF_and_Document_Processing': 'Document Processing',
    'Slack': 'Communication',
    'Telegram': 'Social Media',
    'WhatsApp': 'Social Media',
    'WordPress': 'CMS',
    'devops': 'DevOps'
  };
  
  return categoryMap[directoryName] || directoryName.replace(/_/g, ' ');
}

function generateTags(filename: string, name: string, category: string): string[] {
  const tags: string[] = [];
  const lowerName = name.toLowerCase();
  const lowerFilename = filename.toLowerCase();
  const lowerCategory = category.toLowerCase();
  
  // Add category as a tag
  tags.push(lowerCategory.replace(/[^a-z0-9]/g, '-'));
  
  // Common tags
  if (lowerName.includes('ai') || lowerFilename.includes('ai') || lowerCategory.includes('ai')) {
    tags.push('ai');
  }
  if (lowerName.includes('automation') || lowerFilename.includes('automation')) {
    tags.push('automation');
  }
  if (lowerName.includes('agent') || lowerFilename.includes('agent')) {
    tags.push('agent');
  }
  
  // Service-specific tags
  if (lowerName.includes('gmail') || lowerFilename.includes('gmail') || lowerCategory.includes('gmail')) {
    tags.push('gmail', 'email');
  }
  if (lowerName.includes('whatsapp') || lowerFilename.includes('whatsapp') || lowerCategory.includes('whatsapp')) {
    tags.push('whatsapp', 'chatbot');
  }
  if (lowerName.includes('twitter') || lowerFilename.includes('twitter') || lowerCategory.includes('twitter')) {
    tags.push('twitter', 'social-media');
  }
  if (lowerName.includes('newsletter') || lowerFilename.includes('newsletter')) {
    tags.push('newsletter', 'content', 'email');
  }
  if (lowerName.includes('scrap') || lowerFilename.includes('scrap')) {
    tags.push('scraping', 'data');
  }
  if (lowerName.includes('marketing') || lowerFilename.includes('marketing')) {
    tags.push('marketing');
  }
  if (lowerName.includes('web') || lowerFilename.includes('web')) {
    tags.push('web', 'development');
  }
  if (lowerName.includes('dental') || lowerFilename.includes('dental')) {
    tags.push('healthcare', 'dental');
  }
  if (lowerName.includes('video') || lowerFilename.includes('video')) {
    tags.push('video', 'content');
  }
  if (lowerName.includes('seo') || lowerFilename.includes('seo')) {
    tags.push('seo', 'content');
  }
  if (lowerName.includes('openai') || lowerFilename.includes('openai') || lowerCategory.includes('openai')) {
    tags.push('openai');
  }
  if (lowerName.includes('llm') || lowerFilename.includes('llm') || lowerCategory.includes('llm')) {
    tags.push('llm');
  }
  if (lowerName.includes('discord') || lowerCategory.includes('discord')) {
    tags.push('discord');
  }
  if (lowerName.includes('slack') || lowerCategory.includes('slack')) {
    tags.push('slack');
  }
  if (lowerName.includes('telegram') || lowerCategory.includes('telegram')) {
    tags.push('telegram');
  }
  if (lowerName.includes('notion') || lowerCategory.includes('notion')) {
    tags.push('notion');
  }
  if (lowerName.includes('airtable') || lowerCategory.includes('airtable')) {
    tags.push('airtable');
  }
  if (lowerName.includes('wordpress') || lowerCategory.includes('wordpress')) {
    tags.push('wordpress');
  }
  if (lowerName.includes('pdf') || lowerCategory.includes('pdf')) {
    tags.push('pdf');
  }
  if (lowerName.includes('hr') || lowerCategory.includes('hr')) {
    tags.push('hr');
  }
  
  return [...new Set(tags)];
}
