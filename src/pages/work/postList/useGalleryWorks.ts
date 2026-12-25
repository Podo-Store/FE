import { useCallback, useEffect, useRef, useState } from "react";
import {
  getContestScripts,
  getExploreScripts,
  type ScriptItem,
  type PlayType,
  type SortType,
} from "@/api/user/postListApi";

type GalleryQuery = {
  category: string;
  sortType: SortType;
  search: string;
};

type GalleryState = {
  key: string;
  posts: ScriptItem[];
  nextPage: number;
  hasMore: boolean;
  isLoading: boolean;
};

const getPlayType = (category: string): PlayType | undefined => {
  if (category === "장편") return "LONG";
  if (category === "단편") return "SHORT";
  return undefined;
};

const fetchPage = async ({ category, sortType, search }: GalleryQuery, page: number) => {
  if (category === "공모") {
    const posts = await getContestScripts(page, sortType);
    return { posts, hasMore: posts.length > 0 };
  }

  const data = await getExploreScripts({
    page,
    size: 40,
    sortType,
    playType: getPlayType(category),
    search,
  });
  return { posts: data.content, hasMore: !data.last };
};

export const useGalleryWorks = (query: GalleryQuery, inView: boolean) => {
  const { category, sortType, search } = query;
  const key = JSON.stringify([category, sortType, search]);
  const [state, setState] = useState<GalleryState>({
    key: "",
    posts: [],
    nextPage: 0,
    hasMore: true,
    isLoading: true,
  });
  const requestVersion = useRef(0);
  const loadingMoreVersion = useRef<number | null>(null);

  useEffect(() => {
    const version = ++requestVersion.current;
    loadingMoreVersion.current = null;
    setState({ key, posts: [], nextPage: 0, hasMore: true, isLoading: true });

    fetchPage({ category, sortType, search }, 0)
      .then(({ posts, hasMore }) => {
        if (requestVersion.current !== version) return;
        setState({ key, posts, nextPage: 1, hasMore, isLoading: false });
      })
      .catch((error) => {
        if (requestVersion.current !== version) return;
        console.error("작품 목록을 불러오지 못했습니다.", error);
        setState({ key, posts: [], nextPage: 0, hasMore: false, isLoading: false });
      });

    return () => {
      requestVersion.current++;
    };
  }, [category, sortType, search, key]);

  useEffect(() => {
    if (
      !inView ||
      state.key !== key ||
      state.isLoading ||
      !state.hasMore ||
      loadingMoreVersion.current !== null
    )
      return;

    const version = requestVersion.current;
    const page = state.nextPage;
    loadingMoreVersion.current = version;
    fetchPage({ category, sortType, search }, page)
      .then(({ posts, hasMore }) => {
        if (requestVersion.current !== version) return;
        setState((current) =>
          current.key === key
            ? {
                ...current,
                posts: [...current.posts, ...posts],
                nextPage: page + 1,
                hasMore,
              }
            : current
        );
      })
      .catch((error) => {
        if (requestVersion.current === version) {
          console.error("추가 작품을 불러오지 못했습니다.", error);
        }
      })
      .finally(() => {
        if (loadingMoreVersion.current === version) loadingMoreVersion.current = null;
      });
  }, [category, sortType, search, key, inView, state]);

  const setPosts = useCallback<React.Dispatch<React.SetStateAction<ScriptItem[]>>>(
    (update) =>
      setState((current) =>
        current.key === key
          ? {
              ...current,
              posts: typeof update === "function" ? update(current.posts) : update,
            }
          : current
      ),
    [key]
  );

  return {
    posts: state.key === key ? state.posts : [],
    isLoading: state.key !== key || state.isLoading,
    hasMore: state.key === key && state.hasMore,
    setPosts,
  };
};
