import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Footer from "../pages/Footer";
import MainNav from "../pages/MainNav";
import BottomTabBar from "@/components/navBar/BottomTabBar";
import useWindowDimensions from "@/hooks/useWindowDimensions";

import "./DefaultLayout.css";

const DefaultLayout = () => {
  // route 이동 시 최상단 이동
  const { pathname } = useLocation();
  const { isSmallMobile } = useWindowDimensions().widthConditions;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="__default-layout__">
      {/* 모바일 대본 열람 화면은 로고 헤더 대신 작품 제목 바만 쓴다 */}
      {!(isSmallMobile && pathname.startsWith("/view/")) && <MainNav />}
      <Outlet />
      <Footer />
      <BottomTabBar />
    </div>
  );
};

export default DefaultLayout;
