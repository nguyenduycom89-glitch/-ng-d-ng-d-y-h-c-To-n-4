import { GoogleGenAI, Type, Modality } from "@google/genai";

/*
VITE ENV (Vercel / Vite)
*/
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
  console.warn("VITE_GEMINI_API_KEY is missing");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

/*
---------------------------------------
ANALYZE PROBLEM IMAGE
---------------------------------------
*/
export const analyzeProblemImage = async (base64Image: string): Promise<string> => {
  const instruction = `
Bạn là chuyên gia giáo dục tiểu học Việt Nam.

Hãy:
1. Trích xuất chính xác đề bài toán.
2. Phân tích sơ đồ / hình minh họa.
3. Chuyển thành đề bài hoàn chỉnh.

Chỉ trả về nội dung đề bài.
`;

  const imagePart = {
    inlineData: {
      data: base64Image.split(",")[1],
      mimeType: "image/jpeg",
    },
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ parts: [imagePart, { text: instruction }] }],
    });

    return response.text?.trim() || "Không đọc được nội dung đề.";
  } catch (error) {
    console.error(error);
    throw new Error("Không đọc được ảnh. Hãy chụp rõ hơn.");
  }
};

/*
---------------------------------------
GENERATE VISUAL PROMPT
---------------------------------------
*/
const generateVisualPrompt = async (problemText: string): Promise<string> => {
  const instruction = `
Create an image generation prompt for a 4th grade math story problem.

Rules:
- Pixar style
- colorful
- classroom friendly
- NO TEXT
- NO NUMBERS
- only visual objects

Problem:
${problemText}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ parts: [{ text: instruction }] }],
    });

    return response.text?.trim() || "";
  } catch (error) {
    console.error(error);
    throw new Error("Không tạo được mô tả hình ảnh.");
  }
};

/*
---------------------------------------
GENERATE IMAGE
---------------------------------------
*/
export const generateImageFromProblem = async (problemText: string): Promise<string> => {
  const prompt = await generateVisualPrompt(problemText);

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash-preview-image-generation",
      contents: [{ parts: [{ text: prompt }] }],
    });

    const imagePart = response.candidates
      ?.flatMap((c) => c.content?.parts || [])
      ?.find((p) => p.inlineData);

    if (!imagePart?.inlineData?.data) {
      throw new Error("No image returned");
    }

    return `data:image/png;base64,${imagePart.inlineData.data}`;
  } catch (error) {
    console.error(error);
    throw new Error("Không tạo được hình minh họa.");
  }
};

/*
---------------------------------------
TEXT TO SPEECH
---------------------------------------
*/
export const generateSpeechFromProblem = async (problemText: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [
        {
          parts: [
            {
              text: `Thầy mời các con nghe đề toán sau: ${problemText}`,
            },
          ],
        },
      ],
      config: {
        responseModalities: [Modality.AUDIO],
      },
    });

    const audioPart = response.candidates
      ?.flatMap((c) => c.content?.parts || [])
      ?.find((p) => p.inlineData);

    if (!audioPart?.inlineData?.data) {
      throw new Error("No audio");
    }

    return audioPart.inlineData.data;
  } catch (error) {
    console.error(error);
    throw new Error("Không tạo được audio.");
  }
};

/*
---------------------------------------
GENERATE SOLUTION
---------------------------------------
*/
export const generateSolutionGuidance = async (problemText: string): Promise<string> => {
  const prompt = `
Bạn là Thầy Duy dạy Toán lớp 4.

Giải bài toán theo cấu trúc:

1. Tóm tắt
2. Phân tích
3. Bài giải
4. Đáp số

Đề bài:
${problemText}
`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ parts: [{ text: prompt }] }],
    });

    return response.text?.trim() || "Chưa giải được bài.";
  } catch (error) {
    console.error(error);
    throw new Error("AI chưa giải được bài.");
  }
};

/*
---------------------------------------
NEW PROBLEMS
---------------------------------------
*/
export const generateNewExampleProblems = async (): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          parts: [
            {
              text: "Tạo 4 bài toán lớp 4 dạng toán có lời văn. Trả về JSON array.",
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error(error);
    return [];
  }
};

/*
---------------------------------------
SIMILAR PROBLEMS
---------------------------------------
*/
export const generateSimilarProblems = async (
  originalProblemText: string
): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          parts: [
            {
              text: `Tạo 3 bài toán tương tự: ${originalProblemText}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error(error);
    return [];
  }
};

/*
---------------------------------------
CHECK ANSWER
---------------------------------------
*/
export interface Feedback {
  isCorrect: boolean;
  feedbackText: string;
}

export const checkStudentAnswer = async (
  problemText: string,
  studentAnswer: string,
  studentName: string
): Promise<Feedback> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          parts: [
            {
              text: `
Chấm bài cho ${studentName}

Đề:
${problemText}

Bài làm:
${studentAnswer}

Trả về JSON:
{
"isCorrect": true/false,
"feedbackText": "nhận xét"
}
`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error(error);

    return {
      isCorrect: false,
      feedbackText: "Thầy chưa chấm được bài.",
    };
  }
};

/*
---------------------------------------
HINTS
---------------------------------------
*/
export const generateHints = async (problemText: string): Promise<string[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          parts: [
            {
              text: `Tạo 3 gợi ý giúp giải bài: ${problemText}`,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error(error);
    return [];
  }
};
