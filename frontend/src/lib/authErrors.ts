import { ApiError } from '@/api/client'

const BY_STATUS: Record<number, string> = {
  401: 'Email hoặc mật khẩu chưa đúng.',
  403: 'Hiện chưa mở đăng ký tài khoản mới.',
  409: 'Email này đã có tài khoản. Bạn đăng nhập hoặc đặt lại mật khẩu nhé.',
  429: 'Bạn thử quá nhiều lần. Hãy đợi vài phút rồi thử lại.',
}

/** A sign-in or sign-up failure in the learner's words; the server's messages are in English. */
export function authErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && /account is locked/i.test(error.message)) {
    return 'Tài khoản này đang bị khoá. Bạn liên hệ LearnFlow để được mở lại.'
  }
  return (error instanceof ApiError && BY_STATUS[error.status]) || fallback
}

/** The server's `errors.<field>` messages, which are in English, as a learner should read them. */
const FIELD_MESSAGES: [RegExp, string][] = [
  [/current password is incorrect/i, 'Mật khẩu hiện tại chưa đúng.'],
  [/must differ/i, 'Mật khẩu mới phải khác mật khẩu cũ.'],
  [/do not match/i, 'Hai mật khẩu chưa giống nhau.'],
  [/at least 8/i, 'Mật khẩu cần ít nhất 8 ký tự.'],
  [/at most/i, 'Mật khẩu quá dài.'],
  [/letter and one digit|letters and digits/i, 'Mật khẩu cần có cả chữ và số.'],
  [/invalid or expired code/i, 'Mã chưa đúng hoặc đã hết hạn.'],
  [/time ?zone/i, 'Múi giờ này không dùng được.'],
]

export function fieldErrorMessage(message: string): string {
  return (
    FIELD_MESSAGES.find(([pattern]) => pattern.test(message))?.[1] ?? 'Giá trị này chưa hợp lệ.'
  )
}
