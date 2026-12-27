import { useCallback } from "react";
import { toggleLikeScript } from "@/api/user/postListApi";
import { ScriptItem } from "@/api/user/postListApi";
import { useNavigate } from "react-router-dom";
import { LIKE } from "@/constants/alertTexts";

/**
 * 좋아요 토글 훅
 * @returns handleToggleLike 함수 반환
 */

export const useToggleLike = (
  setState: React.Dispatch<React.SetStateAction<ScriptItem[]>>,
  optimistic = false
) => {
  const navigate = useNavigate();
  const handleToggleLike = useCallback(
    async (postId: string) => {
      const togglePost = (prev: ScriptItem[]) =>
        prev.map((post) =>
          post.id === postId
            ? {
                ...post,
                like: !post.like,
                likeCount: post.likeCount + (post.like ? -1 : 1),
              }
            : post
        );

      if (optimistic) setState(togglePost);
      try {
        await toggleLikeScript(postId);
        if (!optimistic) setState(togglePost);
      } catch (error) {
        if (optimistic) setState(togglePost);
        console.error("좋아요 처리 실패:", error);
        alert(LIKE);
        navigate("/signin");
      }
    },
    [setState, optimistic, navigate]
  );

  return handleToggleLike;
};

export const useSingleToggleLike = (onSuccess?: () => void, onFail?: () => void) => {
  const navigate = useNavigate();
  const handleToggleLike = useCallback(
    async (postId: string) => {
      try {
        await toggleLikeScript(postId);
      } catch (error) {
        console.error("좋아요 처리 실패:", error);
        alert(LIKE);
        navigate("/signin");
      }
    },
    [onSuccess, onFail]
  );

  return handleToggleLike;
};
