
import { GoogleGenAI } from "@google/genai";
import { RecordType } from "../types";

const API_KEY = process.env.API_KEY || "";

/**
 * [보안 가이드라인 준수 확인]
 * 1. Client-Side Masking: 학생 실명은 브라우저 단에서 [학생]으로 치환되어 전송됨.
 * 2. Data Ephemerality: 입력된 데이터는 서버에 저장되지 않으며 모델 학습에 활용되지 않도록 API 설정 권장.
 * 3. Filter: 교육부 기재 금지어(부모 직업 등) 자동 필터링 지침 포함.
 *
 * AI 서버로 학생 실명을 보내지 않기 위해 익명화 처리를 수행합니다.
 */
export const generateSchoolRecord = async (
  name: string,
  activities: string,
  keywords: string,
  additionalInstructions: string = "",
  recordType: RecordType = RecordType.AUTONOMOUS,
  exampleMaterial: string = "",
  previousDraft: string = "",
  feedback: string = "",
  systemInstruction: string = "당신은 대한민국 고등학교 교사이며 생활기록부 작성 전문가입니다."
): Promise<string> => {
  if (!API_KEY) throw new Error("API Key is missing");

  // 보안을 위한 콘솔 로그 (개발자 도구에서 확인 가능)
  console.debug("[Security] 학생 실명 익명화 처리 후 AI 서버로 전송을 시작합니다.");

  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const PLACEHOLDER = "[학생]";
  
  // 실명 보호를 위한 치환 로직 (AI에게는 실명을 보내지 않음)
  const safeName = name.trim();
  const maskText = (text: string) => {
    if (!safeName || !text) return text;
    // 모든 발생 지점을 정규표현식으로 안전하게 치환
    return text.split(safeName).join(PLACEHOLDER);
  };
  
  const maskedActivities = maskText(activities);
  const maskedKeywords = maskText(keywords);
  const maskedFeedback = maskText(feedback);
  const maskedPreviousDraft = maskText(previousDraft);
  const maskedInstructions = maskText(additionalInstructions);
  const maskedExample = maskText(exampleMaterial);

  let recordContext = "";
  let byteLimit = 1500;

  switch(recordType) {
    case RecordType.AUTONOMOUS:
      recordContext = "'자율활동' 특기사항. 주로 학급 활동, 리더십, 학교 행사 참여 및 자치 활동에서의 성장을 다룸.";
      byteLimit = 1500;
      break;
    case RecordType.CAREER:
      recordContext = "'진로활동' 특기사항. 학생의 진로 탐색 과정, 전공 적합성, 진로 관련 심화 탐구 및 학술적 열정을 다룸.";
      byteLimit = 2100;
      break;
    case RecordType.BEHAVIORAL:
      recordContext = "'행동특성 및 종합의견'. 학생의 인성, 행동 특징, 성장 가능성, 학업 태도 및 대인관계에 대한 교사의 종합적인 관찰 결과.";
      byteLimit = 1500;
      break;
  }

  let prompt = "";
  
  if (previousDraft && feedback) {
    // 재작성 모드
    prompt = `
[대상 학생: ${PLACEHOLDER}]
[대상 항목: ${recordType}]
[기존 작성안]:
${maskedPreviousDraft}

[사용자 수정 요청 사항]:
"${maskedFeedback}"

위 기존 작성안을 바탕으로 사용자의 요청 사항을 반영하여 내용을 수정 및 보완해줘.
원래의 활동 내용(${maskedActivities})과 키워드(${maskedKeywords})의 맥락은 유지해야 해.

다음 지침을 엄격히 준수할 것:
1. 문체는 "~함", "~임"과 같은 개조식 명조체로 작성할 것.
2. 사용자의 수정 요청을 핵심적으로 반영할 것.
3. 바이트 제한(최대 ${byteLimit}바이트)을 준수할 것.
4. 마크다운 기호 없이 순수 텍스트만 출력할 것.
5. 학생을 지칭할 때는 반드시 '${PLACEHOLDER}'라는 표현을 사용할 것.
6. 부모의 사회·경제적 지위(직업명, 직위 등)를 암시하는 표현은 절대 포함하지 말 것.
`;
  } else {
    // 신규 작성 모드
    prompt = `
[대상 학생: ${PLACEHOLDER}]
[대상 항목: ${recordType}]
[주요 활동/특징 내용: ${maskedActivities}]
[핵심 키워드 및 역량: ${maskedKeywords}]
${maskedInstructions ? `[작성 지침: ${maskedInstructions}]` : ""}
${maskedExample ? `[참고 예시 자료]:\n${maskedExample}` : ""}

위 정보를 바탕으로 고등학교 학교생활기록부 ${recordContext}을 작성해줘.

다음 지침을 엄격히 준수할 것:
1. 문체는 "~함", "~임"과 같은 개조식 명조체로 작성할 것 (해요체 사용 금지).
2. 학생의 개별적인 특성과 구체적인 활동 과정, 성장을 구체적으로 묘사할 것.
3. 바이트 제한(최대 ${byteLimit}바이트) 내외로 풍부하게 작성하되 너무 짧지 않게 구성할 것.
4. 교육적으로 의미 있는 성찰이나 변화를 포함할 것.
5. 마크다운 기호 없이 순수 텍스트만 출력할 것.
6. 학생을 지칭할 때는 실명 대신 반드시 '${PLACEHOLDER}'라고 표현할 것.
7. 부모의 사회·경제적 지위(직업명, 직위 등)를 암시하는 표현은 절대 포함하지 말 것.
${maskedInstructions ? "8. '작성 지침'에 명시된 내용을 반드시 반영할 것." : ""}
${maskedExample ? "9. '참고 예시 자료'의 문장 수준, 표현 방식, 전문적인 용어 선택 등을 참고하여 유사한 품질로 작성할 것." : ""}
`;
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.7,
        topP: 0.9,
      },
    });

    const generatedText = response.text?.trim() || "생성된 내용이 없습니다.";
    
    // AI가 생성한 결과물에서 PLACEHOLDER를 다시 실명으로 복구
    return safeName ? generatedText.split(PLACEHOLDER).join(safeName) : generatedText;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
