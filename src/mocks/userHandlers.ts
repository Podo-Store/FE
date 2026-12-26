// 후기 작성, 구매, 마이페이지, 회원, 공연 소식의 개발용 가짜 API.
// 상태는 메모리에만 있어 새로고침하면 처음 데이터로 돌아간다.
import { http, HttpResponse } from "msw";
import type { ProfileAccountResponse } from "@/api/user/profile/accountApi";
import type { postReviewProps } from "@/api/user/review/reviewWriteApi";
import type {
  PerformanceListItem,
  PerformanceStatus,
} from "@/feature/performanceNews/performanceList/types";
import type { Review } from "@/types/review";
import {
  BASE,
  daysAgo,
  findDetailWork,
  getPdfResponse,
  makeFakeJwt,
  makePlaceholderImage,
  myReviews,
} from "./handlers";

const fail = (error: string, status = 400) => HttpResponse.json({ error }, { status });
const param = (request: Request, name: string) => new URL(request.url).searchParams.get(name) ?? "";
/** offset일 뒤의 날짜 (YYYY-MM-DD) */
const dayFromNow = (offset: number) => new Date(daysAgo(-offset)).toLocaleDateString("sv-SE");

/* ---------- 회원 ---------- */

// 오류 화면을 확인할 때 쓰는 값. 그 밖의 입력은 모두 성공한다.
const TAKEN_USER_ID = "mockuser";
const TAKEN_NICKNAME = "포도상점";
const TAKEN_EMAIL = "taken@example.com";
const WRONG_CODE = "000000";
const WRONG_PASSWORD = "wrong123!";

const account: ProfileAccountResponse = {
  id: "30000000-0000-4000-8000-000000000001",
  userId: TAKEN_USER_ID,
  email: "mockuser@example.com",
  socialLoginType: null,
  nickname: TAKEN_USER_ID,
  stageType: "SINGLE_GRAPE",
  accountNumber: null,
};

const makeTokens = (userId: string) => ({
  accessToken: makeFakeJwt({ id: userId, sub: userId, auth: false }),
  refreshToken: makeFakeJwt({ id: userId, sub: userId, type: "refresh" }),
});

const authHandlers = [
  http.post(`${BASE}/auth/checkUserId`, async ({ request }) => {
    // check: true면 가입 전 중복 확인, false면 가입된 아이디인지 확인
    const { userId, check } = (await request.json()) as { userId: string; check: boolean };
    if (check && userId === TAKEN_USER_ID) return fail("아이디 중복", 409);
    return HttpResponse.json(true);
  }),
  http.post(`${BASE}/auth/checkNickname`, async ({ request }) => {
    const { nickname } = (await request.json()) as { nickname: string };
    return nickname === TAKEN_NICKNAME ? fail("닉네임 중복", 409) : HttpResponse.json(true);
  }),
  http.post(`${BASE}/auth/mailSend`, async ({ request }) => {
    const { email } = (await request.json()) as { email: string };
    return email === TAKEN_EMAIL ? fail("이메일 중복", 409) : HttpResponse.json(true);
  }),
  http.post(`${BASE}/auth/mailauthCheck`, async ({ request }) => {
    const { authNum } = (await request.json()) as { authNum: string };
    return authNum === WRONG_CODE ? fail("인증 번호 불일치") : HttpResponse.json(true);
  }),
  http.post(`${BASE}/auth/signup`, async ({ request }) => {
    const body = (await request.json()) as { userId: string; nickname: string; email: string };
    Object.assign(account, {
      userId: body.userId,
      nickname: body.nickname,
      email: body.email,
      socialLoginType: null,
    });
    return HttpResponse.json({ ...makeTokens(body.userId), nickname: body.nickname });
  }),
  http.post(`${BASE}/auth/find/mailSend`, () => HttpResponse.json(true)),
  http.post(`${BASE}/auth/findUserId`, async ({ request }) => {
    const { authNum } = (await request.json()) as { authNum: string };
    if (authNum === WRONG_CODE) return fail("인증 번호 불일치");
    return HttpResponse.json({ userId: account.userId, date: "2026-03-02" });
  }),
  http.post(`${BASE}/auth/findPassword`, async ({ request }) => {
    const { authNum, userId } = (await request.json()) as { authNum: string; userId: string };
    if (authNum === WRONG_CODE) return fail("인증 번호 불일치");
    return HttpResponse.json({ accessToken: makeTokens(userId).accessToken });
  }),
  http.post(`${BASE}/auth/resetPassword`, () => HttpResponse.json(true)),
  http.post(`${BASE}/auth/social/signin`, () =>
    HttpResponse.json({ ...makeTokens(account.userId), nickname: account.nickname })
  ),
  // 소셜 로그인: 외부 로그인 창을 건너뛰고 바로 콜백 화면으로 보낸다.
  http.get(`${BASE}/auth/:type`, () => {
    const query = new URLSearchParams({
      result: "LOGIN",
      ...makeTokens(account.userId),
      nickname: account.nickname,
    });
    return HttpResponse.json({
      redirectURL: `${globalThis.location.origin}/auth/callback?${query}`,
    });
  }),
];

