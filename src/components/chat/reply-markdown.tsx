'use client';

import { useMemo } from 'react';
import TomatoMarkdown from '@/components/TomatoMarkdown';
import { settleMarkdown, splitBlocks } from '@/lib/streaming-markdown';

/**
 * A chat reply, formatted the same way while it is being written and when it is finished.
 *
 * While `writing`, finished paragraphs, tables and code blocks keep their rendering (TomatoMarkdown is memoised), so only
 * the last block is redrawn as words arrive. Both states use this one component on purpose: loading a second one when
 * the reply ends would blank the message for a moment and throw the reader back to the top.
 */
export default function ReplyMarkdown({ text, writing = false }: { text: string; writing?: boolean }) {
  const blocks = useMemo(() => (writing ? splitBlocks(settleMarkdown(text)) : [text]), [text, writing]);
  return <>{blocks.map((block, index) => <TomatoMarkdown key={index} content={block} />)}</>;
}
