import { FormEvent, useEffect, useState } from "react";
import clsx from "clsx";

import { toastAlert } from "@/utils/ToastAlert";

import { LOG_TYPES, LogType, SearchType } from "./logConfig";

export interface LogFilterValue {
  startDate: string;
  endDate: string;
  searchType: SearchType;
  keyword: string;
}

interface LogFiltersProps {
  type: LogType;
  /** 현재 적용된(URL) 조건 */
  value: LogFilterValue;
  onApply: (value: LogFilterValue) => void;
  onReset: () => void;
}

export const EMPTY_FILTER: LogFilterValue = {
  startDate: "",
  endDate: "",
  searchType: "ALL",
  keyword: "",
};

const QUICK_RANGES: { label: string; days: number | null }[] = [
  { label: "전체", days: null },
  { label: "오늘", days: 0 },
  { label: "7일", days: 7 },
  { label: "30일", days: 30 },
];

const toYmd = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** 오늘 기준 days일 전 ~ 오늘 (null이면 기간 제한 없음) */
const getQuickRange = (days: number | null): [string, string] => {
  if (days === null) return ["", ""];
  const end = new Date();
  const start = new Date(end);
  start.setDate(end.getDate() - days);
  return [toYmd(start), toYmd(end)];
};

const inputBox =
  "h-[44px] bg-white border border-grey-3 rounded-[8px] hover:border-grey-4 focus-within:border-main focus-within:ring-[3px] focus-within:ring-purple-10";

const SearchIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    className="flex-none w-[18px] h-[18px] ml-[14px] mr-[8px] text-grey-5"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

const ChevronIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="pointer-events-none absolute right-[10px] top-1/2 -translate-y-1/2 w-[14px] h-[14px] text-grey-5"
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const ResetIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-[16px] h-[16px]"
  >
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

