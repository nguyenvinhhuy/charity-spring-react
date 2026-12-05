package com.clb.charity.vietqr.service.impl;

import com.clb.charity.common.exception.StorageException;
import com.clb.charity.vietqr.service.VietQrService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;
import org.jspecify.annotations.Nullable;

import java.net.URI;
import java.util.Optional;

/**
 * Proxies the free public VietQR image as SVG bytes, server-side, so the browser avoids a cross-origin call.
 */
@Service
@RequiredArgsConstructor
public class VietQrServiceImpl implements VietQrService {

    private static final String BASE_URL = "https://img.vietqr.io/image";
    private static final String BANK_CODE = "MB";
    private static final String TEMPLATE = "qr_only";

    private final RestClient restClient;

    @Override
    public byte[] generateQr(String accountNo, String accountName, @Nullable Long amount, @Nullable String description) {
        // VietQR now only serves SVG (every .png/.jpg request 301s to .svg), so request it directly instead of relying on the redirect.
        // A pre-encoded URI (not a String) keeps RestClient from encoding it again, which turned spaces into "20".
        URI uri = UriComponentsBuilder
                .fromUriString(BASE_URL + "/" + BANK_CODE + "-" + accountNo + "-" + TEMPLATE + ".svg")
                .queryParamIfPresent("amount",
                        Optional.ofNullable(amount).filter(a -> a > 0))
                .queryParamIfPresent("addInfo",
                        Optional.ofNullable(description).filter(d -> !d.isBlank()))
                .queryParamIfPresent("accountName",
                        Optional.ofNullable(accountName).filter(n -> !n.isBlank()))
                .encode()
                .build()
                .toUri();
        try {
            byte[] body = restClient.get().uri(uri).retrieve().body(byte[].class);
            if (body == null || body.length == 0) {
                throw new StorageException("VietQR service returned an empty image");
            }
            return body;
        } catch (RestClientException ex) {
            throw new StorageException("Failed to fetch VietQR image: " + ex.getMessage());
        }
    }
}
