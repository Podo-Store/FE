import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { DEFAULT_PAGE_SIZE, isSearchTypeOf, LogType, PAGE_SIZES, SearchType } from "./logConfig";

export interface LogSearchState {
  type: LogType;
  /** 화면 기준 페이지 (1부터 시작) */
  page: number;
  size: number;
  /** yyyy-MM-dd */
  startDate: string;
  /** yyyy-MM-dd */
  endDate: string;
  searchType: SearchType;
  keyword: string;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** 데이터 탭의 세부 탭·페이지·필터 상태를 URL 쿼리로 관리 (새로고침·뒤로가기·링크 공유 유지) */
export function useLogSearchParams() {
  const [searchParams, setSearchParams] = useSearchParams();

  const state = useMemo<LogSearchState>(() => {
    const type: LogType = searchParams.get("type") === "access" ? "access" : "view";
    const page = Math.max(1, Math.floor(Number(searchParams.get("page"))) || 1);
    const sizeParam = Number(searchParams.get("size"));
    const size = (PAGE_SIZES as readonly number[]).includes(sizeParam)
      ? sizeParam
      : DEFAULT_PAGE_SIZE;
    const getDate = (key: string) => {
      const value = searchParams.get(key) ?? "";
      return DATE_PATTERN.test(value) ? value : "";
    };
    const searchTypeParam = searchParams.get("searchType");

    return {
      type,
      page,
      size,
      startDate: getDate("startDate"),
      endDate: getDate("endDate"),
      searchType: isSearchTypeOf(type, searchTypeParam) ? searchTypeParam : "ALL",
      keyword: (searchParams.get("keyword") ?? "").trim(),
    };
  }, [searchParams]);

  const update = useCallback(
    (patch: Partial<LogSearchState>) => {
      const next = { ...state, ...patch };
      const params = new URLSearchParams();

      // 기본값은 URL에 남기지 않는다
      if (next.type !== "view") params.set("type", next.type);
      if (next.page > 1) params.set("page", String(next.page));
      if (next.size !== DEFAULT_PAGE_SIZE) params.set("size", String(next.size));
      if (next.startDate) params.set("startDate", next.startDate);
      if (next.endDate) params.set("endDate", next.endDate);
      if (next.keyword) {
        if (next.searchType !== "ALL") params.set("searchType", next.searchType);
        params.set("keyword", next.keyword);
      }

      setSearchParams(params);
    },
    [state, setSearchParams]
  );

  return [state, update] as const;
}
