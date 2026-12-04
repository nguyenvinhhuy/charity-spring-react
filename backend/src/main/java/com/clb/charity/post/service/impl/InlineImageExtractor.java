package com.clb.charity.post.service.impl;

import com.clb.charity.common.config.AppProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Finds the app's own Cloudinary image URLs embedded as {@code <img src>} (bare or in a figure) in post HTML. */
@Component
@RequiredArgsConstructor
public class InlineImageExtractor {

    private static final int MAX_URL_LENGTH = 500;
    private static final Pattern IMG_TAG = Pattern.compile("<img\\b[^>]*>", Pattern.CASE_INSENSITIVE);
    private static final Pattern SRC_ATTRIBUTE = Pattern.compile(
            "\\bsrc\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)')", Pattern.CASE_INSENSITIVE);

    private final AppProperties appProperties;

    /**
     * Collects the distinct Cloudinary image URLs of this app's account found in the given HTML fragments.
     *
     * @param htmlFragments the HTML bodies to scan (e.g. content and contentEn); null/blank entries are skipped
     * @return the URLs in first-seen order, empty when Cloudinary is not configured or nothing matches
     */
    public Set<String> extract(String... htmlFragments) {
        Set<String> urls = new LinkedHashSet<>();
        String cloudName = appProperties.cloudinary().cloudName();
        if (cloudName == null || cloudName.isBlank()) {
            return urls;
        }
        String ownPrefix = "https://res.cloudinary.com/" + cloudName + "/image/upload/";
        for (String html : htmlFragments) {
            if (html == null || html.isBlank()) {
                continue;
            }
            Matcher tag = IMG_TAG.matcher(html);
            while (tag.find()) {
                Matcher src = SRC_ATTRIBUTE.matcher(tag.group());
                if (!src.find()) {
                    continue;
                }
                String raw = src.group(1) != null ? src.group(1) : src.group(2);
                String url = raw.replace("&amp;", "&").strip();
                if (url.startsWith(ownPrefix) && url.length() <= MAX_URL_LENGTH) {
                    urls.add(url);
                }
            }
        }
        return urls;
    }
}
