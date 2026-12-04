package com.clb.charity.common.util;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class NameMaskUtilTest {

    @Test
    void mask_keepsFirstWordAndReducesTheRestToInitials() {
        assertEquals("Nguyễn V. A.", NameMaskUtil.mask("Nguyễn Văn An"));
    }

    @Test
    void mask_handlesTwoWordNames() {
        assertEquals("Trần H.", NameMaskUtil.mask("Trần Hoa"));
    }

    @Test
    void mask_singleWordBecomesJustItsInitial() {
        assertEquals("A.", NameMaskUtil.mask("An"));
    }

    @Test
    void mask_collapsesExtraWhitespaceAndUpperCasesInitials() {
        assertEquals("Lê T. B.", NameMaskUtil.mask("  Lê   thị   bé "));
    }

    @Test
    void mask_blankNameGivesEmptyString() {
        assertEquals("", NameMaskUtil.mask("   "));
    }

    @Test
    void mask_neverContainsTheOriginalGivenName() {
        String masked = NameMaskUtil.mask("Phạm Quốc Khánh");
        assertEquals("Phạm Q. K.", masked);
    }
}
