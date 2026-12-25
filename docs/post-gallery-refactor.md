# PostGallery 리팩토링 검증 기록

2026-09-30, 수정 전 Git 작업 트리에서 기준을 먼저 측정했다. 기존 미추적 Storybook 파일은 변경하지 않았다.

## 집계 기준

관련 구현 파일은 수정 전의 `PostGallery.tsx`, `postGallery.scss`, `postListApi.ts`, `PostHeaderControl.tsx`, `PostList.tsx`, `useToggleLike.ts`, `useWindowDimensions.ts`와 수정 후 새로 분리한 `GallerySearch.tsx`, `useGalleryWorks.ts`이다. 테스트 스크립트와 이 문서는 집계에서 제외한다. 전체 줄 수는 파일의 물리적 줄 수다. 코드 줄 수는 빈 줄과 주석만 있는 줄(`//`, `/*`, `*`, `*/`, JSX 주석)을 제외한다. 코드와 주석이 같은 줄에 있으면 코드 한 줄로 센다.

| 항목 | 변경 전 | 변경 후 | 변화 |
| --- | ---: | ---: | ---: |
| PostGallery 전체 줄 수 | 589 | 122 | -467 |
| PostGallery 코드 줄 수 | 503 | 112 | -391 |
| 관련 구현 파일 수 | 7 | 9 | +2 |
| 관련 구현 파일 코드 줄 수 | 897 | 761 | -136 |

카테고리별 배열과 페이지 상태는 매번 첫 페이지를 다시 조회해 캐시로 쓰이지 않았으므로, `useGalleryWorks`의 단일 조회 상태로 합쳤다. 공모 목록은 API가 `content`만 반환하므로 기존과 같이 빈 페이지가 나올 때 추가 조회를 멈춘다. 정렬은 URL 값만 읽으며, 잘못된 값이나 누락된 값은 `POPULAR`로 처리한다. 조회 조건 변경 시 요청 버전을 확인하여 이전 첫 페이지 및 추가 페이지 응답을 버린다.

## 확인 결과

- Storybook을 제외한 소스 타입 검사: 통과 (`npx tsc --noEmit --project scripts/tsconfig.gallery.json`)
- Vite 프로덕션 번들 생성: 통과 (`vite build`)
- 브라우저 회귀 검사: `scripts/post-gallery-smoke.cjs`의 7개 시나리오 통과. 기본 정렬, URL 뒤로·앞으로 가기, 카테고리 API 조건, 검색과 최근 검색어, 이전 첫 페이지 응답, 좋아요, 무한 스크롤과 이전 추가 페이지 응답을 검증했다.
- 전체 `npm run build`: 기존 미추적 파일 `src/components/button/RoundBtnXsBold.stories.tsx`의 필수 `text` prop 누락으로 타입 단계에서 실패. 리팩토링 파일의 타입 오류는 없었다.

브라우저 검사는 빌드 후 `npm run preview -- --host 127.0.0.1 --port 4174`를 실행한 상태에서 `node scripts/post-gallery-smoke.cjs`로 반복할 수 있다. 검사는 API를 고정 응답으로 대체하며 실제 서버의 데이터나 인증 상태를 변경하지 않는다.
