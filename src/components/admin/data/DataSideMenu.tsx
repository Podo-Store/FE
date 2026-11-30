import clsx from "clsx";

import { LOG_TYPE_ORDER, LOG_TYPES, LogType } from "./logConfig";

interface DataSideMenuProps {
  active: LogType;
  /** 메뉴 옆에 표시할 전체 기록 수 (통계 API) */
  counts: Partial<Record<LogType, number>>;
  onSelect: (type: LogType) => void;
}

const DataSideMenu = ({ active, counts, onSelect }: DataSideMenuProps) => {
  return (
    <nav
      aria-label="데이터 메뉴"
      className="sticky top-[24px] p-[12px] bg-white border border-grey-3 rounded-[10px] select-none"
    >
      {LOG_TYPE_ORDER.map((type, index) => {
        const { group, title } = LOG_TYPES[type];
        const isActive = type === active;
        const count = counts[type];

        return (
          <div key={type} className={clsx(index > 0 && "mt-[8px] pt-[8px] border-t border-grey-2")}>
            <p className="px-[12px] pt-[10px] pb-[6px] p-12-medium text-grey-5">{group}</p>
            <button
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onSelect(type)}
              className={clsx(
                "flex items-center justify-between w-full px-[12px] py-[10px] rounded-[8px] text-left cursor-pointer",
                isActive
                  ? "p-small-bold text-main bg-purple-10"
                  : "p-small-medium text-grey-7 hover:bg-grey-2"
              )}
            >
              {title}
              {count !== undefined && (
                <span className={clsx("p-12-medium", isActive ? "text-purple-7" : "text-grey-5")}>
                  {count.toLocaleString()}
                </span>
              )}
            </button>
          </div>
        );
      })}
    </nav>
  );
};

export default DataSideMenu;
