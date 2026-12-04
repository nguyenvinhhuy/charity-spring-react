"use client"

import { Suspense } from "react"
import { Routes, Route } from "react-router"
import { routes, type RouteConfig } from "@/router/routes"
import { ProtectedRoute } from "@/router/protected-route"
import { GuestOnlyRoute } from "@/router/guest-only-route"
import { LoadingSpinner } from "@/components/ui/loading-spinner"

/**
 * Turns the route configs into nested Route elements with the matching guards applied.
 *
 * @param routeConfigs the route configs to render
 */
function renderRoutes(routeConfigs: RouteConfig[]) {
  return routeConfigs.map((route, index) => {
    const content = <Suspense fallback={<LoadingSpinner />}>{route.element}</Suspense>
    return (
      <Route
        key={route.path + index}
        path={route.path}
        element={
          route.protected || route.requiredRole || route.requiredRoles ? (
            <ProtectedRoute requiredRole={route.requiredRole} requiredRoles={route.requiredRoles}>
              {content}
            </ProtectedRoute>
          ) : route.guestOnly ? (
            <GuestOnlyRoute>{content}</GuestOnlyRoute>
          ) : (
            content
          )
        }
      >
        {route.children && renderRoutes(route.children)}
      </Route>
    )
  })
}

/** Renders the app's route tree with auth and role guards inside Suspense. */
export function AppRouter() {
  return <Routes>{renderRoutes(routes)}</Routes>
}
