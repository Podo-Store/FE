import { api } from "@/api/api";
import { getContestScripts, type ScriptItem } from "@/api/user/postListApi";

export interface LikedScriptsResponse {
  longPlay: ScriptItem[];
  shortPlay: ScriptItem[];
}

// 좋아한 작품
export const fetchLikedPost = async (): Promise<LikedScriptsResponse> => {
  try {
    const response = await api.get<LikedScriptsResponse>("/profile/like", {
      withCredentials: true, // 쿠키 인증 시 필요
    });

    const { longPlay, shortPlay } = response.data;
    return {
      longPlay: Array.isArray(longPlay) ? longPlay : [],
      shortPlay: Array.isArray(shortPlay) ? shortPlay : [],
    };
  } catch (error) {
    console.error("Error fetchLikedPost:", error);
    throw new Error(`좋아한 작품 API 호출 실패: ${(error as Error).message}`);
  }
};

// 좋아한 장편 작품 목록 조회
export const getLikedLongWorks = async (page: number = 0): Promise<ScriptItem[]> => {
  try {
    const response = await api.get<ScriptItem[]>(`/profile/like/long`, {
      params: { page },
    });

    return response.data;
  } catch (error) {
    console.error("Error fetching liked long works:", error);
    throw new Error(`좋아한 장편 작품 API 호출 실패: ${(error as Error).message}`);
  }
};

// 좋아한 장편 작품 목록 조회
export const getLikedShortWorks = async (page: number = 0): Promise<ScriptItem[]> => {
  try {
    const response = await api.get<ScriptItem[]>(`/profile/like/short`, {
      params: { page },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching liked short works:", error);
    throw new Error(`좋아한 단편 작품 API 호출 실패: ${(error as Error).message}`);
  }
};

const MAX_CONTEST_PAGES = 20;

/**
 * 좋아한 공모전 작품 목록 조회
 * 좋아한 공모전 작품만 주는 API가 없어, 공모전 작품 전체를 받아 좋아요한 것만 남긴다.
 */
export const getLikedContestWorks = async (): Promise<ScriptItem[]> => {
  const works = new Map<string, ScriptItem>();

  for (let page = 0; page < MAX_CONTEST_PAGES; page++) {
    const contestWorks = await getContestScripts(page, "LATEST");
    if (contestWorks.length === 0) break;
    contestWorks.forEach((work) => works.set(work.id, work));
  }

  return [...works.values()].filter((work) => work.like);
};

export const getLikeStatus = async (id: string): Promise<boolean> => {
  try {
    const response = await api.get<boolean>(`/scripts/likeStatus/${id}`);

    return response.data; // true 또는 false
  } catch (error) {
    console.error("좋아요 상태 가져오기 실패:", error);
    return false; // 에러 발생 시 기본값 false로 처리
  }
};
