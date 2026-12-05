package com.clb.charity.common.exception;

import org.springframework.http.HttpStatus;

public class ProgramDeletionNotAllowedException extends ApiException {

    /**
     * Creates the error for deleting a program that still has related records attached.
     *
     * @param attached what is still attached, e.g. "campaigns", "recipients" or "statements"
     */
    public ProgramDeletionNotAllowedException(String attached) {
        super(HttpStatus.CONFLICT,
                "Program Deletion Not Allowed",
                ProblemTypes.BASE + "/program-deletion-not-allowed",
                "A program that still has " + attached + " attached cannot be deleted");
    }
}
