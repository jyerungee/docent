# 꼬마 도슨트 - 명화 감상 질문 카드 생성기

명화 이미지를 올리고 학년군을 고르면, Gemini가 감상 카드 4장을 만들어 주는 교사용 웹앱입니다.

- 도슨트 해설
- 펠드만 감상 질문 (묘사·분석·해석·판단)
- 조형 요소 찾기 미션 3개
- 따라 해 볼 표현 활동

## 파일 구조

```
api/analyze.js      Vercel 서버리스 함수 (Gemini 호출, API 키는 여기서만 읽음)
public/index.html   화면
public/app.js       화면 동작
vercel.json         Vercel 설정
package.json
.gitignore
.env.example        환경변수 예시 (진짜 키 넣지 않기)
```

## 배포 순서

1. GitHub에서 새 저장소를 만든다. (예: kkoma-docent)
2. 압축을 푼 폴더 **안의 파일과 폴더를 전부** 저장소에 올린다.
   - api, public 폴더가 저장소 맨 바깥에 바로 보여야 한다.
   - 폴더째 올려서 `kkoma-docent/api/...`처럼 한 겹 더 생기면 안 된다.
3. Vercel → Add New → Project → GitHub 저장소 Import
   - Framework Preset: **Other**
4. Environment Variables에 `GEMINI_API_KEY`를 넣고 Deploy
5. 배포된 주소를 열어 확인한다.

환경변수를 바꾼 뒤에는 Deployments에서 **Redeploy**해야 적용됩니다.

## 환경변수

| 이름 | 필수 | 설명 |
| --- | --- | --- |
| GEMINI_API_KEY | 필수 | Gemini API 키 |
| ACCESS_CODE | 선택 | 설정하면 이 코드를 아는 사람만 사용. 비워 두면 누구나 사용 |
| GEMINI_MODEL | 선택 | 기본값 gemini-3.8-flash. 오류가 나면 AI Studio에서 지금 쓸 수 있는 모델 이름으로 바꾼다 |
| THINKING_LEVEL | 선택 | 모델이 지원하지 않는 값이면 400 오류가 나므로 오류가 나면 삭제 |

## 지켜야 할 것

- API 키는 코드나 GitHub에 절대 넣지 않는다. Vercel 환경변수에만 넣는다.
- 학생 사진이나 이름이 들어간 자료는 올리지 않는다. 저작권이 끝난 명화(모네, 고흐, 쇠라 등)를 쓴다.
- 교사용 도구다. 학생에게는 링크를 주지 않는다. (Gemini API는 18세 미만 대상 서비스에 쓸 수 없음)
- 링크를 아는 누구나 무료 한도를 쓸 수 있으므로, 사용량이 이상하게 늘면 ACCESS_CODE를 설정한다.

## 문제가 생기면

| 화면 문구 | 확인할 것 |
| --- | --- |
| 서버 설정 오류예요 | GEMINI_API_KEY를 넣었는지, 넣은 뒤 Redeploy 했는지 |
| 분석 중 오류가 생겼어요 | Vercel → Logs에서 `[gemini] 오류` 줄 확인. 모델 이름이 틀렸으면 GEMINI_MODEL 수정 |
| 요청이 몰려 잠시 처리할 수 없어요 | 무료 한도 초과. 잠시 뒤 다시 시도 |
| 이 그림은 안전 필터에 걸려 분석할 수 없어요 | 누드가 있는 명화 등. 풍경화·정물화로 시도 |
| 글꼴이 맑은 고딕으로 보임 | index.html의 Pretendard CDN 주소 확인 |