const accountHandlers = [
  http.get(`${BASE}/profile/account`, () => HttpResponse.json(account)),
  http.post(`${BASE}/profile/confirm`, async ({ request }) => {
    const { password } = (await request.json()) as { password: string };
    return password === WRONG_PASSWORD ? fail("비밀번호 불일치") : HttpResponse.json(true);
  }),
  http.patch(`${BASE}/profile/updateNickname`, async ({ request }) => {
    account.nickname = ((await request.json()) as { nickname: string }).nickname;
    return HttpResponse.json(true);
  }),
  http.patch(`${BASE}/profile/updatePassword`, () => HttpResponse.json(true)),
  http.put(`${BASE}/profile/settlement`, async ({ request }) => {
    account.accountNumber = ((await request.json()) as { accountNumber: string }).accountNumber;
    return HttpResponse.json(true);
  }),
  http.delete(`${BASE}/profile/deleteUser`, () => HttpResponse.json(true)),
];

/* ---------- 후기 작성 ---------- */

const findReviewEntry = (reviewId: string) =>
  [...myReviews.entries()].find(([, review]) => review.id === reviewId);

const reviewHandlers = [
  http.get(`${BASE}/scripts/review/:productId`, ({ params }) => {
    const productId = String(params.productId);
    const work = findDetailWork(productId);
    if (!work) return fail("상품을 찾을 수 없습니다.", 404);
    const review = myReviews.get(productId);
    return HttpResponse.json({
      imagePath: work.imagePath,
      title: work.title,
      writer: work.writer,
      id: review?.id ?? null,
      rating: review?.rating ?? null,
      standardType: review?.standardType ?? null,
      content: review?.content ?? null,
    });
  }),
  http.post(`${BASE}/scripts/review`, async ({ request }) => {
    const body = (await request.json()) as postReviewProps;
    if (!findDetailWork(body.productId)) return fail("상품을 찾을 수 없습니다.", 404);
    if (myReviews.has(body.productId)) return fail("이미 작성된 후기가 있습니다.", 409);
    myReviews.set(body.productId, {
      id: crypto.getRandomValues(new Uint32Array(2)).join("-"),
      nickname: account.nickname,
      stageType: account.stageType ?? "DEFAULT",
      date: new Date().toISOString(),
      isEdited: false,
      myself: true,
      rating: body.rating,
      standardType: body.standardType,
      content: body.content,
      isLike: false,
      likeCount: 0,
    });
    return HttpResponse.json(true);
  }),
  http.patch(`${BASE}/scripts/review/:reviewId`, async ({ params, request }) => {
    const review = findReviewEntry(String(params.reviewId))?.[1];
    if (!review) return fail("후기를 찾을 수 없습니다.", 404);
    const changes = (await request.json()) as Partial<Review>;
    Object.assign(review, changes, { isEdited: true });
    return HttpResponse.json(true);
  }),
  http.delete(`${BASE}/scripts/review/:reviewId`, ({ params }) => {
    const entry = findReviewEntry(String(params.reviewId));
    if (!entry) return fail("후기를 찾을 수 없습니다.", 404);
    myReviews.delete(entry[0]);
    return HttpResponse.json(true);
  }),
];

/* ---------- 주문·구매한 작품 ---------- */

interface Applicant {
  name: string;
  phoneNumber: string;
  address: string;
}

interface Order {
  id: string;
  /** 결제 전 주문은 구매한 작품에 나오지 않는다. */
  isPaid: boolean;
  orderDate: string;
  productId: string;
  script: boolean;
  performanceAmount: number;
  refundedAmount: number;
  performanceDates: { date: string }[];
  applicant: Applicant;
  /** 작가가 작품을 삭제한 경우의 화면 확인용 */
  isDeleted?: boolean;
}

const emptyApplicant: Applicant = { name: "", phoneNumber: "", address: "" };

