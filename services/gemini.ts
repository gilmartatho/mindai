import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ChatMessage } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

// Helper to extract Video ID from URL (Robust Version)
export const extractVideoId = (url: string): string | null => {
  if (!url) return null;
  // Handles standard URLs, short URLs, embeds, and various parameters
  const regExp = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = url.trim().match(regExp);
  return match ? match[1] : null;
};

export const analyzeVideoContent = async (
  videoUrl: string, 
  manualTranscript?: string
): Promise<{ summary: string; details: string; title: string }> => {
  
  const modelId = "gemini-2.5-flash"; 

  // Clean the URL to ensuring the AI Search tool gets the canonical version
  const videoId = extractVideoId(videoUrl);
  const cleanUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : videoUrl;

  let prompt = "";
  
  if (cleanUrl) {
    prompt = `
      Analise o seguinte vídeo do YouTube: ${cleanUrl}.
      ${manualTranscript ? `Além do vídeo, considere esta transcrição/texto fornecido pelo usuário: "${manualTranscript}"` : ''}

      Tarefa:
      1. Identifique o título do vídeo e o tópico principal.
      2. Forneça um resumo abrangente e detalhado do conteúdo EM PORTUGUÊS (PT-BR).
      3. Liste os principais detalhes, pontos-chave ou fatos interessantes extraídos.
    `;
  } else if (manualTranscript) {
    prompt = `
      Analise o seguinte texto fornecido pelo usuário:
      "${manualTranscript}"

      Tarefa:
      1. Gere um título adequado baseado no conteúdo do texto.
      2. Forneça um resumo abrangente e detalhado EM PORTUGUÊS (PT-BR).
      3. Liste os principais detalhes e pontos-chave.
    `;
  } else {
    throw new Error("Nenhum conteúdo (URL ou Texto) fornecido para análise.");
  }

  prompt += `
    Formato de Saída Obrigatório (JSON):
    {
      "title": "Título",
      "summary": "Um resumo detalhado em português...",
      "details": "Pontos chave em formato markdown bullet points..."
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        tools: cleanUrl ? [{ googleSearch: {} }] : undefined, // Only search if there is a URL context or specifically needed
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            details: { type: Type.STRING }
          },
          required: ["title", "summary", "details"]
        } as Schema
      }
    });

    let text = response.text;
    if (!text) throw new Error("Sem resposta da IA");

    // Clean up Markdown code blocks if the model includes them despite responseMimeType
    text = text.replace(/```json\n?|\n?```/g, "").trim();

    try {
      return JSON.parse(text);
    } catch (parseError) {
      console.warn("JSON Parse failed, attempting fallback parsing or raw text usage", text);
      // Fallback: If strict JSON fails, try to construct a valid object from the raw text
      return {
        title: "Análise de Conteúdo",
        summary: text,
        details: "Não foi possível estruturar os detalhes separadamente."
      };
    }

  } catch (error) {
    console.error("Analysis failed:", error);
    throw error;
  }
};

export const sendChatMessage = async (
  history: ChatMessage[],
  newMessage: string,
  videoContext: { url?: string; summary: string; details: string; transcript?: string }
): Promise<string> => {
  
  const modelId = "gemini-2.5-flash";

  const systemInstruction = `
    Você é um assistente de IA útil.
    ${videoContext.url ? `Você está discutindo este vídeo: ${videoContext.url}` : 'Você está discutindo um texto fornecido pelo usuário.'}
    
    Resumo do Contexto: ${videoContext.summary}
    Detalhes do Contexto: ${videoContext.details}
    ${videoContext.transcript ? `Texto/Transcrição Completa: ${videoContext.transcript}` : ''}

    Responda às perguntas do usuário especificamente sobre este conteúdo EM PORTUGUÊS.
    Se a resposta não estiver no contexto fornecido, use seu conhecimento interno ou admita que não sabe, mas tente inferir a partir do resumo.
    Mantenha as respostas concisas e úteis.
  `;
  
  const contents = [
    ...history.map(m => ({
      role: m.role,
      parts: [{ text: m.text }]
    })),
    {
      role: 'user',
      parts: [{ text: newMessage }]
    }
  ];

  const result = await ai.models.generateContent({
    model: modelId,
    contents: contents,
    config: {
      systemInstruction: systemInstruction
    }
  });

  return result.text || "Desculpe, não consegui gerar uma resposta.";
};