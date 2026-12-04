package com.clb.charity.common.util;

import java.util.Locale;

// Masks a person's full name for public display, keeping the first word and reducing the rest to initials.
public final class NameMaskUtil {

    private static final String WORD_SEPARATOR = "\\s+";
    private static final String INITIAL_SUFFIX = ".";

    private NameMaskUtil() {
    }

    /**
     * Masks a full name by keeping its first word and reducing every other word to an upper-case initial.
     *
     * @param fullName the full name, possibly with extra whitespace
     * @return the masked name, or an empty string when the name is blank
     */
    public static String mask(String fullName) {
        String trimmed = fullName.strip();
        if (trimmed.isEmpty()) {
            return "";
        }
        String[] words = trimmed.split(WORD_SEPARATOR);
        if (words.length == 1) {
            return initial(words[0]);
        }
        StringBuilder masked = new StringBuilder(words[0]);
        for (int i = 1; i < words.length; i++) {
            masked.append(' ').append(initial(words[i]));
        }
        return masked.toString();
    }

    /**
     * Returns the upper-cased first character of a word followed by a dot.
     *
     * @param word a non-empty word
     * @return the initial with a trailing dot
     */
    private static String initial(String word) {
        int firstCodePoint = word.codePointAt(0);
        return new String(Character.toChars(firstCodePoint)).toUpperCase(Locale.ROOT) + INITIAL_SUFFIX;
    }
}
