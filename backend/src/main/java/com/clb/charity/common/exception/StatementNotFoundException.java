package com.clb.charity.common.exception;

import org.springframework.http.HttpStatus;

public class StatementNotFoundException extends ApiException {

    /**
     * Creates the error for a statement that does not exist.
     *
     * @param identifier the id or other identifier that was looked up
     */
    public StatementNotFoundException(String identifier) {
        super(HttpStatus.NOT_FOUND,
                "Statement Not Found",
                ProblemTypes.BASE + "/statement-not-found",
                "Statement with identifier '" + identifier + "' does not exist");
    }
}
