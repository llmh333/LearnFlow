import { ApiError } from '@/api/client'

const BY_STATUS: Record<number, string> = {
  401: 'Email hoặc mật khẩu chưa đúng.',
  403: 'Hiện chưa mở đăng ký tài khoản mới.',
  409: 'Email này đã có tài khoản. Bạn đăng nhập hoặc đặt lại mật khẩu nhé.',
  429: 'Bạn thử quá nhiều lần. Hãy đợi vài phút rồi thử lại.',
}

/** A sign-in or sign-up failure in the learner's words; the server's messages are in English. */
export function authErrorMessage(error: unknown, fallback: string): string {
  return (error instanceof ApiError && BY_STATUS[error.status]) || fallback
}
