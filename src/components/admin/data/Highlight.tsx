import { ReactNode } from "react";

interface HighlightProps {
  text: string;
  keyword: string;
}

/** text 안의 keyword(대소문자 무시)를 <mark>로 강조 */
const Highlight = ({ text, keyword }: HighlightProps) => {
  if (!keyword) return <>{text}</>;

  const lowerText = text.toLowerCase();
  const lowerKeyword = keyword.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let index = lowerText.indexOf(lowerKeyword);

  while (index !== -1) {
    if (index > cursor) parts.push(text.slice(cursor, index));
    parts.push(
      <mark key={index} className="px-[1px] rounded-[2px] bg-purple-9 text-inherit">
        {text.slice(index, index + keyword.length)}
      </mark>
    );
    cursor = index + keyword.length;
    index = lowerText.indexOf(lowerKeyword, cursor);
  }
  parts.push(text.slice(cursor));

  return <>{parts}</>;
};

export default Highlight;
