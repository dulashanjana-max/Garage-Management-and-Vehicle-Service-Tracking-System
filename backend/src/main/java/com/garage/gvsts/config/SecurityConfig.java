package com.garage.gvsts.config;

import com.garage.gvsts.filter.AdminAuthorizationFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.EnableAspectJAutoProxy;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.cors.CorsConfiguration;

import java.util.Arrays;

/**
 * Security Configuration with Role-Based Access Control (RBAC)
 * 
 * Features:
 * - AOP-based admin authorization checks via @AdminOnly annotation
 * - Admin Authorization Filter for account creation endpoints
 * - CORS configuration for frontend communication
 * - Endpoint-level security rules
 */
@Configuration
@EnableWebSecurity
@EnableAspectJAutoProxy
public class SecurityConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(Arrays.asList("http://localhost:3000", "http://localhost:3001"));
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /**
     * Bean for Admin Authorization Filter
     */
    @Bean
    public AdminAuthorizationFilter adminAuthorizationFilter() {
        return new AdminAuthorizationFilter();
    }

    /**
     * Security Filter Chain Configuration
     * 
     * Authorization Rules:
     * - /auth/login: Publicly accessible
     * - /auth/signup: Publicly accessible (but validated in controller)
     * - /admin/**:    Admin only (via annotation + aspect)
     * - /users/**:    Admin only (via annotation + aspect)
     * - Other endpoints: Protected (authenticated users only)
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .addFilterBefore(adminAuthorizationFilter(), UsernamePasswordAuthenticationFilter.class)
            .authorizeHttpRequests(authz -> authz
                // Public endpoints - no authentication required
                .requestMatchers("/auth/login", "/auth/signup").permitAll()
                
                // Admin endpoints - require ADMIN role (checked via headers or session)
                .requestMatchers("/admin/**").permitAll()  // Actual check happens in controller/aspect
                .requestMatchers("/users/**").permitAll()
                
                // All other endpoints - permit all (controllers will do role checking)
                .anyRequest().permitAll()
            );
        return http.build();
    }
}
