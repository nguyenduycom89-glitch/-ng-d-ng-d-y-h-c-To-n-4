
import { GoogleGenAI, Type, Modality } from "@google/genai";

// Ensure the API_KEY is available in the environment
if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

/**
 * Phân tích hình ảnh chụp đề bài, trích xuất văn bản và mô tả sơ đồ/hình ảnh đi kèm.
 */
export const analyzeProblemImage = async (base64Image: string): Promise<string> => {
    const instruction = `Bạn là một chuyên gia về giáo dục tiểu học tại Việt Nam. Hãy phân tích hình ảnh chụp từ sách giáo khoa Toán lớp 4 (thường là bộ Chân Trời Sáng Tạo).
Nhiệm vụ của bạn:
1. Trích xuất chính xác văn bản của đề bài toán có lời văn.
2. PHÂN TÍCH HÌNH ẢNH/SƠ ĐỒ ĐI KÈM: Nếu bài toán có sơ đồ đoạn thẳng, tia số, bảng số liệu, biểu đồ hoặc hình vẽ minh họa các đại lượng (ví dụ: hình vẽ các giỏ cam, bao gạo có ghi số...), hãy chuyển đổi các thông tin trực quan đó thành văn bản mô tả cụ thể.
   - Ví dụ: Nếu thấy sơ đồ đoạn thẳng biểu thị số gạo kho A gấp 3 lần kho B, hãy viết rõ "Biết rằng số gạo ở kho A gấp 3 lần số gạo ở kho B" vào đề bài.
3. Tổng hợp lại thành một đề bài toán hoàn chỉnh, logic và đầy đủ dữ kiện để có thể giải được.
4. Ngôn ngữ: Tiếng Việt chuẩn sư phạm lớp 4.
5. Chỉ trả về nội dung đề bài, không thêm lời dẫn ("Đây là đề bài...", "Văn bản trích xuất là...").`;

    const imagePart = {
        inlineData: {
            data: base64Image.split(',')[1],
            mimeType: 'image/jpeg',
        },
    };

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ parts: [imagePart, { text: instruction }] }],
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error analyzing image:", error);
        throw new Error("Thầy không đọc được ảnh này rõ lắm. Con hoặc giáo viên hãy chụp lại thẳng góc và đủ ánh sáng hơn nhé!");
    }
};

/**
 * Chuyển đề bài tiếng Việt sang prompt tiếng Anh cho mô hình tạo ảnh.
 */
const generateVisualPrompt = async (problemText: string): Promise<string> => {
    const instruction = `You are an expert at translating Vietnamese primary school math problems into highly detailed visual descriptions for image generation.
Your goal is to create a prompt that helps a student visualize the mathematical scenario described in the problem accurately.

Task: Create a detailed English image generation prompt based on the provided 4th-grade math problem.

Requirements for the English prompt:
1. LITERAL VISUALIZATION: Every key noun, character, and action in the problem must be present. If there are "two trucks carrying 50 bags of rice each", show two trucks and many bags of rice.
2. MATHEMATICAL RELATIONSHIPS: If the problem involves comparison (e.g., "A has 3 times more than B"), describe the scene so that one group of objects is visibly much larger or more numerous than the other.
3. CHARACTER ACCURACY: If the problem mentions specific characters (e.g., "Mai and Lan", "a farmer"), describe them clearly with appropriate clothing and expressions.
4. SETTING: Place the scene in a relevant environment (e.g., a bustling Vietnamese marketplace, a lush green rice field, a clean modern classroom, or a cozy home).
5. STYLE: Vibrant, high-quality 3D animation style (Disney/Pixar aesthetic). Soft lighting, expressive characters, and rich textures.
6. NO TEXT/NUMBERS: ABSOLUTELY NO text, numbers, or mathematical symbols. The math should be understood through the visual arrangement of objects.
7. COMPOSITION: Describe a wide-angle or medium shot that captures the whole scenario clearly.

Problem: "${problemText}"
Output only the English prompt text.`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ parts: [{ text: instruction }] }],
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error generating visual prompt:", error);
        throw new Error("Không thể tạo mô tả hình ảnh.");
    }
};

