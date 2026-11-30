import { api } from "@/api/api";

export interface GetStatisticsResponse {
  userCnt: number;
  scriptCnt: number;
  viewCnt: number;
  reviewCnt: number;
  /** 대본 열람 기록 수 */
  viewLogCnt: number;
  /** 접속 기록 수 */
  accessLogCnt: number;
}

export const getStatistics = async (): Promise<GetStatisticsResponse> => {
  try {
    const response = await api.get<GetStatisticsResponse>("/admin/statistics", {
      withCredentials: true,
    });

    return response.data;
  } catch (error) {
    console.error("Error getStatistics:", error);
    throw new Error(`어드민 통계 api 호출 실패 ${(error as Error).message}`);
  }
};
