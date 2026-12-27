import { useLocation } from "react-router-dom";

import HomeIcon from "@/assets/image/navBar/tab-home.svg?react";
import NewsIcon from "@/assets/image/navBar/tab-news.svg?react";
import AuthorIcon from "@/assets/image/navBar/tab-author.svg?react";
import MyPageIcon from "@/assets/image/navBar/tab-mypage.svg?react";

import { useNavigateWithRefresh } from "@/hooks/useNavigateWithRefresh";
import useWindowDimensions from "@/hooks/useWindowDimensions";

import "./BottomTabBar.scss";

const TABS = [
  {
    label: "홈",
    to: "/",
    Icon: HomeIcon,
    paths: ["/detail/", "/view/", "/review/", "/purchase/"],
  },
  { label: "공연 소식", to: "/performanceNews", Icon: NewsIcon, paths: ["/performanceNews"] },
  { label: "작가 공간", to: "/author", Icon: AuthorIcon, paths: ["/author/"] },
  { label: "마이페이지", to: "/mypage/liked", Icon: MyPageIcon, paths: ["/mypage"] },
];

/** 모바일(479px 이하)에서만 보이는 하단 탭바 */
const BottomTabBar = () => {
  const { pathname } = useLocation();
  const navigateWithRefresh = useNavigateWithRefresh();
  const { isSmallMobile } = useWindowDimensions().widthConditions;

  if (!isSmallMobile) return null;

  return (
    <div className="bottom-tab-bar">
      <nav aria-label="하단 메뉴">
        {TABS.map(({ label, to, Icon, paths }) => {
          const isActive = pathname === to || paths.some((path) => pathname.startsWith(path));

          return (
            <button
              key={to}
              className={isActive ? "text-[var(--purple4)]" : "text-[var(--grey4)]"}
              aria-current={isActive ? "page" : undefined}
              onClick={(event) => navigateWithRefresh(event, to)}
            >
              <Icon width={22} height={22} aria-hidden="true" />
              <span className="p-12-medium">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default BottomTabBar;
