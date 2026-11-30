import { ReactNode } from "react";

import { AccessLog, ViewLog } from "@/api/admin/dataApi";
import { toastAlert } from "@/utils/ToastAlert";

import { HighlightKey } from "./logConfig";
import { LogColumn } from "./LogTable";

/** 검색어 하이라이트 함수 — 값이 없으면 "-" */
export type HighlightFn = (text: string | null | undefined, key: HighlightKey) => ReactNode;

const EMPTY_TEXT = "-";

const copyUserId = async (userId: string) => {
  try {
    await navigator.clipboard.writeText(userId);
    toastAlert("유저 ID를 복사했습니다.", "success");
  } catch {
    toastAlert("유저 ID를 복사하지 못했습니다.", "error");
  }
};

const CopyIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    className="w-[14px] h-[14px]"
  >
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V5a2 2 0 0 1 2-2h10" />
  </svg>
);

const IdText = ({ value }: { value: string | null | undefined }) => (
  <span title={value ?? undefined} className="p-12-regular text-grey-7">
    {value || EMPTY_TEXT}
  </span>
);

const UserIdCell = ({ userId }: { userId: string }) => (
  <span className="flex items-center gap-[4px] min-w-0">
    <span title={userId} className="flex-1 min-w-0 truncate p-12-regular text-grey-7">
      {userId}
    </span>
    <button
      type="button"
      title="유저 ID 복사"
      aria-label="유저 ID 복사"
      onClick={() => copyUserId(userId)}
      className="grid flex-none place-items-center w-[22px] h-[22px] rounded-[5px] text-grey-4 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:bg-white hover:text-main cursor-pointer"
    >
      <CopyIcon />
    </button>
  </span>
);

/** "2026-11-10T17:42:11.123456"(KST) → 2026.11.10 / 17:42:11 */
const TimeCell = ({ value }: { value: string | null | undefined }) => {
  if (!value) return <>{EMPTY_TEXT}</>;

  const [date, time = ""] = value.split("T");

  return (
    <span className="tabular-nums">
      <span className="block">{date.replace(/-/g, ".")}</span>
      <span className="block p-12-regular text-grey-5">{time.slice(0, 8)}</span>
    </span>
  );
};

const noColumn = <T,>(): LogColumn<T> => ({
  key: "no",
  header: "No.",
  widthClassName: "w-[64px]",
  align: "center",
  className: "text-grey-5 tabular-nums",
  render: (_, no) => no.toLocaleString(),
});

const userColumns = <T extends { userId: string; nickname: string | null; email: string | null }>(
  highlight: HighlightFn
): LogColumn<T>[] => [
  {
    key: "userId",
    header: "유저 ID",
    widthClassName: "w-[136px]",
    render: (row) => (row.userId ? <UserIdCell userId={row.userId} /> : EMPTY_TEXT),
  },
  {
    key: "nickname",
    header: "닉네임",
    widthClassName: "w-[112px]",
    render: (row) => (
      <span title={row.nickname ?? undefined}>{highlight(row.nickname, "nickname")}</span>
    ),
  },
  {
    key: "email",
    header: "이메일",
    className: "text-grey-6",
    render: (row) => <span title={row.email ?? undefined}>{highlight(row.email, "email")}</span>,
  },
];

export const getViewLogColumns = (highlight: HighlightFn): LogColumn<ViewLog>[] => [
  noColumn<ViewLog>(),
  ...userColumns<ViewLog>(highlight),
  {
    key: "productId",
    header: "작품 ID",
    widthClassName: "w-[120px]",
    render: (row) => <IdText value={row.productId} />,
  },
  {
    key: "title",
    header: "작품 제목",
    className: "p-small-medium",
    render: (row) => <span title={row.title ?? undefined}>{highlight(row.title, "title")}</span>,
  },
  {
    key: "viewedAt",
    header: "열람 시각",
    widthClassName: "w-[112px]",
    render: (row) => <TimeCell value={row.viewedAt} />,
  },
];

export const getAccessLogColumns = (highlight: HighlightFn): LogColumn<AccessLog>[] => [
  noColumn<AccessLog>(),
  ...userColumns<AccessLog>(highlight),
  {
    key: "accessedAt",
    header: "접속 시각",
    widthClassName: "w-[112px]",
    render: (row) => <TimeCell value={row.accessedAt} />,
  },
];