const orders: Order[] = [
  {
    id: "MOCK-1001",
    isPaid: true,
    orderDate: `${dayFromNow(-3)}T14:20:00`,
    productId: "4",
    script: true,
    performanceAmount: 3,
    refundedAmount: 0,
    performanceDates: [{ date: `${dayFromNow(20)}T19:30:00` }],
    applicant: {
      name: "김포도",
      phoneNumber: "010-0000-0000",
      address: "서울특별시 테스트구 테스트로 1",
    },
  },
  {
    id: "MOCK-1002",
    isPaid: true,
    orderDate: `${dayFromNow(-3)}T10:05:00`,
    productId: "6",
    script: true,
    performanceAmount: 0,
    refundedAmount: 0,
    performanceDates: [],
    applicant: emptyApplicant,
  },
  {
    id: "MOCK-1003",
    isPaid: true,
    orderDate: `${dayFromNow(-40)}T18:45:00`,
    productId: "12",
    script: true,
    performanceAmount: 0,
    refundedAmount: 0,
    performanceDates: [],
    applicant: emptyApplicant,
    isDeleted: true,
  },
];

const findOrder = (id: string) => orders.find((order) => order.id === id);
const getPossibleCount = (order: Order) =>
  order.performanceAmount - order.refundedAmount - order.performanceDates.length;

/** 구매일이 같은 주문끼리 묶는다. */
const toOrderList = (list: Order[]) => {
  const groups = new Map<string, Order[]>();
  [...list]
    .sort((a, b) => b.orderDate.localeCompare(a.orderDate))
    .forEach((order) => {
      const date = order.orderDate.slice(0, 10);
      groups.set(date, [...(groups.get(date) ?? []), order]);
    });

  return [...groups.entries()].map(([date, group]) => ({
    date,
    orders: group.map((order) => {
      const work = findDetailWork(order.productId);
      return {
        id: order.id,
        productId: order.productId,
        title: work?.title,
        writer: work?.writer,
        imagePath: work?.imagePath,
        script: order.script,
        scriptPrice: work?.scriptPrice ?? 0,
        performance: work?.performance ?? false,
        performancePrice: (work?.performancePrice ?? 0) * order.performanceAmount,
        buyPerformance: work?.performance ? 2 : 0, // 0: 구매 불가, 2: 구매 가능
        possibleCount: getPossibleCount(order),
        delete: order.isDeleted ?? false,
      };
    }),
  }));
};

