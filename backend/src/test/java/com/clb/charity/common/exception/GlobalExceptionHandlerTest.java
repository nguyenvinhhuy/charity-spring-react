package com.clb.charity.common.exception;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;

import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.assertEquals;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();
    private final MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/v1/campaigns/1/donations");

    @Test
    void handleDataConflict_uniqueViolationIs409() {
        var ex = new DataIntegrityViolationException("dup", new SQLException("duplicate key", "23505"));

        ResponseEntity<ProblemDetail> response = handler.handleDataConflict(ex, request);

        assertEquals(HttpStatus.CONFLICT, response.getStatusCode());
        assertEquals("Data Conflict", response.getBody().getTitle());
    }

    @Test
    void handleDataConflict_otherIntegrityViolationIs500() {
        var ex = new DataIntegrityViolationException("fk", new SQLException("foreign key", "23503"));

        ResponseEntity<ProblemDetail> response = handler.handleDataConflict(ex, request);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
    }

    @Test
    void handleDataConflict_violationWithoutSqlCauseIs500() {
        var ex = new DataIntegrityViolationException("unknown", new IllegalStateException("not sql"));

        ResponseEntity<ProblemDetail> response = handler.handleDataConflict(ex, request);

        assertEquals(HttpStatus.INTERNAL_SERVER_ERROR, response.getStatusCode());
    }
}
