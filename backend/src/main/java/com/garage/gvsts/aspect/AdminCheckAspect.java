package com.garage.gvsts.aspect;

import com.garage.gvsts.annotation.AdminOnly;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import jakarta.servlet.http.HttpServletRequest;

/**
 * AOP Aspect for enforcing Manager authorization (Manager acts as administrator).
 * Intercepts methods annotated with @AdminOnly and verifies the requesting user has MANAGER role.
 * 
 * Security Flow:
 * 1. Intercepts the request with @AdminOnly annotation
 * 2. Extracts the user context from the request header (X-User-Role)
 * 3. Verifies the user has MANAGER role (high permission level)
 * 4. Throws exception if not authorized
 */
@Aspect
@Component
public class AdminCheckAspect {

    @Around("@annotation(adminOnly)")
    public Object checkAdminAccess(ProceedingJoinPoint joinPoint, AdminOnly adminOnly) throws Throwable {
        ServletRequestAttributes attributes = (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
        
        if (attributes == null) {
            throw new SecurityException("No request context found");
        }
        
        HttpServletRequest request = attributes.getRequest();
        String userRole = request.getHeader("X-User-Role");
        String userId = request.getHeader("X-User-Id");
        
        // Check if user is authenticated and has MANAGER role (now the top-level admin)
        if (userRole == null || !userRole.equals("MANAGER")) {
            throw new SecurityException("Access Denied: " + adminOnly.value() + " (Current Role: " + userRole + ") - Manager role required");
        }
        
        // Log manager action for audit trail
        System.out.println("[MANAGER ACTION] User ID: " + userId + " | Endpoint: " + request.getRequestURI());
        
        // Proceed with the method execution
        return joinPoint.proceed();
    }
}

class SecurityException extends RuntimeException {
    public SecurityException(String message) {
        super(message);
    }
}
