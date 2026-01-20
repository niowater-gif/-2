
import * as pdfjs from 'pdfjs-dist';
import mammoth from 'mammoth';

// Set up worker for PDF.js using ESM.sh CDN
pdfjs.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs`;

export const extractTextFromFile = async (file: File): Promise<string> => {
  const extension = file.name.split('.').pop()?.toLowerCase();

  switch (extension) {
    case 'pdf':
      return await extractTextFromPdf(file);
    case 'docx':
    case 'doc':
      return await extractTextFromDocx(file);
    case 'txt':
      return await extractTextFromTxt(file);
    case 'hwp':
      // HWP binary format is extremely complex to parse pure client-side.
      // Most users in Korea know to save as PDF/DOCX for compatibility.
      throw new Error('HWP 파일은 브라우저에서 직접 읽기가 어렵습니다. PDF로 저장하여 업로드하거나 내용을 복사해서 붙여넣어주세요.');
    default:
      throw new Error('지원하지 않는 파일 형식입니다. (PDF, DOCX, TXT 지원)');
  }
};

const extractTextFromPdf = async (file: File): Promise<string> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
    const pdf = await loadingTask.promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map((item: any) => item.str).join(' ');
      fullText += pageText + '\n';
    }

    return fullText.trim();
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error('PDF 파일을 분석하는 중 오류가 발생했습니다.');
  }
};

const extractTextFromDocx = async (file: File): Promise<string> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value.trim();
  } catch (error) {
    console.error('DOCX parsing error:', error);
    throw new Error('Word 파일을 분석하는 중 오류가 발생했습니다.');
  }
};

const extractTextFromTxt = async (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve((e.target?.result as string).trim());
    reader.onerror = () => reject(new Error('TXT 파일을 읽는 중 오류가 발생했습니다.'));
    reader.readAsText(file);
  });
};
