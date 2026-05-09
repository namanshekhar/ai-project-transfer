import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.post("/openai", async (req, res) => {
  const { messages, model = "gpt-5.4" } = req.body as {
    messages: { role: "user" | "assistant" | "system"; content: string }[];
    model?: string;
  };

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = await openai.chat.completions.create({
      model,
      max_completion_tokens: 8192,
      messages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log?.error(err, "OpenAI chat error");
    res.write(`data: ${JSON.stringify({ error: "Failed to get response from OpenAI" })}\n\n`);
    res.end();
  }
});

router.post("/anthropic", async (req, res) => {
  const { messages, model = "claude-sonnet-4-6" } = req.body as {
    messages: { role: "user" | "assistant"; content: string }[];
    model?: string;
  };

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    const stream = anthropic.messages.stream({
      model,
      max_tokens: 8192,
      messages,
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        res.write(`data: ${JSON.stringify({ content: event.delta.text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log?.error(err, "Anthropic chat error");
    res.write(`data: ${JSON.stringify({ error: "Failed to get response from Claude" })}\n\n`);
    res.end();
  }
});

router.post("/transcribe", async (req, res) => {
  const { audioBase64, mimeType = "audio/webm" } = req.body as {
    audioBase64: string;
    mimeType?: string;
  };

  try {
    const buffer = Buffer.from(audioBase64, "base64");
    const { speechToText } = await import(
      "@workspace/integrations-openai-ai-server/audio"
    );
    const transcript = await speechToText(buffer, mimeType.includes("webm") ? "webm" : "mp4");
    res.json({ transcript });
  } catch (err) {
    req.log?.error(err, "Transcription error");
    res.status(500).json({ error: "Transcription failed" });
  }
});

router.get("/news", async (req, res) => {
  try {
    const today = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

    const response = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 2000,
      messages: [
        {
          role: "system",
          content:
            "You are a tech and AI news curator. Generate a JSON array of 8 current and relevant news items about AI, technology, and digital creativity. Return ONLY valid JSON, no markdown.",
        },
        {
          role: "user",
          content: `Generate 8 news headlines for ${today}. Return a JSON array where each item has: title (string), summary (string, 2 sentences), category (one of: AI, Technology, Video, Image, Tools, Business), readTime (string like "2 min read"), trending (boolean).`,
        },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "[]";
    const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const news = JSON.parse(cleaned);
    res.json({ news, date: today });
  } catch (err) {
    req.log?.error(err, "News fetch error");
    res.status(500).json({ error: "Failed to fetch news", news: [] });
  }
});

export default router;
