package com.clb.charity.post;

import com.clb.charity.common.config.AppProperties;
import com.clb.charity.post.service.impl.InlineImageExtractor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class InlineImageExtractorTest {

    private static final String OWN = "https://res.cloudinary.com/demo/image/upload/v1/clb-media/";

    @Mock
    private AppProperties appProperties;

    private InlineImageExtractor extractor;

    @BeforeEach
    void setUp() {
        lenient().when(appProperties.cloudinary())
                .thenReturn(new AppProperties.Cloudinary("demo", "key", "secret", "clb-media"));
        extractor = new InlineImageExtractor(appProperties);
    }

    @Test
    void extract_findsBareImgAndFigureImgAcrossBothBodies() {
        String content = "<p>Hi</p><img src=\"" + OWN + "a.jpg\" alt=\"x\">"
                + "<figure><img alt=\"y\" src=\"" + OWN + "b.png\"><figcaption>cap</figcaption></figure>";
        String contentEn = "<figure data-type=\"figure\"><img src='" + OWN + "c.webp' /></figure>";

        assertEquals(List.of(OWN + "a.jpg", OWN + "b.png", OWN + "c.webp"),
                List.copyOf(extractor.extract(content, contentEn)));
    }

    @Test
    void extract_dedupesAndKeepsFirstSeenOrder() {
        String html = "<img src=\"" + OWN + "a.jpg\"><img src=\"" + OWN + "b.jpg\"><img src=\"" + OWN + "a.jpg\">";

        assertEquals(List.of(OWN + "a.jpg", OWN + "b.jpg"), List.copyOf(extractor.extract(html, html)));
    }

    @Test
    void extract_ignoresForeignHostsOtherCloudsAndNonImageAssets() {
        String html = "<img src=\"https://example.com/a.jpg\">"
                + "<img src=\"https://res.cloudinary.com/other-cloud/image/upload/v1/clb-media/a.jpg\">"
                + "<img src=\"https://res.cloudinary.com/demo/raw/upload/v1/clb-media/a.pdf\">"
                + "<a href=\"" + OWN + "link.jpg\">link</a>"
                + "<img alt=\"no src\">";

        assertTrue(extractor.extract(html).isEmpty());
    }

    @Test
    void extract_unescapesAmpersandsAndSkipsNullOrBlankInput() {
        String html = "<img src=\"" + OWN + "a.jpg?x=1&amp;y=2\">";

        assertEquals(List.of(OWN + "a.jpg?x=1&y=2"), List.copyOf(extractor.extract(null, "  ", html)));
    }

    @Test
    void extract_returnsEmptyWhenCloudinaryIsNotConfigured() {
        lenient().when(appProperties.cloudinary())
                .thenReturn(new AppProperties.Cloudinary("", "", "", "clb-media"));

        assertTrue(extractor.extract("<img src=\"" + OWN + "a.jpg\">").isEmpty());
    }

    @Test
    void extract_ignoresUrlsLongerThanTheColumn() {
        String longUrl = OWN + "a".repeat(500) + ".jpg";

        assertTrue(extractor.extract("<img src=\"" + longUrl + "\">").isEmpty());
    }
}
