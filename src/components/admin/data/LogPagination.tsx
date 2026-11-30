import clsx from "clsx";

interface LogPaginationProps {
  /** 1부터 시작 */
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

/** 첫·마지막 페이지와 현재 페이지 앞뒤 2개를 보여주고 나머지는 말줄임 */
const getPageItems = (page: number, totalPages: number): (number | "ellipsis")[] => {
  const items: (number | "ellipsis")[] = [];

  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || Math.abs(i - page) <= 2) items.push(i);
    else if (items[items.length - 1] !== "ellipsis") items.push("ellipsis");
  }

  return items;
};

const baseButton =
  "min-w-[32px] h-[32px] px-[6px] rounded-[16px] tabular-nums cursor-pointer disabled:cursor-default";

const LogPagination = ({ page, totalPages, onChange }: LogPaginationProps) => {
  const lastPage = Math.max(1, totalPages);

  return (
    <div className="flex gap-[4px]">
      <button
        type="button"
        aria-label="이전 페이지"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={clsx(
          baseButton,
          "p-small-regular text-grey-7 hover:bg-grey-2 disabled:text-grey-4 disabled:hover:bg-transparent"
        )}
      >
        ‹
      </button>

      {getPageItems(page, lastPage).map((item, index) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${index}`}
            className="min-w-[24px] leading-[32px] text-center text-grey-5"
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? "page" : undefined}
            onClick={() => item !== page && onChange(item)}
            className={clsx(
              baseButton,
              item === page
                ? "p-small-bold text-white bg-main"
                : "p-small-regular text-grey-7 hover:bg-grey-2"
            )}
          >
            {item}
          </button>
        )
      )}

      <button
        type="button"
        aria-label="다음 페이지"
        disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}
        className={clsx(
          baseButton,
          "p-small-regular text-grey-7 hover:bg-grey-2 disabled:text-grey-4 disabled:hover:bg-transparent"
        )}
      >
        ›
      </button>
    </div>
  );
};

export default LogPagination;
