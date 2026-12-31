import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { AppLayout } from '@/components/common/AppLayout'
import { StudyLanguageProvider } from '@/hooks/useLanguages'
import { ParamRedirect } from '@/components/common/ParamRedirect'
import { ProtectedRoute } from '@/components/common/ProtectedRoute'
import { RouteErrorPage } from '@/components/common/RouteErrorPage'
import { KANA_COURSE_KEY } from '@/lib/kanaQuiz'
import { lessonPath, unitTestPath } from '@/lib/learningPaths'
import { AiTutorPage } from '@/pages/AiTutorPage'
import { ChangePasswordPage } from '@/pages/ChangePasswordPage'
import { CoursePage } from '@/pages/CoursePage'
import { CoursesPage } from '@/pages/CoursesPage'
import { ExamPage } from '@/pages/ExamPage'
import { ForgotPasswordPage } from '@/pages/ForgotPasswordPage'
import { GrammarPage } from '@/pages/GrammarPage'
import { GrammarPointPage } from '@/pages/GrammarPointPage'
import { KanaPage } from '@/pages/KanaPage'
import { LandingPage } from '@/pages/LandingPage'
import { LessonPage } from '@/pages/LessonPage'
import { LoginPage } from '@/pages/LoginPage'
import { MePage } from '@/pages/MePage'
import { MistakesPage } from '@/pages/MistakesPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { OnboardingPage } from '@/pages/OnboardingPage'
import { PrivacyPage } from '@/pages/PrivacyPage'
import { TermsPage } from '@/pages/TermsPage'
import { TrialLessonPage } from '@/pages/TrialLessonPage'
import { PlacementTestPage } from '@/pages/PlacementTestPage'
import { RegisterPage } from '@/pages/RegisterPage'
import { PracticeHubPage } from '@/pages/PracticeHubPage'
import { PracticePage } from '@/pages/PracticePage'
import { ReviewPage } from '@/pages/ReviewPage'
import { RoleplayListPage } from '@/pages/RoleplayListPage'
import { RoleplayPage } from '@/pages/RoleplayPage'
import { TodayPage } from '@/pages/TodayPage'
import { UnitTaskPage } from '@/pages/UnitTaskPage'
import { UnitTestPage } from '@/pages/UnitTestPage'
import { VocabularyPage } from '@/pages/VocabularyPage'

export const routes: RouteObject[] = [
  // Open to everyone: signed-in learners are sent from the front page to Today.
  { path: '/', element: <LandingPage />, errorElement: <RouteErrorPage /> },
  { path: '/try', element: <TrialLessonPage />, errorElement: <RouteErrorPage /> },
  { path: '/privacy', element: <PrivacyPage />, errorElement: <RouteErrorPage /> },
  { path: '/terms', element: <TermsPage />, errorElement: <RouteErrorPage /> },
  { path: '/login', element: <LoginPage />, errorElement: <RouteErrorPage /> },
  { path: '/register', element: <RegisterPage />, errorElement: <RouteErrorPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage />, errorElement: <RouteErrorPage /> },
  {
    path: '/onboarding',
    errorElement: <RouteErrorPage />,
    element: (
      <ProtectedRoute>
        <OnboardingPage />
      </ProtectedRoute>
    ),
  },
  {
    errorElement: <RouteErrorPage />,
    element: (
      <ProtectedRoute>
        <StudyLanguageProvider>
          <AppLayout />
        </StudyLanguageProvider>
      </ProtectedRoute>
    ),
    children: [
      { path: 'today', element: <TodayPage /> },
      { path: 'me', element: <MePage /> },
      { path: 'placement', element: <PlacementTestPage /> },
      { path: 'ai-tutor', element: <AiTutorPage /> },
      { path: 'kana', element: <KanaPage /> },
      { path: 'courses', element: <CoursesPage /> },
      { path: 'courses/:courseKey', element: <CoursePage /> },
      { path: 'courses/:courseKey/units/:unitKey/test', element: <UnitTestPage /> },
      { path: 'courses/:courseKey/units/:unitKey/task', element: <UnitTaskPage /> },
      { path: 'lessons/:lessonKey', element: <LessonPage /> },
      // A path cut off before its key goes to the list it came from.
      { path: 'lessons', element: <Navigate to="/courses" replace /> },
      // R2 routes, kept so old links still work (D28).
      {
        path: 'kana/lessons/:lessonKey',
        element: <ParamRedirect to={(p) => lessonPath(p.lessonKey ?? '')} />,
      },
      {
        path: 'kana/units/:unitKey/test',
        element: <ParamRedirect to={(p) => unitTestPath(KANA_COURSE_KEY, p.unitKey ?? '')} />,
      },
      { path: 'practice', element: <PracticeHubPage /> },
      { path: 'practice/roleplay', element: <RoleplayListPage /> },
      { path: 'practice/roleplay/:passageKey', element: <RoleplayPage /> },
      { path: 'practice/:skill', element: <PracticePage /> },
      { path: 'exams/:examKey', element: <ExamPage /> },
      { path: 'review', element: <ReviewPage /> },
      { path: 'grammar', element: <GrammarPage /> },
      { path: 'grammar/:grammarKey', element: <GrammarPointPage /> },
      { path: 'mistakes', element: <MistakesPage /> },
      { path: 'vocabulary', element: <VocabularyPage /> },
      { path: 'change-password', element: <ChangePasswordPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
