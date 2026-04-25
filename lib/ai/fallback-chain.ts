interface AIProviderConfig {
  name: string;
  url: string;
  apiKeyEnv: string;
  buildRequest: (prompt: string, systemPrompt: string) => object;
  extractResponse: (data: unknown) => string;
}

const PROVIDERS: AIProviderConfig[] = [
  {
    name: "Groq",
    url: "https://api.groq.com/openai/v1/chat/completions",
    apiKeyEnv: "GROQ_API_KEY",
    buildRequest: (prompt, systemPrompt) => ({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    extractResponse: (data: any) =>
      data?.choices?.[0]?.message?.content ?? "",
  },
  {
    name: "Gemini",
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent",
    apiKeyEnv: "GEMINI_API_KEY",
    buildRequest: (prompt, systemPrompt) => ({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
    }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    extractResponse: (data: any) =>
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "",
  },
  {
    name: "Cohere",
    url: "https://api.cohere.com/v2/chat",
    apiKeyEnv: "COHERE_API_KEY",
    buildRequest: (prompt, systemPrompt) => ({
      model: "command-r-plus",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1024,
    }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    extractResponse: (data: any) =>
      data?.message?.content?.[0]?.text ?? "",
  },
];

export async function callAI(
  prompt: string,
  systemPrompt: string
): Promise<{ response: string; provider: string }> {
  const errors: string[] = [];

  for (const provider of PROVIDERS) {
    const apiKey = process.env[provider.apiKeyEnv];
    if (!apiKey) {
      errors.push(`${provider.name}: no API key`);
      continue;
    }

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      let url = provider.url;

      if (provider.name === "Gemini") {
        url = `${provider.url}?key=${apiKey}`;
      } else if (provider.name === "Cohere") {
        headers["Authorization"] = `Bearer ${apiKey}`;
      } else {
        headers["Authorization"] = `Bearer ${apiKey}`;
      }

      const res = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify(provider.buildRequest(prompt, systemPrompt)),
      });

      if (!res.ok) {
        const text = await res.text();
        errors.push(`${provider.name}: ${res.status} ${text.slice(0, 200)}`);
        continue;
      }

      // Limit response size to prevent memory exhaustion
      const MAX_RESPONSE_SIZE = 50_000; // 50KB max
      const rawText = await res.text();
      if (rawText.length > MAX_RESPONSE_SIZE) {
        errors.push(`${provider.name}: response too large (${rawText.length} bytes)`);
        continue;
      }
      const data = JSON.parse(rawText);
      const response = provider.extractResponse(data);

      if (response) {
        return { response, provider: provider.name };
      }

      errors.push(`${provider.name}: empty response`);
    } catch (err) {
      errors.push(
        `${provider.name}: ${err instanceof Error ? err.message : "unknown error"}`
      );
    }
  }

  return {
    response: `All AI providers failed. Errors: ${errors.join("; ")}`,
    provider: "none",
  };
}
