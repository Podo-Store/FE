import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getViewLogs, PageResponse, ViewLog, ViewLogParams } from "@/api/admin/dataApi";

export const ADMIN_VIEW_LOGS_KEY = ["adminViewLogs"] as const;

/** 어드민 대본 열람 기록 조회 (`params.page`는 0부터 시작) */
export function useAdminViewLogs(params: ViewLogParams, options: { enabled?: boolean } = {}) {
  return useQuery<PageResponse<ViewLog>, Error>({
    queryKey: [...ADMIN_VIEW_LOGS_KEY, params],
    queryFn: () => getViewLogs(params),
    enabled: options.enabled ?? true,
    // 페이지·필터 변경 시 이전 목록을 유지해 깜빡임 방지
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}
