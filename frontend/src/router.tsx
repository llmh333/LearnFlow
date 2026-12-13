import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppLayout } from '@/components/common/AppLayout'
import { ParamRedirect } from '@/components/common/ParamRedirect'
import { ProtectedRoute } from '@/components/common/ProtectedRoute'
import { KANA_COURSE_KEY } from '@/lib/kanaQuiz'
import { lessonPath, unitTestPath } from '@/lib/learningPaths'
import { AiTutorPage } from '@/pages/AiTutorPage'
import { ChangePasswordPage } from '@/pages/ChangePasswordPage'
import { CoursePage } from '@/pages/CoursePage'
import { CoursesPage } from '@/pages/CoursesPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { KanaPage } from '@/pages/KanaPage'
import { LessonPage } from '@/pages/LessonPage'
import { LoginPage } from '@/pages/LoginPage'
import { MePage } from '@/pages/MePage'
import { OnboardingPage } from '@/pages/OnboardingPage'
import { PlacementTestPage } from '@/pages/PlacementTestPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { PracticePage } from '@/pages/PracticePage'
import { ReviewPage } from '@/pages/ReviewPage'
import { TodayPage } from '@/pages/TodayPage'
import { UnitTestPage } from '@/pages/UnitTestPage'
import { VocabularyPage } from '@/pages/VocabularyPage'

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  {
    path: '/onboarding',
    element: (
      <ProtectedRoute>
        <OnboardingPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <Navigate to="/today" replace /> },
      { path: 'today', element: <TodayPage /> },
      { path: 'me', element: <MePage /> },
      { path: 'placement', element: <PlacementTestPage /> },
      { path: 'ai-tutor', element: <AiTutorPage /> },
      { path: 'kana', element: <KanaPage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'courses/:courseKey', element: <CoursePage /> },
      { path: 'courses/:courseKey/units/:unitKey/test', element: <UnitTestPage /> },
      { path: 'lessons/:lessonKey', element: <LessonPage /> },
      // R2 routes, kept so old links still work (D28).
      {
        path: 'kana/lessons/:lessonKey',
        element: <ParamRedirect to={(p) => lessonPath(p.lessonKey ?? '')} />,
      },
      {
        path: 'kana/units/:unitKey/test',
        element: <ParamRedirect to={(p) => unitTestPath(KANA_COURSE_KEY, p.unitKey ?? '')} />,
      },
      { path: 'practice/:skill', element: <PracticePage /> },
      { path: 'review', element: <ReviewPage /> },
      { path: 'vocabulary', element: <VocabularyPage /> },
      { path: 'change-password', element: <ChangePasswordPage /> },
    ],
  },
])
