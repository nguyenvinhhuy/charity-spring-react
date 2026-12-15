package com.clb.charity.common.security;

import com.clb.charity.common.config.AppProperties;
import com.clb.charity.common.exception.ProblemTypes;
import com.clb.charity.common.security.oauth2.HttpCookieOAuth2AuthorizationRequestRepository;
import com.clb.charity.common.security.oauth2.OAuth2LoginFailureHandler;
import com.clb.charity.common.security.oauth2.OAuth2LoginSuccessHandler;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    private static final String API = "/api/v1";

    private final JwtAuthFilter jwtAuthFilter;
    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;
    private final ObjectProvider<ClientRegistrationRepository> clientRegistrationRepository;
    private final HttpCookieOAuth2AuthorizationRequestRepository cookieAuthRequestRepository;
    private final OAuth2LoginSuccessHandler oauth2SuccessHandler;
    private final OAuth2LoginFailureHandler oauth2FailureHandler;

    /**
     * Creates the security configuration with its collaborators.
     *
     * @param jwtAuthFilter the filter that authenticates JWT bearer tokens
     * @param appProperties the application properties (CORS origins etc.)
     * @param objectMapper the mapper used to write ProblemDetail bodies
     * @param clientRegistrationRepository the optional OAuth2 client registrations
     * @param cookieAuthRequestRepository the cookie-backed OAuth2 authorization request store
     * @param oauth2SuccessHandler the handler for successful social logins
     * @param oauth2FailureHandler the handler for failed social logins
     */
    public SecurityConfig(JwtAuthFilter jwtAuthFilter, AppProperties appProperties, ObjectMapper objectMapper,
                          ObjectProvider<ClientRegistrationRepository> clientRegistrationRepository,
                          HttpCookieOAuth2AuthorizationRequestRepository cookieAuthRequestRepository,
                          OAuth2LoginSuccessHandler oauth2SuccessHandler,
                          OAuth2LoginFailureHandler oauth2FailureHandler) {
        this.jwtAuthFilter = jwtAuthFilter;
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
        this.clientRegistrationRepository = clientRegistrationRepository;
        this.cookieAuthRequestRepository = cookieAuthRequestRepository;
        this.oauth2SuccessHandler = oauth2SuccessHandler;
        this.oauth2FailureHandler = oauth2FailureHandler;
    }

    /**
     * Builds the stateless security filter chain with the per-route authorization rules.
     *
     * @param http the HTTP security builder
     * @return the configured filter chain
     * @throws Exception when the chain cannot be built
     */
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .httpBasic(httpBasic -> httpBasic.disable())
                .formLogin(formLogin -> formLogin.disable())
                .authorizeHttpRequests(auth -> auth
                        // ASYNC only completes an already-authenticated SseEmitter, so it never needs re-authorizing.
                        .dispatcherTypeMatchers(DispatcherType.ASYNC).permitAll()

                        // ── Public docs & health ──────────────────────────
                        .requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/actuator/health")
                        .permitAll()

                        // ── Auth & social login ───────────────────────────
                        // The /me endpoints act on the caller's own account and need authentication.
                        .requestMatchers(API + "/auth/me", API + "/auth/me/**").authenticated()
                        .requestMatchers(API + "/auth/**").permitAll()
                        .requestMatchers("/oauth2/**", "/login/oauth2/**").permitAll()

                        // ── Campaigns ─────────────────────────────────────
                        // Donations (money) are admin-only; listing them requires authentication.
                        .requestMatchers(HttpMethod.POST, API + "/campaigns/*/donations").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/campaigns/*/donations/import",
                                API + "/campaigns/*/donations/import/check").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, API + "/campaigns/*/donations/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/campaigns/*/donations")
                        .hasAnyRole("MEMBER", "CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH, API + "/campaigns/*/status").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, API + "/campaigns/*/progress").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, API + "/campaigns/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/campaigns").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/campaigns/*").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        // View tracking: works for anonymous visitors too.
                        .requestMatchers(HttpMethod.POST, API + "/campaigns/*/views").permitAll()
                        // Reactions: any authenticated member may react, not just staff.
                        .requestMatchers(HttpMethod.PUT, API + "/campaigns/*/reactions/me").authenticated()
                        .requestMatchers(HttpMethod.DELETE, API + "/campaigns/*/reactions/me").authenticated()
                        // Comments: any authenticated member may comment; ownership checked in the service layer.
                        .requestMatchers(HttpMethod.POST, API + "/campaigns/*/comments").authenticated()
                        .requestMatchers(HttpMethod.PUT, API + "/campaigns/*/comments/*").authenticated()
                        .requestMatchers(HttpMethod.DELETE, API + "/campaigns/*/comments/*").authenticated()
                        // Registrations: self-serve is any member; roster/remove is staff-only; precede GET catch-all.
                        .requestMatchers(HttpMethod.POST, API + "/campaigns/*/registrations/me").authenticated()
                        .requestMatchers(HttpMethod.DELETE, API + "/campaigns/*/registrations/me").authenticated()
                        .requestMatchers(HttpMethod.GET, API + "/campaigns/*/registrations")
                        .hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, API + "/campaigns/*/registrations/*")
                        .hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/campaigns/**").permitAll()

                        // ── Dashboard ─────────────────────────────────────
                        // Staff-only: the dashboard UI is restricted to ADMIN/CONTRIBUTOR.
                        .requestMatchers(HttpMethod.GET, API + "/dashboard/**")
                        .hasAnyRole("CONTRIBUTOR", "ADMIN")

                        // ── Events (non-fundraising internal activities) ──
                        .requestMatchers(HttpMethod.DELETE, API + "/events/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/events").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/events/*").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/events/**").permitAll()

                        // ── Posts ─────────────────────────────────────────
                        .requestMatchers(HttpMethod.PATCH, API + "/posts/*/publish").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/posts").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/posts/*").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        // View tracking: works for anonymous visitors too.
                        .requestMatchers(HttpMethod.POST, API + "/posts/*/views").permitAll()
                        // Reactions: any authenticated member may react, not just staff.
                        .requestMatchers(HttpMethod.PUT, API + "/posts/*/reactions/me").authenticated()
                        .requestMatchers(HttpMethod.DELETE, API + "/posts/*/reactions/me").authenticated()
                        // Comments: any authenticated member may comment; ownership checked in the service layer.
                        .requestMatchers(HttpMethod.POST, API + "/posts/*/comments").authenticated()
                        .requestMatchers(HttpMethod.PUT, API + "/posts/*/comments/*").authenticated()
                        .requestMatchers(HttpMethod.DELETE, API + "/posts/*/comments/*").authenticated()
                        .requestMatchers(HttpMethod.GET, API + "/posts/**").permitAll()

                        // ── FAQs ──────────────────────────────────────────
                        .requestMatchers(HttpMethod.PATCH, API + "/faqs/*/publish").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, API + "/faqs/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/faqs").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/faqs/*").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/faqs/**").permitAll()

                        // ── Members ───────────────────────────────────────
                        // Mention/team listing return non-sensitive fields; must precede "/members/*" or locks ADMIN.
                        .requestMatchers(HttpMethod.GET, API + "/members/mentions").authenticated()
                        .requestMatchers(HttpMethod.GET, API + "/members/team").permitAll()
                        .requestMatchers(HttpMethod.PATCH, API + "/members/*/role").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, API + "/members/*/status").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PATCH, API + "/members/*/team-profile").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/members/*/force-logout").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/members/*/password").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, API + "/members/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/members").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/members").hasRole("ADMIN")
                        // Member detail can carry sensitive fields (DOB/address/national ID) — ADMIN only.
                        .requestMatchers(HttpMethod.GET, API + "/members/*").hasRole("ADMIN")

                        // ── Partners (co-organizing units) ────────────────
                        .requestMatchers(HttpMethod.DELETE, API + "/partners/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/partners").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/partners/*").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/partners").permitAll()

                        // ── Inquiries (Contact form) ──────────────────────
                        // Submitting is public (anonymous visitors); managing them is staff-only.
                        .requestMatchers(HttpMethod.POST, API + "/inquiries").permitAll()
                        .requestMatchers(HttpMethod.GET, API + "/inquiries").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH, API + "/inquiries/*/handled").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.DELETE, API + "/inquiries/*").hasAnyRole("CONTRIBUTOR", "ADMIN")

                        // ── Statements (financial transparency documents) ─
                        .requestMatchers(HttpMethod.DELETE, API + "/statements/*").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/statements").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/statements/*").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/statements/**").permitAll()

                        // ── Programs (admin-managed; recipients' full names are staff-only) ─
                        .requestMatchers(HttpMethod.GET, API + "/programs/manage").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/programs/*/beneficiaries/manage").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, API + "/programs", API + "/programs/*/beneficiaries")
                        .hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT, API + "/programs/*", API + "/programs/*/beneficiaries/*")
                        .hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE, API + "/programs/*", API + "/programs/*/beneficiaries/*")
                        .hasRole("ADMIN")
                        .requestMatchers(HttpMethod.GET, API + "/programs/**").permitAll()

                        // ── Settings ──────────────────────────────────────
                        // The public view (no staff-only data) backs the transparency page for anonymous visitors.
                        .requestMatchers(HttpMethod.GET, API + "/settings/bank/public").permitAll()
                        // Reading the bank account is staff-only (pre-fills campaign form); changing it is ADMIN-only.
                        .requestMatchers(HttpMethod.GET, API + "/settings/bank").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        .requestMatchers(HttpMethod.PATCH, API + "/settings/bank").hasRole("ADMIN")

                        // ── Reports ───────────────────────────────────────
                        .requestMatchers(HttpMethod.GET, API + "/reports/**").hasAnyRole("MEMBER", "CONTRIBUTOR", "ADMIN")

                        // ── Media upload ──────────────────────────────────
                        // PDF documents (statements etc.) are staff-only; must precede the "/media/**" catch-all.
                        .requestMatchers(HttpMethod.POST, API + "/media/documents").hasAnyRole("CONTRIBUTOR", "ADMIN")
                        // Any authenticated member may upload (e.g. their own avatar).
                        .requestMatchers(HttpMethod.POST, API + "/media/**").authenticated()

                        // ── Notifications ─────────────────────────────────
                        .requestMatchers(HttpMethod.POST, API + "/notifications/broadcast").hasRole("ADMIN")
                        .requestMatchers(API + "/notifications/**").authenticated()

                        // ── Monitoring (system dashboard) ─────────────────
                        .requestMatchers(API + "/monitoring/**").hasRole("ADMIN")

                        // ── Everything else requires authentication ───────
                        .anyRequest().authenticated())
                .exceptionHandling(ex -> ex
                        .authenticationEntryPoint(problemAuthenticationEntryPoint())
                        .accessDeniedHandler(problemAccessDeniedHandler()))
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        // Enables social login only when an OAuth2 client is configured, so the app still starts with none set.
        if (clientRegistrationRepository.getIfAvailable() != null) {
            http.oauth2Login(oauth -> oauth
                    .authorizationEndpoint(endpoint -> endpoint
                            .authorizationRequestRepository(cookieAuthRequestRepository))
                    .successHandler(oauth2SuccessHandler)
                    .failureHandler(oauth2FailureHandler));
        }

        return http.build();
    }

    /**
     * Builds the CORS policy from the configured allowed origins.
     *
     * @return the CORS configuration source
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(appProperties.cors().originList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }

    /**
     * Builds the entry point that answers unauthenticated requests with a 401 ProblemDetail.
     *
     * @return the authentication entry point
     */
    private AuthenticationEntryPoint problemAuthenticationEntryPoint() {
        return (request, response, ex) -> writeProblem(request, response, HttpStatus.UNAUTHORIZED,
                "Unauthorized", "unauthorized",
                ex.getMessage() != null ? ex.getMessage() : "Authentication is required");
    }

    /**
     * Builds the handler that answers forbidden requests with a 403 ProblemDetail.
     *
     * @return the access denied handler
     */
    private AccessDeniedHandler problemAccessDeniedHandler() {
        return (request, response, ex) -> writeProblem(request, response, HttpStatus.FORBIDDEN,
                "Forbidden", "access-denied", "You do not have permission to access this resource");
    }

    /**
     * Writes an RFC 9457 ProblemDetail JSON body for a security rejection that never reaches the exception handler.
     *
     * @param request the rejected request
     * @param response the response to write to
     * @param status the HTTP status
     * @param title the problem title
     * @param typeSlug the problem type suffix
     * @param detail the human-readable detail
     * @throws java.io.IOException when writing the response fails
     */
    private void writeProblem(HttpServletRequest request, HttpServletResponse response,
                              HttpStatus status, String title, String typeSlug, String detail)
            throws java.io.IOException {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setType(URI.create(ProblemTypes.BASE + "/" + typeSlug));
        problem.setInstance(URI.create(request.getRequestURI()));
        problem.setProperty("timestamp", Instant.now());

        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        objectMapper.writeValue(response.getWriter(), problem);
    }
}
