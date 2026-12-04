package com.clb.charity.common.exception;

import org.springframework.http.HttpStatus;

public class ProgramNotFoundException extends ApiException {

    /**
     * Creates the error for a program that does not exist.
     *
     * @param identifier the id or slug that was looked up
     */
    public ProgramNotFoundException(String identifier) {
        super(HttpStatus.NOT_FOUND,
                "Program Not Found",
                ProblemTypes.BASE + "/program-not-found",
                "Program with identifier '" + identifier + "' does not exist");
    }
}
