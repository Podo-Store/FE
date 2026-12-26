import React, { useState, useRef, useEffect, useMemo, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/api/api";
import Cookies from "js-cookie";
import throttle from "lodash/throttle";
import clsx from "clsx";

import AuthContext from "@/contexts/AuthContext";
import { SERVER_URL } from "@/constants/ServerURL";
import { Review } from "@/types/review";
import formatDate3 from "@/utils/formatDate3";
import useWindowDimensions from "@/hooks/useWindowDimensions";

import divisionBar from "../../assets/image/post/ic_division_bar.svg";
import starFilled from "../../assets/image/post/list/ic_star_filled.svg";
import starOutlined from "../../assets/image/post/list/ic_star_outlined.svg";
import openImg from "./../../assets/image/button/listOpenBtn.svg";
import closeImg from "../../assets/image/button/listCloseBtn.svg";
import blackHeart from "../../assets/image/post/ic_black_heart.svg";
import emptyHeart from "../../assets/image/post/ic_heart2.svg";
import single_graph from "../../assets/image/post/ic_podoal.svg";
import graph_cluster from "../../assets/image/post/ic_podosongi.svg";
import wine from "../../assets/image/post/Wine.png";

import "./ReviewList.scss";

interface ReviewLitProps {
  scriptId: string;
  review: Review;
}

const ReviewList = React.memo(({ scriptId, review }: ReviewLitProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLiked, setIsLiked] = useState(review.isLike);
  const [likeCount, setLikeCount] = useState(review.likeCount);
  const [loading, setLoading] = useState(false);
  const [isOverflow, setIsOverflow] = useState(false);
  const contentRef = useRef<HTMLParagraphElement>(null);

  const { isAuthenticated } = useContext(AuthContext);
  const { isSmallMobile } = useWindowDimensions().widthConditions;

  const navigate = useNavigate();

  const loadingRef = useRef(loading);
  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  const parsedName = useMemo(() => {
    const name = review.nickname;
    const visible = name.slice(0, 2);
    return visible + "*".repeat(name.length - 2);
  }, [review.nickname]);

  const parseStageType = useMemo(() => {
    switch (review.stageType) {
      case "SINGLE_GRAPE":
        return single_graph;
      case "GRAPE_CLUSTER":
        return graph_cluster;
      case "WINE":
        return wine;
      default:
        return null;
    }
  }, [review.stageType]);

  const standardText = useMemo(() => {
    switch (review.standardType) {
      case "CHARACTER":
        return "캐릭터가 매력적이에요";
      case "RELATION":
        return isSmallMobile ? "관계성이 탄탄해요" : "관계성이 훌륭해요";
      case "STORY":
        return "스토리가 좋아요";
      default:
        return "";
    }
  }, [review.standardType, isSmallMobile]);

  const starIcons = useMemo(
    () =>
      Array.from({ length: 5 }, (_, i) =>
        i < review.rating ? starFilled : starOutlined
      ),
    [review.rating]
  );

  const handleLike = useMemo(
    () =>
      throttle(
        async () => {
          if (loadingRef.current) {
            return;
          }
          setLoading(true);

          if (!isAuthenticated) {
            alert("로그인이 필요한 서비스입니다.");
            navigate("/signin");
            return;
          }

          // Optimistic UI
          setIsLiked((prev) => {
            setLikeCount((cnt) => cnt + (prev ? -1 : 1));
            return !prev;
          });

          try {
            await api.post(`/scripts/review/like/${review.id}`);
          } catch (error) {
            console.error(error);
            alert("좋아요 처리 중 오류가 발생했습니다.");
          } finally {
            setLoading(false);
          }
        },
        1000,
        {
          leading: true,
          trailing: false,
        }
      ),
    [review.id]
  );

  useEffect(() => {
    if (contentRef.current) {
      const lineHeight = parseFloat(
        getComputedStyle(contentRef.current).lineHeight
      );
      const contentHeight = contentRef.current.scrollHeight;
      // Check if content is more than 3 lines
      setIsOverflow(contentHeight > lineHeight * 3);
    }
  }, [review.content]);

  return (
    <div className="review-list w-full border-t-1 border-[#9E9E9E] pl-[20px] max-[480px]:px-[10px] max-[480px]:border-[#E2E2E2] box-border">
      <div className="review-list-title flex pt-[15px]">
        <div className="flex items-center gap-[10px]">
          <p className={clsx("flex items-center gap-[2px]", isSmallMobile ? "p-12-bold" : "p-small-medium")}>
            {parsedName}
            {parseStageType && (
              <img className="size-[13px]" src={parseStageType} alt="" />
            )}
          </p>
          {!isSmallMobile && <img src={divisionBar} alt="|" />}
          <p
            className={clsx(
              isSmallMobile ? "p-xs-regular" : "p-xs-medium",
              isSmallMobile && !review.myself && "text-[var(--grey5)]"
            )}
          >
            {isSmallMobile
              ? formatDate3(review.date).replace(/\.$/, "")
              : formatDate3(review.date)}{" "}
            {review.isEdited && "수정"}
          </p>
          {review.myself && (
            <button
              className="ml-[5px] text-[#BABABA] text-[14px] font-medium underline hover:text-[#c4aaf0] max-[480px]:ml-0 max-[480px]:text-[10px] max-[480px]:font-normal"
              onClick={() => navigate(`/review/${scriptId}`)}
            >
              수정/삭제
            </button>
          )}
        </div>

        <div className="flex items-center gap-[8px]">
          <div className="flex items-center">
            {starIcons.map((icon, index) => (
              <img
                key={index}
                src={icon}
                alt={`Star ${index + 1}`}
                className="w-[10px] h-[10px] sm:w-[16.542px] sm:h-[15.797px]"
              />
            ))}
          </div>
          {isSmallMobile ? <span>·</span> : <img src={divisionBar} alt="|" />}
          <p className="p-xs-medium sm:p-small-medium">{standardText}</p>
        </div>
      </div>

      <article className="mt-[20px] mb-[25px] max-[480px]:my-[8px]">
        <p
          ref={contentRef}
          className={clsx(
            isSmallMobile ? "p-12-medium whitespace-pre-line" : "p-small-medium",
            { "line-clamp-3": !isExpanded }
          )}
        >
          {review.content}
        </p>
      </article>

      <div className="flex justify-between mb-[20px] max-[480px]:mb-[16px]">
        {isOverflow && (
          <button
            className="flex items-center gap-[6px] text-[#777] p-small-medium max-[480px]:text-[12px] cursor-pointer whitespace-nowrap"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? "접기" : "펼쳐보기"}
            <img
              className="w-[15px]"
              src={isExpanded ? closeImg : openImg}
              alt=""
            />
          </button>
        )}

        <div className="flex justify-end items-center gap-[5px] w-full">
          <button
            onClick={() => handleLike()}
            disabled={loading}
            className={clsx(
              "flex items-center",
              loading && "opacity-50 cursor-not-allowed"
            )}
          >
            <img
              className="w-[16.873px] h-[15.116px] transition-all duration-100 hover:scale-[1.1]"
              src={isLiked ? blackHeart : emptyHeart}
              alt=""
            />
          </button>
          <p className="p-small-regular">{likeCount}</p>
        </div>
      </div>
    </div>
  );
});

export default ReviewList;
