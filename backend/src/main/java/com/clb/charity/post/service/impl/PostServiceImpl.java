package com.clb.charity.post.service.impl;

import com.clb.charity.common.exception.DuplicateSlugException;
import com.clb.charity.common.exception.PostNotFoundException;
import com.clb.charity.common.util.SlugUtil;
import com.clb.charity.post.domain.Post;
import com.clb.charity.post.domain.PostImage;
import com.clb.charity.post.dto.request.CreatePostRequest;
import com.clb.charity.post.dto.request.PostImageRequest;
import com.clb.charity.post.dto.request.UpdatePostRequest;
import com.clb.charity.post.dto.response.PostActivityView;
import com.clb.charity.post.dto.response.PostDetailResponse;
import com.clb.charity.post.dto.response.PostSummaryResponse;
import com.clb.charity.post.mapper.PostMapper;
import com.clb.charity.post.repository.PostRepository;
import com.clb.charity.post.service.PostService;
import com.clb.charity.storage.service.StorageService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class PostServiceImpl implements PostService {

    private final PostRepository postRepository;
    private final PostMapper postMapper;
    private final StorageService storageService;
    private final InlineImageExtractor inlineImageExtractor;

    @Override
    public Page<PostSummaryResponse> list(@Nullable Boolean published, Pageable pageable) {
        Page<Post> posts = (published == null)
                ? postRepository.findAll(pageable)
                : postRepository.findByPublished(published, pageable);
        return posts.map(postMapper::toSummary);
    }

    @Override
    public PostDetailResponse getBySlug(String slug) {
        return postMapper.toDetail(loadBySlug(slug));
    }

    @Override
    @Transactional
    public void recordView(Long id) {
        postRepository.incrementViewCount(id);
    }

    @Override
    @Transactional
    public PostDetailResponse create(CreatePostRequest request, Long createdBy) {
        String slug = SlugUtil.slugify(request.title());
        if (postRepository.existsBySlug(slug)) {
            throw new DuplicateSlugException(slug);
        }
        Post post = postMapper.toEntity(request);
        post.setSlug(slug);
        post.setCreatedBy(createdBy);
        syncAlbum(post, request.images());
        syncInlineImages(post);
        return postMapper.toDetail(postRepository.save(post));
    }

    @Override
    @Transactional
    public PostDetailResponse update(Long id, UpdatePostRequest request) {
        Post post = loadById(id);
        Set<String> previousUrls = referencedUrls(post);
        postMapper.updateEntity(request, post);
        syncAlbum(post, request.images());
        syncInlineImages(post);
        Post saved = postRepository.save(post);
        // Only URLs the post no longer uses anywhere (thumbnail, album, inline) are removed from storage.
        Set<String> removedUrls = new LinkedHashSet<>(previousUrls);
        removedUrls.removeAll(referencedUrls(saved));
        removedUrls.forEach(storageService::deleteByUrl);
        return postMapper.toDetail(saved);
    }

    @Override
    @Transactional
    public PostDetailResponse publish(Long id, boolean published) {
        Post post = loadById(id);
        post.setPublished(published);
        post.setPublishedAt(published ? Instant.now() : null);
        return postMapper.toDetail(postRepository.save(post));
    }

    @Override
    public List<PostActivityView> recentActivity() {
        return postRepository.findTop8ByOrderByCreatedAtDesc().stream()
                .map(p -> new PostActivityView(p.getId(), p.getTitle(), p.getCreatedBy(), p.getCreatedAt()))
                .toList();
    }

    /**
     * Replaces the post's album with the requested photos in order, reusing existing rows that keep the same URL.
     *
     * @param post the post whose album is rewritten
     * @param requested the desired album, or null to leave the current album untouched
     */
    private void syncAlbum(Post post, @Nullable List<PostImageRequest> requested) {
        if (requested == null) {
            return;
        }
        Map<String, PostImage> existingByUrl = new HashMap<>();
        post.getImages().forEach(image -> existingByUrl.putIfAbsent(image.getUrl(), image));
        List<PostImage> ordered = new ArrayList<>(requested.size());
        for (int i = 0; i < requested.size(); i++) {
            PostImageRequest item = requested.get(i);
            PostImage image = existingByUrl.remove(item.url());
            if (image == null) {
                image = postMapper.toImageEntity(item);
                image.setPost(post);
            } else {
                image.setCaption(item.caption());
                image.setCaptionEn(item.captionEn());
                image.setAlt(item.alt());
            }
            image.setSortOrder(i);
            ordered.add(image);
        }
        post.getImages().clear();
        post.getImages().addAll(ordered);
    }

    /**
     * Rewrites the post's tracked inline-image URLs from the images currently embedded in its HTML bodies.
     *
     * @param post the post whose inline image set is synced in place
     */
    private void syncInlineImages(Post post) {
        Set<String> embedded = inlineImageExtractor.extract(post.getContent(), post.getContentEn());
        post.getInlineImageUrls().retainAll(embedded);
        post.getInlineImageUrls().addAll(embedded);
    }

    /**
     * Collects every stored-media URL the post currently references (thumbnail, album and inline images).
     *
     * @param post the post to inspect
     * @return a mutable set of referenced URLs
     */
    private static Set<String> referencedUrls(Post post) {
        Set<String> urls = new LinkedHashSet<>();
        if (post.getThumbnailUrl() != null) {
            urls.add(post.getThumbnailUrl());
        }
        post.getImages().forEach(image -> urls.add(image.getUrl()));
        urls.addAll(post.getInlineImageUrls());
        return urls;
    }

    /**
     * Loads a post by id or throws when it is not found.
     *
     * @param id the post id
     * @return the post entity
     */
    private Post loadById(Long id) {
        return postRepository.findById(id)
                .orElseThrow(() -> new PostNotFoundException(String.valueOf(id)));
    }

    /**
     * Loads a post by slug or throws when it is not found.
     *
     * @param slug the post slug
     * @return the post entity
     */
    private Post loadBySlug(String slug) {
        return postRepository.findBySlug(slug)
                .orElseThrow(() -> new PostNotFoundException(slug));
    }
}
