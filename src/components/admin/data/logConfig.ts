export type LogType = "view" | "access";

export type SearchType = "ALL" | "NICKNAME" | "EMAIL" | "TITLE";

/** 검색어 하이라이트 대상 필드 */
export type HighlightKey = "nickname" | "email" | "title";

export const PAGE_SIZES = [20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 20;

interface SearchOption {
  value: SearchType;
  label: string;
  /** 이 항목으로 검색할 때 하이라이트할 필드 (ALL은 나머지 항목 전부) */
  highlightKey?: HighlightKey;
}

interface LogTypeConfig {
  /** 좌측 메뉴 그룹명 */
  group: string;
  title: string;
  searchOptions: SearchOption[];
}

const USER_SEARCH_OPTIONS: SearchOption[] = [
  { value: "NICKNAME", label: "닉네임", highlightKey: "nickname" },
  { value: "EMAIL", label: "이메일", highlightKey: "email" },
];

export const LOG_TYPES: Record<LogType, LogTypeConfig> = {
  view: {
    group: "열람 데이터",
    title: "대본 열람 기록",
    searchOptions: [
      { value: "ALL", label: "전체" },
      ...USER_SEARCH_OPTIONS,
      { value: "TITLE", label: "작품 제목", highlightKey: "title" },
    ],
  },
  access: {
    group: "사용자 데이터",
    title: "접속 기록",
    searchOptions: [{ value: "ALL", label: "전체" }, ...USER_SEARCH_OPTIONS],
  },
};

export const LOG_TYPE_ORDER: LogType[] = ["view", "access"];

export const isSearchTypeOf = (type: LogType, value: string | null): value is SearchType =>
  LOG_TYPES[type].searchOptions.some((option) => option.value === value);

/** 검색 항목에 해당하는 하이라이트 필드 목록 */
export const getHighlightKeys = (type: LogType, searchType: SearchType): HighlightKey[] =>
  LOG_TYPES[type].searchOptions
    .filter((option) => searchType === "ALL" || option.value === searchType)
    .flatMap((option) => (option.highlightKey ? [option.highlightKey] : []));
