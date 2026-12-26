import { useContext, useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import { useNavigate, useSearchParams } from "react-router-dom";

import FloatingBtn from "@/components/button/FloatingBtn";
import SectionBlock from "@/components/post/SectionBlock";
import { MyPageMenu } from "@/components/myPage";
import NullScriptContent from "@/components/myPage/NullScriptContent";
import PostHeaderControl from "@/components/post/PostHeaderControl";
import { AllPostCard } from "@/components/post/PostList.js";
import { useInView } from "react-intersection-observer";
import { useToggleLike } from "@/hooks/useToggleLike";
import useWindowDimensions from "@/hooks/useWindowDimensions";
import type { ScriptItem } from "@/api/user/postListApi";
import {
  fetchLikedPost,
  getLikedShortWorks,
  getLikedLongWorks,
  getLikedContestWorks,
  type LikedScriptsResponse,
} from "@/api/user/profile/likeApi";

import AuthContext from "@/contexts/AuthContext";
import { StageType } from "@/types/stage";

const ScrollObserver: React.FC<{
  inViewRef: (node?: Element | null) => void;
  id: string;
}> = ({ inViewRef, id }) => {
  return <div ref={inViewRef} key={id} className="h-[1px] mt-[100px]" />;
};

const likedWorksCache: {
  all: LikedScriptsResponse | null;
  longPages: Map<number, ScriptItem[]>;
  shortPages: Map<number, ScriptItem[]>;
  contest: ScriptItem[] | null;
} = {
  all: null,
  longPages: new Map(),
  shortPages: new Map(),
  contest: null,
};

const LikedWorksSkeleton = () => (
  <div
    className="grid grid-cols-2 gap-x-[24px] gap-y-[32px] md:grid-cols-3 xl:grid-cols-4"
    role="status"
    aria-label="좋아한 작품을 불러오는 중"
  >
    {Array.from({ length: 8 }, (_, index) => (
      <div
        key={index}
        className="w-full max-w-[197px] animate-pulse motion-reduce:animate-none"
      >
        <div className="aspect-square w-full rounded-[20px] bg-[#f0f0f0]" />
        <div className="mt-[10px] h-[18px] w-3/4 rounded bg-[#f0f0f0]" />
        <div className="mt-[7px] h-[14px] w-1/2 rounded bg-[#f0f0f0]" />
        <div className="mt-[14px] h-[14px] w-2/3 rounded bg-[#f0f0f0]" />
      </div>
    ))}
  </div>
);

const LikedWorks = () => {
  const { userNickname } = useContext(AuthContext);
  const [longPlays, setLongPlays] = useState<ScriptItem[]>([]);
  const [shortPlays, setShortPlays] = useState<ScriptItem[]>([]);
  const [contestPlays, setContestPlays] = useState<ScriptItem[]>([]);

  const [searchParams, setSearchParams] = useSearchParams();
  const activeStage = (searchParams.get("stage") as StageType) || "포도밭";
  const activeCategory = searchParams.get("category") || "전체";
  const observerRef = useRef<HTMLDivElement | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = useContext(AuthContext);
  const [viewType, setViewType] = useState<"grid" | "card">("grid");
  const [observerKey, setObserverKey] = useState(0);
  const [hasMoreShortPlays, setHasMoreShortPlays] = useState(true);
  const [shortPlayPage, setShortPlayPage] = useState(0);
  const [hasMoreLongPlays, setHasMoreLongPlays] = useState(true);
  const [longPlayPage, setLongPlayPage] = useState(0);
  const [colNum, setColNum] = useState(4);
  const [postNum, setPostNum] = useState(4);
  const rawToggleLikeLong = useToggleLike(setLongPlays);
  const rawToggleLikeShort = useToggleLike(setShortPlays);
  const rawToggleLikeContest = useToggleLike(setContestPlays);

  const accessToken = Cookies.get("accessToken");

  const { ref: inViewRef, inView } = useInView({
    threshold: 1.0,
    triggerOnce: false,
    fallbackInView: true,
    initialInView: false,
  });

  const { widthConditions } = useWindowDimensions();
  const { isSmallMobile, isMobile, isTablet, isLaptop, isDesktop } =
    widthConditions;

  const handleChange = (newStage: string, menu: string) => {
    const updated = new URLSearchParams(searchParams.toString()); //searchParams 복사본
    updated.set(`${menu}`, newStage);

    if (menu === "stage") {
      updated.set("category", "전체");
    }

    const nextCategory = menu === "stage" ? "전체" : newStage;
    if (nextCategory !== activeCategory) {
      setIsLoading(true);
      setLongPlays([]);
      setShortPlays([]);
      setContestPlays([]);
      setLongPlayPage(0);
      setShortPlayPage(0);
      setHasMoreLongPlays(true);
      setHasMoreShortPlays(true);
    }

    setSearchParams(updated);
  };

  useEffect(() => {
    setObserverKey((prev) => prev + 1);
  }, [activeCategory]);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      if (width < 768) {
        setColNum(2);
        setPostNum(2);
      } else if (width < 1280) {
        setColNum(3);
        setPostNum(3);
      } else {
        setColNum(4);
        setPostNum(4);
      }
    };

    handleResize(); // 초기 실행
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    setIsLoading(true);
    const loadScripts = async () => {
      try {
        if (activeCategory === "장편") {
          const longData =
            likedWorksCache.longPages.get(longPlayPage) ??
            (await getLikedLongWorks(longPlayPage));

          likedWorksCache.longPages.set(longPlayPage, longData);
          if (isCancelled) return;

          if (longData.length === 0) {
            setHasMoreLongPlays(false);
            return;
          }

          setLongPlays((prev) =>
            Array.from(
              new Map([...prev, ...longData].map((post) => [post.id, post])).values()
            )
          );
        } else if (activeCategory === "단편") {
          const shortData =
            likedWorksCache.shortPages.get(shortPlayPage) ??
            (await getLikedShortWorks(shortPlayPage));

          likedWorksCache.shortPages.set(shortPlayPage, shortData);
          if (isCancelled) return;

          if (shortData.length === 0) {
            setHasMoreShortPlays(false);
            return;
          }

          setShortPlays((prev) =>
            Array.from(
              new Map([...prev, ...shortData].map((post) => [post.id, post])).values()
            )
          );
        } else if (activeCategory === "공모") {
          const contestData = likedWorksCache.contest ?? (await getLikedContestWorks());
          likedWorksCache.contest = contestData;
          if (isCancelled) return;

          setContestPlays(contestData);
        } else {
          const allData = likedWorksCache.all ?? (await fetchLikedPost());
          likedWorksCache.all = allData;
          if (isCancelled) return;

          setLongPlays(Array.isArray(allData.longPlay) ? allData.longPlay : []);
          setShortPlays(
            Array.isArray(allData.shortPlay) ? allData.shortPlay : []
          );
        }
      } catch (error) {
        if (!isCancelled) console.error("작품 목록 불러오기 실패:", error);
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    };
    loadScripts();

    return () => {
      isCancelled = true;
    };
  }, [activeCategory, longPlayPage, shortPlayPage]);

  const makeToggleHandler = (rawToggleFn: (postId: string) => void) => {
    return (postId: string) => {
      if (!isAuthenticated) {
        alert("로그인이 필요합니다.");
        return;
      }
      likedWorksCache.all = null;
      likedWorksCache.longPages.clear();
      likedWorksCache.shortPages.clear();
      likedWorksCache.contest = null;
      rawToggleFn(postId);
    };
  };

  const handleToggleLikeLong = makeToggleHandler(rawToggleLikeLong);
  const handleToggleLikeShort = makeToggleHandler(rawToggleLikeShort);
  const handleToggleLikeContest = makeToggleHandler(rawToggleLikeContest);

  useEffect(() => {
    // 빈 useEffect로 스크롤 복원 차단 (라우팅된 후에도 위치 유지)
  }, []);

  useEffect(() => {
    if (!inView || isLoading) return;

    if (activeCategory === "장편" && hasMoreLongPlays) {
      setLongPlayPage((prev) => prev + 1);
    } else if (activeCategory === "단편" && hasMoreShortPlays) {
      setShortPlayPage((prev) => prev + 1);
    }
  }, [inView, isLoading, activeCategory, hasMoreLongPlays, hasMoreShortPlays]);

  return (
    <div className=" purchased-script myPage-contents-default">
      <FloatingBtn />
      <div className=" myPage-contents-default-wrap">
        <MyPageMenu nickname={userNickname} currentPage="3" />
        <div className=" content-side">
          <div
            className={`${isSmallMobile ? "mb-[20px]" : "mb-[10px]"} w-full `}
          >
            <h4
              className={`${
                isSmallMobile ? "p-medium-bold" : "h4-bold"
              } whitespace-normal   `}
            >
              좋아한 작품들을 볼 수 있어요!
            </h4>
          </div>

          <PostHeaderControl
            activeStage={activeStage}
            setActiveStage={(value) => handleChange(value, "stage")}
            activeStoryLength={activeCategory}
            setActiveStoryLength={(value) => handleChange(value, "category")}
            viewType={viewType}
            setViewType={setViewType}
            isSorted={false}
            stageBottomBorderWidth="w-full"
            stageIcon={false}
          />

          {isLoading ? (
            <LikedWorksSkeleton />
          ) : activeCategory === "전체" &&
            longPlays.length + shortPlays.length === 0 ? (
            <NullScriptContent currentPage={2} />
          ) : (
            <>
              {/*----- post list -----*/}

              {activeCategory === "전체" ? (
                <div className="mb-[]">
                  <div className="">
                    <SectionBlock
                      posts={shortPlays}
                      viewType={viewType}
                      postNum={postNum}
                      colNum={colNum}
                      title="단편"
                      onMoreClick={(value) => handleChange(value, "category")}
                      onToggleLike={handleToggleLikeShort}
                    />
                  </div>
                  <div className="mt-[78px]">
                    <SectionBlock
                      posts={longPlays}
                      viewType={viewType}
                      postNum={postNum}
                      colNum={colNum}
                      title="장편"
                      onMoreClick={(value) => handleChange(value, "category")}
                      onToggleLike={handleToggleLikeLong}
                      isLikePage={true}
                    />
                  </div>
                </div>
              ) : activeCategory === "장편" ? (
                <>
                  {!isSmallMobile && (
                    <div className="mb-[24px]">
                      <p className="h5-medium">장편극</p>
                    </div>
                  )}

                  <div
                    className={`transition-opacity duration-300 ${
                      isLoading
                        ? "opacity-0 pointer-events-none invisible"
                        : "opacity-100 visible"
                    }`}
                  >
                    {!isLoading && longPlays.length !== 0 ? (
                      <>
                        {" "}
                        <AllPostCard
                          posts={longPlays}
                          viewType={viewType}
                          colNum={colNum}
                          onToggleLike={handleToggleLikeLong}
                        />{" "}
                        <ScrollObserver
                          inViewRef={inViewRef}
                          id={`${activeCategory}`}
                        />
                      </>
                    ) : longPlays.length === 0 ? (
                      <div>
                        <p className="m-auto w-fit p-large-bold">
                          좋아한 작품이 없습니다.
                        </p>
                      </div>
                    ) : null}
                  </div>
                </>
              ) : activeCategory === "공모" ? (
                <>
                  {!isSmallMobile && (
                    <div className="mb-[24px]">
                      <p className="h5-medium">공모전 작품</p>
                    </div>
                  )}
                  {contestPlays.length > 0 ? (
                    <AllPostCard
                      posts={contestPlays}
                      viewType={viewType}
                      colNum={colNum}
                      onToggleLike={handleToggleLikeContest}
                    />
                  ) : (
                    <p className="m-auto w-fit p-large-bold">좋아한 작품이 없습니다.</p>
                  )}
                </>
              ) : (
                <>
                  {!isSmallMobile && (
                    <div className="mb-[24px]">
                      <p className="h5-medium">단편극</p>
                    </div>
                  )}
                  <div
                    className={`transition-opacity duration-300 ${
                      isLoading
                        ? "opacity-0 pointer-events-none invisible"
                        : "opacity-100 visible"
                    }`}
                  >
                    {!isLoading && shortPlays.length !== 0 ? (
                      <>
                        <AllPostCard
                          posts={shortPlays}
                          viewType={viewType}
                          colNum={colNum}
                          onToggleLike={handleToggleLikeShort}
                        />
                        <ScrollObserver
                          key={`scroll-${observerKey}`}
                          inViewRef={inViewRef}
                          id={`${activeCategory}`}
                        />
                      </>
                    ) : !isLoading && shortPlays.length === 0 ? (
                      <div>
                        <p className="m-auto w-fit p-large-bold">
                          좋아한 작품이 없습니다.
                        </p>
                      </div>
                    ) : null}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default LikedWorks;
