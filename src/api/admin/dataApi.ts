import { api } from "@/api/api";

/** Spring `Page` 응답 (화면에서 쓰는 필드만 정의) */
export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  /** 현재 페이지 (0부터 시작) */
  number: number;
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export type ViewLogSearchType = "ALL" | "NICKNAME" | "EMAIL" | "TITLE";
export type AccessLogSearchType = "ALL" | "NICKNAME" | "EMAIL";

interface LogQueryParams<S extends string> {
  /** 페이지 번호 (0부터 시작) */
  page?: number;
  size?: number;
  /** yyyy-MM-dd, 당일 포함 */
  startDate?: string;
  /** yyyy-MM-dd, 당일 포함 */
  endDate?: string;
  searchType?: S;
  /** 부분 일치 검색어 */
  keyword?: string;
}

export type ViewLogParams = LogQueryParams<ViewLogSearchType>;
export type AccessLogParams = LogQueryParams<AccessLogSearchType>;

/** 대본 열람 기록 */
export interface ViewLog {
  id: number;
  userId: string;
  nickname: string;
  email: string;
  productId: string;
  title: string;
  /** ISO 8601 (시간대 표기 없음) */
  viewedAt: string;
}

/** 접속 기록 */
export interface AccessLog {
  id: number;
  userId: string;
  nickname: string;
  email: string;
  /** ISO 8601 (시간대 표기 없음) */
  accessedAt: string;
}

/** 빈 문자열·undefined 파라미터는 보내지 않는다 */
const compactParams = (params: object) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
  );

export const getViewLogs = async (params: ViewLogParams = {}): Promise<PageResponse<ViewLog>> => {
  try {
    const response = await api.get<PageResponse<ViewLog>>("/admin/logs/views", {
      params: compactParams(params),
      withCredentials: true,
    });

    return response.data;
  } catch (error) {
    console.error("Error getViewLogs:", error);
    throw new Error(`어드민 대본 열람 기록 api 호출 실패 ${(error as Error).message}`);
  }
};

export const getAccessLogs = async (
  params: AccessLogParams = {}
): Promise<PageResponse<AccessLog>> => {
  try {
    const response = await api.get<PageResponse<AccessLog>>("/admin/logs/accesses", {
      params: compactParams(params),
      withCredentials: true,
    });

    return response.data;
  } catch (error) {
    console.error("Error getAccessLogs:", error);
    throw new Error(`어드민 접속 기록 api 호출 실패 ${(error as Error).message}`);
  }
};
