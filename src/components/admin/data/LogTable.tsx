import { ReactNode, useEffect } from "react";
import { UseQueryResult } from "@tanstack/react-query";
import clsx from "clsx";

import { PageResponse } from "@/api/admin/dataApi";
import RoundBtnV2 from "@/components/button/round_btn/RoundBtnV2";
import PartialLoading from "@/components/loading/PartialLoading";

import LogPagination from "./LogPagination";
import { PAGE_SIZES } from "./logConfig";

export interface LogColumn<T> {
  key: string;
  header: string;
  /** 고정 폭 Tailwind 클래스 (없으면 남는 폭을 나눠 가짐) */
  widthClassName?: string;
  /** td 추가 클래스 */
  className?: string;
  align?: "center";
  /** no: 전체 목록 기준 순번 (1부터) */
  render: (row: T, no: number) => ReactNode;
}

interface LogTableProps<T extends { id: number }> {
  columns: LogColumn<T>[];
  query: UseQueryResult<PageResponse<T>, Error>;
  /** 1부터 시작 */
  page: number;
  size: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}

const cellPadding = "px-[10px] first:pl-[20px] last:pr-[20px]";

const LogTable = <T extends { id: number }>({
  columns,
  query,
  page,
  size,
  onPageChange,
  onSizeChange,
}: LogTableProps<T>) => {
  const { data, isPending, isError, error, isFetching, refetch } = query;
  const rows = data?.content ?? [];
  const total = data?.totalElements ?? 0;
  const totalPages = data?.totalPages ?? 0;
  const offset = (page - 1) * size;

  // 필터 변경 등으로 현재 페이지가 범위를 벗어나면 마지막 페이지로 이동
  useEffect(() => {
    if (data && data.totalPages > 0 && page > data.totalPages) onPageChange(data.totalPages);
  }, [data, page, onPageChange]);

  const renderMessageRow = (content: ReactNode) => (
    <tr>
      <td colSpan={columns.length} className="py-[72px] text-center">
        {content}
      </td>
    </tr>
  );

  const renderBody = () => {
    if (isPending) {
      return renderMessageRow(
        <div className="flex justify-center">
          <PartialLoading />
        </div>
      );
    }

    if (isError) {
      return renderMessageRow(
        <div className="flex flex-col items-center">
          <p className="p-medium-bold text-[var(--red)]">데이터를 불러오지 못했습니다.</p>
          <p className="mt-[4px] p-small-regular text-grey-6">{error.message}</p>
          <RoundBtnV2
            color="purple"
            className="mt-[16px] w-[120px] h-[40px] p-small-bold"
            onClick={() => refetch()}
          >
            다시 시도
          </RoundBtnV2>
        </div>
      );
    }

    if (rows.length === 0) {
      return renderMessageRow(
        <>
          <p className="p-medium-bold text-grey-7">데이터가 없습니다.</p>
          <p className="mt-[4px] p-small-regular text-grey-6">
            검색 조건을 바꿔 다시 조회해 주세요.
          </p>
        </>
      );
    }

    return rows.map((row, index) => (
      <tr key={row.id} className="group hover:bg-purple-10">
        {columns.map((column) => (
          <td
            key={column.key}
            className={clsx(
              cellPadding,
              "py-[12px] border-b border-grey-2 group-last:border-b-0 p-small-regular text-black truncate",
              column.align === "center" && "text-center",
              column.className
            )}
          >
            {column.render(row, offset + index + 1)}
          </td>
        ))}
      </tr>
    ));
  };

  return (
    <div className="bg-white border border-grey-3 rounded-[10px] overflow-hidden">
      <div className="flex items-center justify-between px-[20px] py-[16px] border-b border-grey-3">
        <p className="flex items-baseline gap-[6px]">
          <span className="p-medium-bold">전체</span>
          <span className="p-medium-bold text-main">{total.toLocaleString()}</span>
          <span className="p-small-regular text-grey-6">건</span>
        </p>
        <label className="flex items-center gap-[8px] p-small-regular text-grey-6">
          페이지당
          <select
            value={size}
            onChange={(e) => onSizeChange(Number(e.target.value))}
            className="h-[32px] px-[8px] p-12-regular text-black bg-white border border-grey-3 rounded-[6px] cursor-pointer"
          >
            {PAGE_SIZES.map((option) => (
              <option key={option} value={option}>
                {option}개
              </option>
            ))}
          </select>
        </label>
      </div>

      <table className="w-full table-fixed border-collapse">
        <colgroup>
          {columns.map((column) => (
            <col key={column.key} className={column.widthClassName} />
          ))}
        </colgroup>
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={clsx(
                  cellPadding,
                  "py-[12px] bg-grey-1 border-b border-grey-3 p-12-bold text-grey-6 truncate",
                  column.align === "center" ? "text-center" : "text-left"
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        {/* 페이지 이동 중에는 이전 목록을 흐리게 유지 */}
        <tbody className={clsx("transition-opacity", isFetching && !isPending && "opacity-50")}>
          {renderBody()}
        </tbody>
      </table>

      <div className="flex items-center justify-between px-[20px] py-[14px] border-t border-grey-3">
        <span className="p-small-regular text-grey-6 tabular-nums">
          {rows.length > 0
            ? `${(offset + 1).toLocaleString()}–${(offset + rows.length).toLocaleString()} / ${total.toLocaleString()}건`
            : "0건"}
        </span>
        <LogPagination page={page} totalPages={totalPages} onChange={onPageChange} />
      </div>
    </div>
  );
};

export default LogTable;