const orderHandlers = [
  http.get(`${BASE}/order/item`, ({ request }) => {
    const work = findDetailWork(param(request, "productId"));
    if (!work) return fail("상품을 찾을 수 없습니다.", 404);
    if (work.writer === "테스트작가") return fail("본인 작품 구매 불가");
    return HttpResponse.json({
      imagePath: work.imagePath,
      title: work.title,
      writer: work.writer,
      scriptPrice: param(request, "script") === "true" ? work.scriptPrice : 0,
      performancePrice: work.performancePrice,
      performanceTotalPrice: work.performancePrice * Number(param(request, "performanceAmount")),
    });
  }),
  http.post(`${BASE}/order/item`, async ({ request }) => {
    const body = (await request.json()) as {
      orderItem: { productId: string; script: boolean; performanceAmount: number }[];
      applicant?: Applicant;
    };
    const [item] = body.orderItem;
    if (!findDetailWork(item.productId)) return fail("상품을 찾을 수 없습니다.", 404);
    const id = `MOCK-${Date.now()}`;
    orders.push({
      id,
      isPaid: false,
      orderDate: `${dayFromNow(0)}T${new Date().toTimeString().slice(0, 8)}`,
      productId: item.productId,
      script: item.script,
      performanceAmount: item.performanceAmount,
      refundedAmount: 0,
      performanceDates: [],
      applicant: body.applicant ?? emptyApplicant,
    });
    return HttpResponse.json({ pgOrderId: id });
  }),
  http.get(`${BASE}/order/success`, ({ request }) => {
    const order = findOrder(param(request, "pgOrderId"));
    const work = order && findDetailWork(order.productId);
    if (!order || !work) return fail("주문을 찾을 수 없습니다.", 404);
    order.isPaid = true;
    return HttpResponse.json({
      orderDate: order.orderDate,
      title: work.title,
      script: order.script,
      scriptPrice: work.scriptPrice,
      performanceAmount: order.performanceAmount,
      performancePrice: work.performancePrice * order.performanceAmount,
    });
  }),

  http.get(`${BASE}/profile/orderScripts`, () =>
    HttpResponse.json({ orderList: toOrderList(orders.filter((o) => o.isPaid && o.script)) })
  ),
  http.get(`${BASE}/profile/orderPerformances`, () =>
    HttpResponse.json({
      orderList: toOrderList(orders.filter((o) => o.isPaid && o.performanceAmount > 0)),
    })
  ),
  http.get(`${BASE}/profile/download`, async ({ request }) => {
    if (!findOrder(param(request, "id"))) return fail("구매 내역을 찾을 수 없습니다.", 404);
    return new HttpResponse(await getPdfResponse(), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="mock-script.pdf"',
      },
    });
  }),

  // 공연 날짜 신청
  http.get(`${BASE}/profile/apply`, ({ request }) => {
    const order = findOrder(param(request, "id"));
    const work = order && findDetailWork(order.productId);
    if (!order || !work) return fail("구매 내역을 찾을 수 없습니다.", 404);
    return HttpResponse.json({
      imagePath: work.imagePath,
      title: work.title,
      writer: work.writer,
      applicant: order.applicant,
      performanceDate: order.performanceDates,
      performanceAmount: order.performanceAmount - order.refundedAmount,
    });
  }),
  http.post(`${BASE}/profile/apply`, async ({ request }) => {
    const body = (await request.json()) as {
      orderItemId: string;
      performanceDate: { date: string }[];
    };
    const order = findOrder(body.orderItemId);
    if (!order) return fail("구매 내역을 찾을 수 없습니다.", 404);
    if (body.performanceDate.length > getPossibleCount(order)) {
      return fail("공연 가능 횟수를 초과했습니다.");
    }
    order.performanceDates.push(...body.performanceDate);
    return HttpResponse.json(true);
  }),

  // 공연권 환불
  http.get(`${BASE}/profile/refund`, ({ request }) => {
    const order = findOrder(param(request, "id"));
    const work = order && findDetailWork(order.productId);
    if (!order || !work) return fail("구매 내역을 찾을 수 없습니다.", 404);
    return HttpResponse.json({
      scriptImage: work.imagePath,
      title: work.title,
      writer: work.writer,
      performancePrice: work.performancePrice,
      orderDate: order.orderDate,
      orderNum: order.id,
      orderAmount: order.performanceAmount,
      orderPrice: work.performancePrice * order.performanceAmount,
      possibleAmount: getPossibleCount(order),
      possiblePrice: work.performancePrice * getPossibleCount(order),
    });
  }),
  http.post(`${BASE}/profile/refund`, async ({ request }) => {
    const body = (await request.json()) as { orderItemId: string; refundAmount: number };
    const order = findOrder(body.orderItemId);
    if (!order) return fail("구매 내역을 찾을 수 없습니다.", 404);
    if (body.refundAmount > getPossibleCount(order)) return fail("환불 가능 수량을 초과했습니다.");
    order.refundedAmount += body.refundAmount;
    return HttpResponse.json(true);
  }),
];

/* ---------- 작가 공간 ---------- */

const authorHandlers = [
  http.post(`${BASE}/register`, () => HttpResponse.json(true)),
  // 신청된 공연: 공연권을 파는 작품에만 신청이 있다.
  http.get(`${BASE}/profile/requested`, ({ request }) => {
    const work = findDetailWork(param(request, "id"));
    if (!work) return fail("상품을 찾을 수 없습니다.", 404);
    const { imagePath, title, writer, plot, script, scriptPrice, performance, performancePrice } =
      work;
    return HttpResponse.json({
      productInfo: {
        imagePath,
        title,
        writer,
        plot,
        script,
        scriptPrice,
        scriptQuantity: script ? 12 : 0,
        performance,
        performancePrice,
        performanceQuantity: performance ? 4 : 0,
      },
      dateRequestedList: performance
        ? [
            {
              date: dayFromNow(-2),
              requestedInfo: [
                {
                  amount: 2,
                  name: "김포도",
                  phoneNumber: "010-0000-0000",
                  address: "서울특별시 테스트구 테스트로 1",
                  performanceDateList: [
                    { date: `${dayFromNow(14)}T19:30:00`, isRefunded: false },
                    { date: null, isRefunded: false },
                  ],
                },
              ],
            },
            {
              date: dayFromNow(-9),
              requestedInfo: [
                {
                  amount: 2,
                  name: "이무대",
                  phoneNumber: "010-0000-0001",
                  address: "부산광역시 테스트구 테스트로 2",
                  performanceDateList: [
                    { date: null, isRefunded: true },
                    { date: null, isRefunded: true },
                  ],
                },
              ],
            },
          ]
        : [],
    });
  }),
];

