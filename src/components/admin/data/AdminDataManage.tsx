import { useCallback, useMemo } from "react";

import { AccessLogSearchType, ViewLogParams } from "@/api/admin/dataApi";
import { useAdminAccessLogs } from "@/hooks/useAdminAccessLogs";
import { useAdminStatistics } from "@/hooks/useAdminStatistics";
import { useAdminViewLogs } from "@/hooks/useAdminViewLogs";

import DataSideMenu from "./DataSideMenu";
import Highlight from "./Highlight";
import { getAccessLogColumns, getViewLogColumns, HighlightFn } from "./logColumns";
import { getHighlightKeys, LOG_TYPES, LogType } from "./logConfig";
import LogFilters, { EMPTY_FILTER, LogFilterValue } from "./LogFilters";
import LogTable from "./LogTable";
import { useLogSearchParams } from "./useLogSearchParams";

/** 어드민 데이터 탭 (대본 열람 기록 / 접속 기록) */
const AdminDataManage = () => {
  const [search, updateSearch] = useLogSearchParams();
  const { type, page, size, startDate, endDate, searchType, keyword } = search;
  const { group, title } = LOG_TYPES[type];

  const params: ViewLogParams = {
    page: page - 1, // API는 0부터 시작
    size,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    ...(keyword ? { searchType, keyword } : {}),
  };

  const viewQuery = useAdminViewLogs(params, { enabled: type === "view" });
  const accessQuery = useAdminAccessLogs(
    { ...params, searchType: params.searchType as AccessLogSearchType | undefined },
    { enabled: type === "access" }
  );
  const { data: stats } = useAdminStatistics();

  // 검색 중인 항목의 검색어를 표에서 강조
  const highlight = useMemo<HighlightFn>(() => {
    const keys = getHighlightKeys(type, searchType);
    return (text, key) => {
      if (!text) return "-";
      return keyword && keys.includes(key) ? <Highlight text={text} keyword={keyword} /> : text;
    };
  }, [type, searchType, keyword]);
  const viewColumns = useMemo(() => getViewLogColumns(highlight), [highlight]);
  const accessColumns = useMemo(() => getAccessLogColumns(highlight), [highlight]);

  const handleSelectType = (nextType: LogType) => {
    if (nextType === type) return;
    // 세부 탭을 바꾸면 페이지·필터를 초기화하고 페이지 크기만 유지
    updateSearch({ type: nextType, page: 1, ...EMPTY_FILTER });
  };
  // 조건이 바뀌면 1페이지부터 다시 조회
  const handleApplyFilters = (filters: LogFilterValue) => updateSearch({ ...filters, page: 1 });
  const handleResetFilters = () => updateSearch({ ...EMPTY_FILTER, page: 1 });
  const handlePageChange = useCallback(
    (nextPage: number) => updateSearch({ page: nextPage }),
    [updateSearch]
  );
  const handleSizeChange = (nextSize: number) => updateSearch({ size: nextSize, page: 1 });

  return (
    <div className="grid grid-cols-[200px_minmax(0,1fr)] items-start gap-[24px] mt-[40px] pb-[80px]">
      <DataSideMenu
        active={type}
        counts={{ view: stats?.viewLogCnt, access: stats?.accessLogCnt }}
        onSelect={handleSelectType}
      />

      <section className="flex flex-col gap-[16px] min-w-0">
        <div>
          <p className="mb-[6px] p-12-regular text-grey-5">
            데이터 › {group} › <span className="p-12-medium text-grey-7">{title}</span>
          </p>
          <h2 className="h4-bold">{title}</h2>
        </div>

        <LogFilters
          key={`filters-${type}`}
          type={type}
          value={{ startDate, endDate, searchType, keyword }}
          onApply={handleApplyFilters}
          onReset={handleResetFilters}
        />

        {type === "view" ? (
          <LogTable
            key="table-view"
            columns={viewColumns}
            query={viewQuery}
            page={page}
            size={size}
            onPageChange={handlePageChange}
            onSizeChange={handleSizeChange}
          />
        ) : (
          <LogTable
            key="table-access"
            columns={accessColumns}
            query={accessQuery}
            page={page}
            size={size}
            onPageChange={handlePageChange}
            onSizeChange={handleSizeChange}
          />
        )}
      </section>
    </div>
  );
};

export default AdminDataManage;
