import { useContext, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useInView } from "react-intersection-observer";

import AuthContext from "@/contexts/AuthContext";
import type { SortType } from "@/api/user/postListApi";
import InfiniteBanner from "@/components/banner/InfiniteBanner.js";
import { AllPostCard } from "@/components/post/PostList.js";
import PostHeaderControl from "@/components/post/PostHeaderControl";
import { useToggleLike } from "@/hooks/useToggleLike";
import useWindowDimensions from "@/hooks/useWindowDimensions";
import type { StageType } from "@/types/stage";
import GallerySearch from "./GallerySearch";
import { useGalleryWorks } from "./useGalleryWorks";
import "./postGallery.scss";

const isSortType = (value: string | null): value is SortType =>
  value === "POPULAR" || value === "LIKE_COUNT" || value === "LATEST";

const CATEGORY_TITLES: Record<string, string> = {
  장편: "장편극",
  단편: "단편극",
  공모: "공모전 작품",
};

const PostGallery = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeStage = (searchParams.get("stage") as StageType) || "포도밭";
  const activeCategory = searchParams.get("category") || "전체";
  const sortParam = searchParams.get("sortType");
  const sortType: SortType = isSortType(sortParam) ? sortParam : "POPULAR";
  const { width, widthConditions } = useWindowDimensions();
  const { isSmallMobile } = widthConditions;
  // 모바일은 가격을 보여주는 것이 기본
  const [viewType, setViewType] = useState<"grid" | "card">(isSmallMobile ? "card" : "grid");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const isAuthenticated = useContext(AuthContext)?.isAuthenticated ?? false;
  const colNum = width >= 1280 ? 5 : width >= 768 ? 3 : 2;
  const { ref: inViewRef, inView } = useInView({ threshold: 1, triggerOnce: false });
  const { posts, isLoading, hasMore, setPosts } = useGalleryWorks(
    { category: activeCategory, sortType, search: submittedSearch },
    inView
  );
  const toggleLike = useToggleLike(setPosts, activeCategory === "전체");

  const changeParam = (type: "stage" | "category" | "sortType", value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set(type, value);
    if (type === "stage") next.set("category", "전체");
    setSearchParams(next);
  };

  const handleLike = (postId: string) => {
    if (!isAuthenticated) return alert("로그인이 필요합니다.");
    toggleLike(postId);
  };

  return (
    <div className="flex flex-col m-auto post-gallery list-wrap-wrap py-[72px] max-[480px]:pt-0 max-[480px]:pb-[40px]">
      <div className="mb-5 max-[480px]:mb-3 flex w-full flex-col items-center gap-4 md:mb-[30px] md:flex-row md:items-start md:justify-between md:gap-0">
        {!isSmallMobile && (
          <p className="m-0 self-start pl-[25px] p-medium-bold md:pt-[10px] md:pl-0 sm:h5-bold">
            작품 둘러보기
          </p>
        )}
        <GallerySearch onSubmit={setSubmittedSearch} />
      </div>

      <InfiniteBanner />
      <PostHeaderControl
        activeStage={activeStage}
        setActiveStage={(value) => changeParam("stage", value)}
        activeStoryLength={activeCategory}
        setActiveStoryLength={(value) => changeParam("category", value)}
        viewType={viewType}
        setViewType={setViewType}
        isSorted={true}
        sortType={sortType}
        setSortType={(value) => changeParam("sortType", value)}
        stageBottomBorderWidth="w-[100vw]"
        stageBelt={!isSmallMobile}
      />

      {isLoading ? (
        <div
          className="grid gap-6 max-[480px]:gap-x-[10px] w-full px-[9.375%] max-[480px]:px-[16px] sm:px-0"
          style={{ gridTemplateColumns: `repeat(${colNum}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="animate-pulse rounded-2xl h-[189px] sm:h-[293px]">
              <div className="h-[120px] sm:h-[197px] w-full rounded-2xl bg-gray-200" />
              <div className="flex flex-col px-2 mt-3">
                <div className="h-4 sm:h-[20px] w-full mb-1 rounded bg-gray-200" />
                <div className="h-3 sm:h-[16px] w-full mb-2 rounded bg-gray-200" />
                <div className="h-3 sm:h-[14px] w-full rounded bg-gray-200" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <section className="px-[9.375%] max-[480px]:px-[16px] sm:px-0">
          {!isSmallMobile && CATEGORY_TITLES[activeCategory] && (
            <div className="mb-[24px]">
              <p className="p-small-medium sm:h5-medium">{CATEGORY_TITLES[activeCategory]}</p>
            </div>
          )}
          {posts.length > 0 ? (
            <>
              <AllPostCard
                posts={posts}
                colNum={colNum}
                viewType={viewType}
                onToggleLike={handleLike}
              />
              {hasMore && <div ref={inViewRef} className="h-[1px] mt-[100px]" />}
            </>
          ) : (
            <p className="m-auto w-fit p-large-bold mt-[80px]">등록된 작품이 없습니다.</p>
          )}
        </section>
      )}
    </div>
  );
};

export default PostGallery;
