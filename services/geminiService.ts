import { GoogleGenAI, Type, Modality } from "@google/genai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateImageFromProblem = async (problemText: string): Promise<string> => {

  const prompt = `
Create a Pixar style illustration for this math problem:

${problemText}

Rules:
- colorful
- classroom friendly
- NO TEXT
- NO NUMBERS
`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: [{ parts: [{ text: prompt }] }]
  });

  const imagePart = response.candidates
    ?.flatMap(c => c.content?.parts || [])
    ?.find(p => p.inlineData);

  if (!imagePart?.inlineData?.data) {
    throw new Error("Không tạo được hình minh họa.");
  }

  return `data:image/png;base64,${imagePart.inlineData.data}`;
};