/* ---------- 공연 소식 ---------- */

const makePerformance = (
  index: number,
  title: string,
  place: string,
  startOffset: number,
  endOffset: number,
  isUsed: boolean,
  isOwner = false
): PerformanceListItem => ({
  id: `performance-${index}`,
  posterPath: makePlaceholderImage(500 + index),
  title,
  place,
  startDate: dayFromNow(startOffset),
  endDate: dayFromNow(endOffset),
  isUsed,
  isOwner,
  link: "https://example.com",
});

const performances: PerformanceListItem[] = [
  makePerformance(1, "두 개의 달", "대학로 포도소극장", -5, 10, true, true),
  makePerformance(2, "빛의 잔해", "홍대 작은무대", -2, 3, true),
  makePerformance(3, "여름의 마지막 기차", "부산 바다극장", -8, 20, false),
  makePerformance(4, "거울 속의 나", "대학로 포도소극장", 7, 21, true),
  makePerformance(5, "골목 끝 사진관", "대구 시민회관", 12, 14, false),
  makePerformance(6, "해질 무렵", "인천 별빛홀", 30, 45, true, true),
  makePerformance(7, "우리가 남긴 것들", "대학로 포도소극장", -60, -45, true),
  makePerformance(8, "겨울 정거장", "광주 예술극장", -40, -38, false),
  makePerformance(9, "세 번째 문", "홍대 작은무대", -30, -20, true),
];

const PERFORMANCE_PAGE_SIZE = 20;

const getPerformanceStatus = ({ startDate, endDate }: PerformanceListItem): PerformanceStatus => {
  const today = dayFromNow(0);
  if (startDate > today) return "UPCOMING";
  return endDate < today ? "PAST" : "ONGOING";
};

/** isUsed가 true일 때만 포도상점 작품으로 좁힌다. */
const filterPerformances = (request: Request, status: string) =>
  performances.filter(
    (item) =>
      getPerformanceStatus(item) === status && (param(request, "isUsed") !== "true" || item.isUsed)
  );

const readPerformanceForm = async (request: Request): Promise<Partial<PerformanceListItem>> => {
  const form = await request.formData();
  const changes: Partial<PerformanceListItem> = {};
  (["title", "place", "startDate", "endDate", "link"] as const).forEach((key) => {
    if (form.has(key)) changes[key] = String(form.get(key));
  });
  if (form.has("isUsed")) changes.isUsed = form.get("isUsed") === "true";
  const poster = form.get("poster");
  if (poster instanceof File) changes.posterPath = URL.createObjectURL(poster);
  return changes;
};

const performanceHandlers = [
  http.get(`${BASE}/performance/main/:status`, ({ params, request }) =>
    HttpResponse.json(filterPerformances(request, String(params.status).toUpperCase()))
  ),
  http.get(`${BASE}/performance/`, ({ request }) => {
    const page = Number(param(request, "page"));
    return HttpResponse.json(
      filterPerformances(request, param(request, "status")).slice(
        page * PERFORMANCE_PAGE_SIZE,
        (page + 1) * PERFORMANCE_PAGE_SIZE
      )
    );
  }),
  http.get(`${BASE}/performance/:id`, ({ params }) => {
    const item = performances.find(({ id }) => id === params.id);
    return item ? HttpResponse.json(item) : fail("공연 소식을 찾을 수 없습니다.", 404);
  }),
  http.post(`${BASE}/performance/register`, async ({ request }) => {
    const index = performances.length + 1;
    performances.unshift({
      ...makePerformance(index, "", "", 0, 0, false, true),
      ...(await readPerformanceForm(request)),
    });
    return HttpResponse.json(true);
  }),
  http.patch(`${BASE}/performance/:id`, async ({ params, request }) => {
    const item = performances.find(({ id }) => id === params.id);
    if (!item) return fail("공연 소식을 찾을 수 없습니다.", 404);
    Object.assign(item, await readPerformanceForm(request));
    return HttpResponse.json(true);
  }),
];

/* ---------- 회사 소개 ---------- */

const companyHandlers = [
  http.get(`${BASE}/introduce/statistics`, () =>
    HttpResponse.json({ userCnt: 1280, scriptCnt: 342, viewCnt: 58210, reviewCnt: 907 })
  ),
];

export const userHandlers = [
  ...authHandlers,
  ...accountHandlers,
  ...reviewHandlers,
  ...orderHandlers,
  ...authorHandlers,
  ...performanceHandlers,
  ...companyHandlers,
];
