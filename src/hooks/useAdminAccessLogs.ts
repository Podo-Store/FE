import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { AccessLog, AccessLogParams, getAccessLogs, PageResponse } from "@/api/admin/dataApi";

export const ADMIN_ACCESS_LOGS_KEY = ["adminAccessLogs"] as const;

/** 어드민 접속 기록 조회 (`params.page`는 0부터 시작) */
export function useAdminAccessLogs(params: AccessLogParams, options: { enabled?: boolean } = {}) {
  return useQuery<PageResponse<AccessLog>, Error>({
    queryKey: [...ADMIN_ACCESS_LOGS_KEY, params],
    queryFn: () => getAccessLogs(params),
    enabled: options.enabled ?? true,
    // 페이지·필터 변경 시 이전 목록을 유지해 깜빡임 방지
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}