const LogFilters = ({ type, value, onApply, onReset }: LogFiltersProps) => {
  const [draft, setDraft] = useState<LogFilterValue>(value);
  const { searchOptions } = LOG_TYPES[type];

  // 적용된 조건이 바뀌면(탭 이동, 조건 태그 삭제, 뒤로가기) 입력값도 맞춘다
  const { startDate, endDate, searchType, keyword } = value;
  useEffect(() => {
    setDraft({ startDate, endDate, searchType, keyword });
  }, [startDate, endDate, searchType, keyword]);

  const patchDraft = (patch: Partial<LogFilterValue>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const placeholder =
    draft.searchType === "ALL"
      ? `${searchOptions
          .filter((option) => option.value !== "ALL")
          .map((option) => option.label)
          .join(", ")}으로 검색`
      : `${searchOptions.find((option) => option.value === draft.searchType)?.label} 입력`;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (draft.startDate && draft.endDate && draft.startDate > draft.endDate) {
      toastAlert("시작일이 종료일보다 늦을 수 없습니다.", "warning");
      return;
    }
    onApply({ ...draft, keyword: draft.keyword.trim() });
  };

  const handleReset = () => {
    setDraft(EMPTY_FILTER);
    onReset();
  };

  const appliedTags: { key: "date" | "keyword"; label: string }[] = [];
  if (startDate || endDate) {
    appliedTags.push({ key: "date", label: `기간 ${startDate || "처음"} ~ ${endDate || "오늘"}` });
  }
  if (keyword) {
    const label = searchOptions.find((option) => option.value === searchType)?.label ?? "전체";
    appliedTags.push({ key: "keyword", label: `${label} "${keyword}"` });
  }

  const removeTag = (key: "date" | "keyword") =>
    onApply(
      key === "date"
        ? { ...value, startDate: "", endDate: "" }
        : { ...value, searchType: "ALL", keyword: "" }
    );

  return (
    <form
      autoComplete="off"
      onSubmit={handleSubmit}
      className="flex flex-col gap-[14px] px-[24px] py-[20px] bg-white border border-grey-3 rounded-[10px]"
    >
      <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-[16px]">
        <span className="p-small-bold text-grey-7">기간</span>
        <div className="flex flex-wrap items-center gap-[8px]">
          <input
            type="date"
            aria-label="시작일"
            value={draft.startDate}
            max={draft.endDate || undefined}
            onChange={(e) => patchDraft({ startDate: e.target.value })}
            className={clsx(
              inputBox,
              "w-[150px] px-[12px] p-small-regular text-black outline-none"
            )}
          />
          <span className="text-grey-5">~</span>
          <input
            type="date"
            aria-label="종료일"
            value={draft.endDate}
            min={draft.startDate || undefined}
            onChange={(e) => patchDraft({ endDate: e.target.value })}
            className={clsx(
              inputBox,
              "w-[150px] px-[12px] p-small-regular text-black outline-none"
            )}
          />
          <div className="inline-flex gap-[2px] ml-[4px] p-[3px] bg-grey-2 rounded-[8px]">
            {QUICK_RANGES.map(({ label, days }) => {
              const [rangeStart, rangeEnd] = getQuickRange(days);
              const isOn = draft.startDate === rangeStart && draft.endDate === rangeEnd;

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => patchDraft({ startDate: rangeStart, endDate: rangeEnd })}
                  className={clsx(
                    "h-[38px] px-[14px] rounded-[6px] cursor-pointer",
                    isOn
                      ? "p-small-bold text-main bg-white shadow-sm"
                      : "p-small-medium text-grey-6 hover:text-grey-7"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-[48px_minmax(0,1fr)] items-center gap-[16px]">
        <label htmlFor="log-keyword" className="p-small-bold text-grey-7">
          검색
        </label>
        <div className="flex items-center gap-[8px]">
          <div className={clsx(inputBox, "flex flex-1 items-center max-w-[620px]")}>
            <div className="relative h-full">
              <select
                aria-label="검색 항목"
                value={draft.searchType}
                onChange={(e) => patchDraft({ searchType: e.target.value as SearchType })}
                className="h-full pl-[14px] pr-[30px] appearance-none bg-transparent rounded-l-[8px] p-small-bold text-grey-7 focus:text-main outline-none cursor-pointer"
              >
                {searchOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronIcon />
            </div>
            <span className="flex-none w-[1px] h-[20px] bg-grey-3" />
            <SearchIcon />
            <input
              id="log-keyword"
              type="text"
              value={draft.keyword}
              placeholder={placeholder}
              onChange={(e) => patchDraft({ keyword: e.target.value })}
              className="flex-1 min-w-0 h-full bg-transparent p-small-regular text-black placeholder:text-grey-5 outline-none"
            />
            {draft.keyword && (
              <button
                type="button"
                aria-label="검색어 지우기"
                onClick={() => patchDraft({ keyword: "" })}
                className="grid flex-none place-items-center w-[20px] h-[20px] mr-[12px] rounded-full bg-grey-4 hover:bg-grey-6 text-white cursor-pointer"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  className="w-[10px] h-[10px]"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            )}
          </div>
          <button
            type="submit"
            className="h-[44px] min-w-[88px] px-[20px] rounded-[8px] p-small-bold text-white bg-main hover:bg-[#5c3a98] active:bg-purple-2 transition-colors cursor-pointer"
          >
            조회
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-[6px] h-[44px] px-[14px] rounded-[8px] p-small-bold text-grey-6 bg-white border border-grey-3 hover:text-grey-7 hover:border-grey-4 hover:bg-grey-1 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ResetIcon />
            초기화
          </button>
        </div>
      </div>

      {appliedTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-[8px] pt-[14px] border-t border-dashed border-grey-3">
          <span className="mr-[4px] p-12-medium text-grey-5">적용된 조건</span>
          {appliedTags.map((tag) => (
            <span
              key={tag.key}
              className="inline-flex items-center gap-[6px] h-[28px] pl-[12px] pr-[10px] rounded-[50px] p-12-medium text-main bg-purple-10"
            >
              {tag.label}
              <button
                type="button"
                aria-label="조건 삭제"
                onClick={() => removeTag(tag.key)}
                className="p-small-regular text-purple-7 hover:text-main cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="p-12-regular text-grey-6 underline cursor-pointer"
          >
            모두 지우기
          </button>
        </div>
      )}
    </form>
  );
};

export default LogFilters;
