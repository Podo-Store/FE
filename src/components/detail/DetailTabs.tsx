import { useEffect, useState } from "react";
import clsx from "clsx";

interface DetailTabsProps {
  reviewCount: number | string;
}

// 로고 헤더(48px)와 이 탭(44px)의 높이
const STICKY_HEIGHT = 92;

/** 모바일 작품 상세에서 소개·후기 위치로 이동하는 탭 */
const DetailTabs = ({ reviewCount }: DetailTabsProps) => {
  const [activeId, setActiveId] = useState("detail-intro");

  const tabs = [
    { id: "detail-intro", label: "소개" },
    { id: "detail-review", label: `후기 (${reviewCount})` },
  ];

  useEffect(() => {
    const handleScroll = () => {
      const reviewTop = document.getElementById("detail-review")?.getBoundingClientRect().top;
      const isReview = reviewTop !== undefined && reviewTop <= STICKY_HEIGHT + 1;
      setActiveId(isReview ? "detail-review" : "detail-intro");
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      aria-label="작품 상세"
      className="sticky top-[48px] z-20 flex gap-[20px] mt-[28px] w-full h-[44px] bg-white/90 backdrop-blur-[10px] border-b border-[var(--grey3)] box-border"
    >
      {tabs.map(({ id, label }) => (
        <button
          key={id}
          className={clsx(
            "min-w-[50px] px-[2px] mb-[-1px] p-medium-medium border-b-2",
            activeId === id
              ? "text-black border-[var(--purple4)]"
              : "text-[var(--grey5)] border-transparent"
          )}
          aria-current={activeId === id ? "true" : undefined}
          onClick={() => document.getElementById(id)?.scrollIntoView({ block: "start" })}
        >
          {label}
        </button>
      ))}
    </nav>
  );
};

export default DetailTabs;
