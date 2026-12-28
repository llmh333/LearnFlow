---
paths:
  - "frontend/**"
---

# Frontend rules (Vite / React / TypeScript)

Chi tiết cho AGENTS.md §1.5.

## Cấu trúc

```
frontend/src/
├── api/
│   ├── client.ts               // fetch wrapper: gắn Bearer, parse ProblemDetail, ném ApiError, 401 -> refresh rồi thử lại
│   └── <domain>.ts             // hàm thuần gọi API: fetchVocabularyList, createVocabulary...
├── hooks/use<Domain>.ts        // wrap react-query, export <domain>Keys
├── pages/<Name>Page.tsx
├── components/
│   ├── ui/                     // Button, Input, Select, Card, Dialog, Badge — dùng chung
│   └── <domain>/<Name>.tsx
├── stores/authStore.ts, uiStore.ts   // zustand; auth KHÔNG persist
├── types/domain.ts             // mirror DTO backend, viết tay
├── lib/cn.ts, lib/format.ts
└── router.tsx
```

## Quy tắc

- Tên file component = tên component, PascalCase. Hook `useXxx`. Hàm API dùng động từ:
  `fetch*`, `create*`, `update*`, `delete*`.
- Query key tập trung mỗi domain:
  `export const vocabularyKeys = { all: ['vocabulary'], list: (p) => [...], detail: (id) => [...] }`.
  Không viết mảng key rời rạc trong component.
- Server state **chỉ** ở react-query. Zustand chỉ giữ auth token + UI state (ví dụ ngôn ngữ đang chọn).
- `types/domain.ts` mirror DTO backend bằng tay; đổi DTO backend thì đổi type ở cùng PR.
- UI copy: **tiếng Việt** (D102): câu ngắn, xưng "bạn", nút gọi đúng việc nó làm. Giữ nguyên tên riêng và thuật ngữ
  người học đã quen (AI Tutor, Kana, Kanji, Pinyin, JLPT, HSK, CEFR). Code, comment, log vẫn là tiếng Anh. Thông báo lỗi
  của server là tiếng Anh nên không hiện thẳng: đổi theo mã lỗi hoặc tên trường.
- **Access token chỉ nằm trong bộ nhớ** (`authStore`, không `persist`, không `localStorage`/`sessionStorage`).
  Refresh token là cookie HttpOnly do backend đặt; frontend không đọc được và không cần đọc. Tải lại trang →
  `ProtectedRoute` gọi `refreshSession()` để khôi phục phiên. Gặp 401 → `apiFetch` gọi `refreshSession()`
  (một request tại một thời điểm — backend thu hồi cả phiên nếu một refresh token bị dùng hai lần) rồi thử lại
  đúng một lần. Gọi `fetch` trực tiếp (ví dụ stream SSE) cũng phải làm như vậy.
- **Layout dùng `Flex` của antd**, không dùng `<div className="flex ...">`: hàng → `<Flex align="center" gap={8}>`,
  cột → `<Flex vertical>`, `justify="space-between"`, `wrap`. Tailwind giữ cho phần trang trí (màu, viền, bo góc,
  padding, kích thước) và biến thể responsive (`md:flex-row`, `md:gap-6` vẫn đè được vì style antd nằm trong
  `@layer antd` dưới Tailwind utilities — `StyleProvider layer` ở `App.tsx`, thứ tự layer ở `index.css`).
  Ngoại lệ: phần tử có thể không có con (ví dụ ô chỉ chứa `''`) giữ `div`, vì `Flex` tự ẩn khi `:empty`.
- **Ưu tiên component antd thay vì tự viết HTML/CSS**: form dùng `Form` + `Form.Item name=…` (lỗi `errors.<field>`
  từ backend đưa vào bằng `form.setFields`), ô nhập `Input`/`Input.TextArea`/`InputNumber`/`Select`, nhãn `Tag`,
  loading `Spin`, popover `Popover`, nhóm lựa chọn `Radio.Group` (có sẵn phím mũi tên). Hộp thoại dùng
  `components/ui/Dialog` (bọc antd `Modal`) hoặc `ConfirmModal`/`useConfirm`. Chỉ giữ component tự viết khi nó mang
  kiểu dáng riêng của app mà antd không có (`ui/Button` 3D).
- Phát âm chỉ đi qua `lib/speech.ts` (chọn giọng, tốc độ, D108). Đọc một từ thì dùng `spokenText(word, languageCode)`:
  `reading` của tiếng Anh là IPA, của tiếng Trung là Pinyin, máy đọc sẽ sai.
- Không thêm dependency ngoài danh sách đã chốt nếu không ghi lý do vào decision log.
- Thiết kế **mobile-first**: dùng được ở chiều rộng 375px, vùng chạm đủ lớn, không cuộn ngang.
- Component và hàm thuần trong `lib/` dễ test; tách logic khỏi JSX khi logic phức tạp.

## Format

Prettier (`frontend/.prettierrc.json`): không chấm phẩy, nháy đơn, trailing comma, `printWidth` 100.
Hook tự chạy Prettier sau mỗi lần sửa file trong `frontend/src`.
