package com.clb.charity.common.exception;

import org.springframework.http.HttpStatus;

public class BeneficiaryNotFoundException extends ApiException {

    /**
     * Creates the error for a program beneficiary that does not exist.
     *
     * @param identifier the id that was looked up
     */
    public BeneficiaryNotFoundException(String identifier) {
        super(HttpStatus.NOT_FOUND,
                "Beneficiary Not Found",
                ProblemTypes.BASE + "/beneficiary-not-found",
                "Beneficiary with identifier '" + identifier + "' does not exist");
    }
}
