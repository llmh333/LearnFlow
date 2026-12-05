import { Navigate, useParams, type Params } from 'react-router-dom'

/** Redirects an old route to a new one built from the same URL params. */
export function ParamRedirect({ to }: { to: (params: Readonly<Params>) => string }) {
  return <Navigate to={to(useParams())} replace />
}
