import axios from "axios";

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
  /** 탈퇴한 유저는 null */
  nickname: string | null;
  /** 탈퇴한 유저는 null */
  email: string | null;
  productId: string;
  /** 삭제된 작품은 null */
  title: string | null;
  /** ISO 8601, KST (오프셋 표기 없음) */
  viewedAt: string;
}

/** 접속 기록 */
export interface AccessLog {
  id: number;
  userId: string;
  /** 탈퇴한 유저는 null */
  nickname: string | null;
  /** 탈퇴한 유저는 null */
  email: string | null;
  /** ISO 8601, KST (오프셋 표기 없음) */
  accessedAt: string;
}

/** 빈 문자열·undefined 파라미터는 보내지 않는다 */
const compactParams = (params: object) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
  );

/**
 * 서버 에러 메시지(`{ error: "어드민이 아닙니다." }`)를 우선 노출하고,
 * `response`를 유지해 queryClient의 4xx 재시도 제외 규칙이 동작하게 한다.
 */
const toLogApiError = (error: unknown, label: string) => {
  const response = axios.isAxiosError(error) ? error.response : undefined;
  const serverMessage: unknown = response?.data?.error;
  const message =
    typeof serverMessage === "string" && serverMessage
      ? serverMessage
      : `${label} api 호출 실패 ${(error as Error).message}`;

  return Object.assign(new Error(message), { response });
};

const getLogPage = async <T>(url: string, params: object, label: string) => {
  try {
    const response = await api.get<PageResponse<T>>(url, {
      params: compactParams(params),
      withCredentials: true,
    });

    // 페이지 응답이 아니면(HTML 등) 목록이 깨지지 않도록 에러로 처리
    if (!Array.isArray(response.data?.content)) {
      throw new Error("응답 형식이 올바르지 않습니다.");
    }

    return response.data;
  } catch (error) {
    console.error(`Error ${label}:`, error);
    throw toLogApiError(error, label);
  }
};

export const getViewLogs = (params: ViewLogParams = {}): Promise<PageResponse<ViewLog>> =>
  getLogPage<ViewLog>("/admin/logs/views", params, "어드민 대본 열람 기록");

export const getAccessLogs = (params: AccessLogParams = {}): Promise<PageResponse<AccessLog>> =>
  getLogPage<AccessLog>("/admin/logs/accesses", params, "어드민 접속 기록");
