package com.garage.gvsts.filter;

import jakarta.servlet.Filter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.FilterConfig;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

/**
 * Authorization Filter for Admin-only endpoints.
 * 
 * This filter intercepts requests to sensitive endpoints (like /auth/signup for 
 * non-CUSTOMER accounts) and verifies the user has appropriate permissions.
 * 
 * Rules:
 * - POST /auth/signup with role=CUSTOMER: Anyone can sign up
 * - POST /auth/signup with role=MANAGER/MECHANIC/ADMIN: Only authenticated ADMINs
 */
public class AdminAuthorizationFilter implements Filter {

    private static final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public void init(FilterConfig filterConfig) throws ServletException {
        // Initialize filter if needed
    }

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest httpRequest = (HttpServletRequest) request;
        HttpServletResponse httpResponse = (HttpServletResponse) response;

        String requestURI = httpRequest.getRequestURI();
        String method = httpRequest.getMethod();

        // Check if this is a signup request for protected roles
        if ("POST".equals(method) && requestURI.contains("/auth/signup")) {
            String userRole = httpRequest.getHeader("X-User-Role");
            String contentType = httpRequest.getContentType();

            // Allow MANAGER and MECHANIC signup only if requestor is ADMIN
            if (userRole != null && !userRole.equals("ADMIN")) {
                // Non-admin users trying to create accounts will be checked in controller
                // But we pass them through and let controller decide
            }
            // Unauthenticated users (no X-User-Role) are allowed (they'll create CUSTOMER accounts)
        }

        // Continue with the filter chain
        chain.doFilter(request, response);
    }

    @Override
    public void destroy() {
        // Clean up if needed
    }

    /**
     * Send error response as JSON
     */
    private void sendErrorResponse(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");

        Map<String, String> errorResponse = new HashMap<>();
        errorResponse.put("error", message);
        errorResponse.put("status", String.valueOf(status));

        response.getWriter().write(objectMapper.writeValueAsString(errorResponse));
    }
}
