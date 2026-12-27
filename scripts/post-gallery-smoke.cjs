const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.GALLERY_URL || "http://127.0.0.1:4174";
const requests = [];
const likeRequests = [];
const script = (title, id) => ({
  id,
  title,
  writer: "검증 작가",
  imagePath: "",
  script: false,
  scriptPrice: 0,
  performance: false,
  performancePrice: 0,
  checked: "PASS",
  date: "2026-01-01",
  like: false,
  likeCount: 0,
  viewCount: 0,
});
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ serviceWorkers: "block" });
    await context.addCookies([
      { name: "accessToken", value: "test.token.value", url: base },
      { name: "refreshToken", value: "test-refresh", url: base },
    ]);
    const page = await context.newPage();
    page.on("dialog", (dialog) => dialog.dismiss());
    page.on("pageerror", (error) => {
      throw error;
    });

    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.pathname === "/scripts/v2" || url.pathname === "/scripts/contest") {
        const pageNumber = Number(url.searchParams.get("page"));
        const category = url.pathname.endsWith("contest")
          ? "CONTEST"
          : url.searchParams.get("playType") || "ALL";
        const sort = url.searchParams.get("sortType");
        const search = url.searchParams.get("search") || "";
        requests.push({ category, sort, search, page: pageNumber });
        if (search === "slow" || (search === "pageRace" && pageNumber === 1)) {
          await pause(900);
        }
        const title =
          search === "pageRace" && pageNumber === 1
            ? "STALE PAGE"
            : `${category}-${sort}-${search}-${pageNumber}`;
        const content =
          pageNumber < 2 ? [script(title, `${category}-${sort}-${search}-${pageNumber}`)] : [];
        return route.fulfill({
          json: url.pathname.endsWith("contest") ? { content } : { content, last: pageNumber >= 1 },
        });
      }
      if (url.pathname.startsWith("/scripts/like/")) {
        likeRequests.push(url.pathname);
        await pause(450);
        return route.fulfill({ json: { message: "like" } });
      }
      if (url.origin === base) return route.continue();
      return route.abort();
    });

    await page.goto(base);
    await page.getByRole("heading", { name: "ALL-POPULAR--0" }).waitFor();
    assert.equal(requests[0].sort, "POPULAR");
    console.log("PASS initial list and default URL sort");

    await page.getByRole("button", { name: "조회수순" }).click();
    await page.getByText("최신순", { exact: true }).last().click();
    await page.getByRole("heading", { name: "ALL-LATEST--0" }).waitFor();
    assert.equal(new URL(page.url()).searchParams.get("sortType"), "LATEST");
    await page.goBack();
    await page.getByRole("heading", { name: "ALL-POPULAR--0" }).waitFor();
    await page.getByRole("button", { name: "조회수순" }).waitFor();
    await page.goForward();
    await page.getByRole("heading", { name: "ALL-LATEST--0" }).waitFor();
    await page.getByRole("button", { name: "최신순" }).waitFor();
    console.log("PASS sort URL, selection, API, back and forward");

    await page.getByRole("tab", { name: "단편" }).click();
    await page.getByRole("heading", { name: "SHORT-LATEST--0" }).waitFor();
    const shortCard = page.getByRole("heading", { name: "SHORT-LATEST--0" }).locator("xpath=../..");
    await shortCard.getByRole("button").click();
    assert.equal(await shortCard.locator('img[alt="Like"] + span').textContent(), "0");
    await page.waitForFunction(() => {
      const heading = [...document.querySelectorAll("h2")].find(
        (node) => node.textContent === "SHORT-LATEST--0"
      );
      return (
        heading?.parentElement?.parentElement?.querySelector('img[alt="Like"] + span')
          ?.textContent === "1"
      );
    });
    await page.getByRole("tab", { name: "장편" }).click();
    await page.getByRole("heading", { name: "LONG-LATEST--0" }).waitFor();
    await page.getByRole("tab", { name: "공모" }).click();
    await page.getByRole("heading", { name: "CONTEST-LATEST--0" }).waitFor();
    assert(requests.some((r) => r.category === "CONTEST" && r.sort === "LATEST"));
    console.log("PASS short, long and contest category requests");

    await page.getByRole("tab", { name: "전체" }).click();
    await page.getByRole("heading", { name: "ALL-LATEST--0" }).waitFor();
    const searchBox = page.getByRole("textbox", { name: "작품 검색" });
    await searchBox.fill(" alpha ");
    await searchBox.press("Enter");
    await page.getByRole("heading", { name: "ALL-LATEST-alpha-0" }).waitFor();
    await searchBox.focus();
    await page.getByText("alpha", { exact: true }).last().waitFor();
    await page.getByRole("button", { name: "전체 삭제" }).click();
    await page.getByText("최근 검색어가 없습니다.").waitFor();
    console.log("PASS submitted search and recent-search controls");

    await searchBox.fill("slow");
    await searchBox.press("Enter");
    await page.waitForFunction(
      () => document.querySelector("input[aria-label='작품 검색']")?.value === "slow"
    );
    await searchBox.fill("fast");
    await searchBox.press("Enter");
    await page.getByRole("heading", { name: "ALL-LATEST-fast-0" }).waitFor();
    await pause(1100);
    assert.equal(await page.getByRole("heading", { name: "ALL-LATEST-fast-0" }).count(), 1);
    assert.equal(await page.getByRole("heading", { name: "ALL-LATEST-slow-0" }).count(), 0);
    console.log("PASS stale first-page response ignored");

    const card = page.getByRole("heading", { name: "ALL-LATEST-fast-0" }).locator("xpath=../..");
    await card.getByRole("button").click();
    assert.equal(await card.locator('img[alt="Like"] + span').textContent(), "1");
    await page.waitForFunction(() => {
      const heading = [...document.querySelectorAll("h2")].find(
        (node) => node.textContent === "ALL-LATEST-fast-0"
      );
      return (
        heading?.parentElement?.parentElement?.querySelector('img[alt="Like"] + span')
          ?.textContent === "1"
      );
    });
    assert.equal(likeRequests.length, 2);
    console.log("PASS authenticated like request and count update");

    await searchBox.fill("pageRace");
    await searchBox.press("Enter");
    await page.getByRole("heading", { name: "ALL-LATEST-pageRace-0" }).waitFor();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForFunction(() => document.body.innerText.includes("ALL-LATEST-pageRace-0"));
    await page.waitForTimeout(200);
    assert(requests.some((r) => r.search === "pageRace" && r.page === 1));
    await page.getByRole("button", { name: "최신순" }).click();
    await page.getByText("좋아요순", { exact: true }).last().click();
    await page.getByRole("heading", { name: "ALL-LIKE_COUNT-pageRace-0" }).waitFor();
    await pause(1100);
    assert.equal(await page.getByRole("heading", { name: "STALE PAGE" }).count(), 0);
    console.log("PASS infinite scroll and stale additional-page response ignored");

    await page.screenshot({ path: "/private/tmp/post-gallery-after.png", fullPage: true });
    console.log("Screenshot: /private/tmp/post-gallery-after.png");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
