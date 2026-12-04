package com.clb.charity.common.exception;

import org.springframework.http.HttpStatus;

public class ProgramDeletionNotAllowedException extends ApiException {

    /** Creates the error for deleting a program that still has campaigns attached. */
    public ProgramDeletionNotAllowedException() {
        super(HttpStatus.CONFLICT,
                "Program Deletion Not Allowed",
                ProblemTypes.BASE + "/program-deletion-not-allowed",
                "A program that still has campaigns attached cannot be deleted");
    }
}
