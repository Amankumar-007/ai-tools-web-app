const pendingPromptKey = "pending_prompt";

export function savePendingPrompt(prompt: string) {
  try {
    localStorage.setItem(pendingPromptKey, prompt);
  } catch {
    // Storage can be disabled by the browser.
  }
}

export function takePendingPrompt() {
  try {
    const prompt = localStorage.getItem(pendingPromptKey);
    if (prompt !== null) localStorage.removeItem(pendingPromptKey);
    return prompt;
  } catch {
    return null;
  }
}