/**
 * Tạo hình ảnh minh họa từ đề bài.
 */
export const generateImageFromProblem = async (problemText: string): Promise<string> => {
    const visualPrompt = await generateVisualPrompt(problemText);
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: [{ parts: [{ text: visualPrompt }] }],
            config: {
                imageConfig: {
                    aspectRatio: "1:1"
                }
            },
        });
        
        const imagePart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (!imagePart || !imagePart.inlineData) throw new Error("No image data returned.");
        
        return `data:image/png;base64,${imagePart.inlineData.data}`;
    } catch(error) {
        console.error("Error generating image:", error);
        throw new Error("Không thể tạo hình ảnh minh họa.");
    }
};

/**
 * Tạo lời thoại âm thanh (TTS).
 */
export const generateSpeechFromProblem = async (problemText: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Thầy mời các con cùng lắng nghe đề bài toán sau đây: ${problemText}` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        
        const audioPart = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (!audioPart || !audioPart.inlineData) throw new Error("No audio data returned.");
        
        return audioPart.inlineData.data;
    } catch(error) {
        console.error("Error generating speech:", error);
        throw new Error("Không thể tạo lời thoại.");
    }
};

/**
 * Tạo hướng dẫn giải theo phong cách Thầy Duy (Sách Chân Trời Sáng Tạo).
 */
export const generateSolutionGuidance = async (problemText: string): Promise<string> => {
    const instruction = `Bạn là Thầy Duy, giáo viên dạy Toán lớp 4 tâm huyết. 
Hãy hướng dẫn giải bài toán này theo phong cách bộ sách Chân Trời Sáng Tạo.
Cấu trúc:
1. Tóm tắt (ngắn gọn).
2. Phân tích: Đặt câu hỏi gợi mở cho học sinh (ví dụ: "Để biết... trước hết Thầy trò mình cần tìm...").
3. Bài giải chi tiết: Các bước tính và lời giải mẫu.
4. Đáp số.
Xưng hô: "Thầy" và "con/các con".`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: [{ parts: [{ text: instruction + "\n\nĐề bài: " + problemText }] }],
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error generating solution:", error);
        throw new Error("Thầy chưa giải ngay được bài này, con chờ Thầy một chút nhé!");
    }
};

/**
 * Các hàm hỗ trợ khác (giữ nguyên logic gốc nhưng dùng model mới nhất).
 */
export const generateNewExampleProblems = async (): Promise<string[]> => {
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{ text: "Tạo 4 bài toán có lời văn lớp 4 đa dạng chủ đề, phù hợp sách Chân Trời Sáng Tạo. Trả về JSON array string." }] }],
        config: {
            responseMimeType: "application/json",
            responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
    });
    return JSON.parse(response.text);
};

export const generateSimilarProblems = async (originalProblemText: string): Promise<string[]> => {
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{ text: `Dựa trên bài toán: "${originalProblemText}", tạo 3 bài toán tương tự về dạng và độ khó. Trả về JSON array string.` }] }],
        config: {
            responseMimeType: "application/json",
            responseSchema: { type: Type.ARRAY, items: { type: Type.STRING }, minItems: 3, maxItems: 3 },
        },
    });
    return JSON.parse(response.text);
};

export interface Feedback { isCorrect: boolean; feedbackText: string; }
export const checkStudentAnswer = async (problemText: string, studentAnswer: string, studentName: string): Promise<Feedback> => {
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{ text: `Thầy Duy chấm bài cho ${studentName}. Đề: ${problemText}. Bài làm: ${studentAnswer}. Trả về JSON {isCorrect, feedbackText}.` }] }],
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: { isCorrect: { type: Type.BOOLEAN }, feedbackText: { type: Type.STRING } },
                required: ['isCorrect', 'feedbackText'],
            },
        },
    });
    return JSON.parse(response.text);
};

export const generateHints = async (problemText: string): Promise<string[]> => {
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [{ parts: [{ text: `Tạo 3 gợi ý từng bước để giải bài này mà không cho đáp án. Đề: ${problemText}. Trả về JSON array string.` }] }],
        config: {
            responseMimeType: "application/json",
            responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
    });
    return JSON.parse(response.text);
};
