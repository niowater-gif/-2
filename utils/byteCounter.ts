
/**
 * NEIS (나이스) 기준 바이트 계산
 * 한글 3바이트, 영문/숫자/기호 1바이트 (UTF-8 기준)
 */
export const countBytes = (str: string): number => {
  if (!str) return 0;
  let bytes = 0;
  for (let i = 0; i < str.length; i++) {
    const charCode = str.charCodeAt(i);
    if (charCode <= 0x7f) {
      bytes += 1;
    } else if (charCode <= 0x7ff) {
      bytes += 2;
    } else if (charCode <= 0xffff) {
      bytes += 3;
    } else {
      bytes += 4;
    }
  }
  return bytes;
};

export const truncateByBytes = (str: string, maxBytes: number): string => {
  let bytes = 0;
  let result = '';
  for (let i = 0; i < str.length; i++) {
    const char = str[i];
    const charCode = char.charCodeAt(0);
    let charBytes = 0;
    if (charCode <= 0x7f) charBytes = 1;
    else if (charCode <= 0x7ff) charBytes = 2;
    else if (charCode <= 0xffff) charBytes = 3;
    else charBytes = 4;

    if (bytes + charBytes > maxBytes) break;
    bytes += charBytes;
    result += char;
  }
  return result;
};
