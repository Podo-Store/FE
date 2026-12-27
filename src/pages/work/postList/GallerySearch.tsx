import { useRef, useState } from "react";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ErrorOutlineRoundedIcon from "@mui/icons-material/ErrorOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

const RECENT_SEARCHES_KEY = "podo-recent-searches";
const MAX_RECENT_SEARCHES = 10;

const getRecentSearches = (): string[] => {
  try {
    const stored = JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY) ?? "[]");
    return Array.isArray(stored)
      ? stored.filter((keyword): keyword is string => typeof keyword === "string")
      : [];
  } catch {
    return [];
  }
};

type GallerySearchProps = {
  onSubmit: (keyword: string) => void;
};

const GallerySearch = ({ onSubmit }: GallerySearchProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [keyword, setKeyword] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>(getRecentSearches);

  const saveRecentSearch = (value: string) => {
    const next = [value, ...recentSearches.filter((item) => item !== value)].slice(
      0,
      MAX_RECENT_SEARCHES
    );
    setRecentSearches(next);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = keyword.trim();
    if (!value) return;
    saveRecentSearch(value);
    onSubmit(value);
    inputRef.current?.blur();
    setIsFocused(false);
  };

  const selectRecentSearch = (value: string) => {
    setKeyword(value);
    onSubmit(value);
    inputRef.current?.blur();
    setIsFocused(false);
  };

  const removeRecentSearch = (value: string) => {
    const next = recentSearches.filter((item) => item !== value);
    setRecentSearches(next);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  return (
    <div className="relative z-50 w-[calc(100%_-_50px)] max-w-[440px] max-[480px]:z-[25] max-[480px]:w-[calc(100%_-_32px)] max-[480px]:max-w-none md:w-[500px] md:max-w-none">
      <form
        className="flex h-10 w-full items-center overflow-hidden rounded-[30px] border border-[#BABABA] bg-[#FBFBFB] max-[480px]:h-11 md:h-12"
        onSubmit={handleSubmit}
      >
        <input
          ref={inputRef}
          aria-label="작품 검색"
          className="h-full min-w-0 flex-1 border-0 bg-transparent py-0 pl-5 pr-2 text-sm text-[#222] outline-none placeholder:text-[#858585] max-[480px]:pl-6 max-[480px]:text-[16px]"
          placeholder="작가명, 작품명으로 검색해보세요!"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
        <button
          className="grid h-full w-11 flex-[0_0_44px] place-items-center border-0 bg-transparent text-[#111] cursor-pointer max-[480px]:w-16 max-[480px]:basis-16"
          type="submit"
          aria-label="검색"
        >
          <SearchRoundedIcon className="h-[21px] w-[21px]" />
        </button>
      </form>

      {isFocused && (
        <div
          className="absolute top-[calc(100%_+_8px)] right-0 box-border min-h-[112px] max-h-[270px] w-full rounded-[24px] border border-[#BABABA] bg-white p-4 px-5"
          aria-live="polite"
        >
          <div className="flex items-center justify-between">
            <p className="m-0 text-sm font-semibold text-[#222]">최근 검색어</p>
            {recentSearches.length > 0 && (
              <button
                className="cursor-pointer border-0 bg-transparent p-0 text-xs text-[#858585]"
                type="button"
                onMouseDown={(event) => event.preventDefault()}
                onClick={clearRecentSearches}
              >
                전체 삭제
              </button>
            )}
          </div>
          {recentSearches.length > 0 ? (
            <ul className="mt-[10px] flex max-h-[205px] list-none flex-col overflow-y-auto p-0">
              {recentSearches.map((value) => (
                <li key={value} className="flex min-h-7 items-center justify-between gap-3">
                  <button
                    type="button"
                    className="flex-1 overflow-hidden border-0 bg-transparent p-0 text-left text-[13px] text-[#4D4D4D] text-ellipsis whitespace-nowrap cursor-pointer"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectRecentSearch(value)}
                  >
                    {value}
                  </button>
                  <button
                    type="button"
                    className="grid h-5 w-5 flex-[0_0_20px] place-items-center border-0 bg-transparent p-0 text-[#858585] cursor-pointer"
                    aria-label={`${value} 삭제`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => removeRecentSearch(value)}
                  >
                    <CloseRoundedIcon className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex h-[62px] flex-col items-center justify-center gap-[5px] text-[10px] text-[#858585]">
              <ErrorOutlineRoundedIcon className="h-5 w-5" />
              <span>최근 검색어가 없습니다.</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default GallerySearch;
