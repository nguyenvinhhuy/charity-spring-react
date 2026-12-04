package com.clb.charity.post;

import com.clb.charity.common.config.AppProperties;
import com.clb.charity.post.domain.Post;
import com.clb.charity.post.domain.PostImage;
import com.clb.charity.post.dto.request.CreatePostRequest;
import com.clb.charity.post.dto.request.PostImageRequest;
import com.clb.charity.post.dto.request.UpdatePostRequest;
import com.clb.charity.post.dto.response.PostDetailResponse;
import com.clb.charity.post.dto.response.PostImageResponse;
import com.clb.charity.post.mapper.PostMapper;
import com.clb.charity.post.repository.PostRepository;
import com.clb.charity.post.service.impl.InlineImageExtractor;
import com.clb.charity.post.service.impl.PostServiceImpl;
import com.clb.charity.storage.service.StorageService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mapstruct.factory.Mappers;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PostServiceImplTest {

    private static final String BASE = "https://res.cloudinary.com/demo/image/upload/v1/clb-media/";

    @Mock
    private PostRepository postRepository;

    @Mock
    private StorageService storageService;

    @Mock
    private AppProperties appProperties;

    // Real mapper and extractor so image mapping and HTML parsing are exercised.
    private final PostMapper postMapper = Mappers.getMapper(PostMapper.class);

    private PostServiceImpl postService;

    @BeforeEach
    void setUp() {
        lenient().when(appProperties.cloudinary())
                .thenReturn(new AppProperties.Cloudinary("demo", "key", "secret", "clb-media"));
        postService = new PostServiceImpl(postRepository, postMapper, storageService,
                new InlineImageExtractor(appProperties));
    }

    private static String img(String name) {
        return "<img src=\"" + BASE + name + "\">";
    }

    private static Post existingPost(String content) {
        Post post = new Post();
        post.setTitle("Tin");
        post.setSlug("tin");
        post.setContent(content);
        return post;
    }

    private static PostImage image(Post post, String url, int sortOrder) {
        PostImage image = new PostImage();
        image.setPost(post);
        image.setUrl(url);
        image.setSortOrder(sortOrder);
        return image;
    }

    private static UpdatePostRequest update(String content, String thumbnail, List<PostImageRequest> images) {
        return new UpdatePostRequest("Tin", null, content, null, null, null, thumbnail, null, images);
    }

    @Test
    void create_persistsAlbumAndTracksInlineImages() {
        when(postRepository.existsBySlug("tin")).thenReturn(false);
        when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));
        CreatePostRequest request = new CreatePostRequest("Tin", null, "<p>x</p>" + img("in.jpg"), null, null,
                "<figure>" + img("in-en.jpg") + "</figure>", null, null,
                List.of(new PostImageRequest(BASE + "a.jpg", "cap", "cap en", "alt"),
                        new PostImageRequest(BASE + "b.jpg", null, null, null)));

        PostDetailResponse result = postService.create(request, 7L);

        ArgumentCaptor<Post> saved = ArgumentCaptor.forClass(Post.class);
        verify(postRepository).save(saved.capture());
        assertEquals(List.of(BASE + "a.jpg", BASE + "b.jpg"),
                result.images().stream().map(PostImageResponse::url).toList());
        assertEquals(List.of(0, 1), result.images().stream().map(PostImageResponse::sortOrder).toList());
        assertEquals("cap en", result.images().get(0).captionEn());
        assertEquals(Set.of(BASE + "in.jpg", BASE + "in-en.jpg"), saved.getValue().getInlineImageUrls());
    }

    @Test
    void update_deletesInlineImageRemovedFromContent() {
        Post post = existingPost(img("keep.jpg") + img("gone.jpg"));
        post.getInlineImageUrls().addAll(Set.of(BASE + "keep.jpg", BASE + "gone.jpg"));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

        postService.update(1L, update(img("keep.jpg"), null, null));

        assertEquals(Set.of(BASE + "keep.jpg"), post.getInlineImageUrls());
        verify(storageService).deleteByUrl(BASE + "gone.jpg");
        verify(storageService, never()).deleteByUrl(BASE + "keep.jpg");
    }

    @Test
    void update_keepsInlineImageThatMovedIntoTheAlbum() {
        Post post = existingPost(img("moved.jpg"));
        post.getInlineImageUrls().add(BASE + "moved.jpg");
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

        postService.update(1L, update("<p>no images now</p>", null,
                List.of(new PostImageRequest(BASE + "moved.jpg", null, null, null))));

        verify(storageService, never()).deleteByUrl(any());
    }

    @Test
    void update_nullImagesLeavesAlbumUntouched() {
        Post post = existingPost("<p>x</p>");
        post.getImages().add(image(post, BASE + "a.jpg", 0));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

        PostDetailResponse result = postService.update(1L, update("<p>x</p>", null, null));

        assertEquals(1, result.images().size());
        verify(storageService, never()).deleteByUrl(any());
    }

    @Test
    void update_diffsAlbumReordersKeepsAndDeletesDroppedImages() {
        Post post = existingPost("<p>x</p>");
        post.getImages().add(image(post, BASE + "a.jpg", 0));
        post.getImages().add(image(post, BASE + "b.jpg", 1));
        post.getImages().add(image(post, BASE + "c.jpg", 2));
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

        PostDetailResponse result = postService.update(1L, update("<p>x</p>", null, List.of(
                new PostImageRequest(BASE + "c.jpg", "new caption", null, null),
                new PostImageRequest(BASE + "a.jpg", null, null, null),
                new PostImageRequest(BASE + "d.jpg", null, null, "alt d"))));

        assertEquals(List.of(BASE + "c.jpg", BASE + "a.jpg", BASE + "d.jpg"),
                result.images().stream().map(PostImageResponse::url).toList());
        assertEquals(List.of(0, 1, 2), result.images().stream().map(PostImageResponse::sortOrder).toList());
        assertEquals("new caption", result.images().get(0).caption());
        assertEquals("alt d", result.images().get(2).alt());
        verify(storageService).deleteByUrl(BASE + "b.jpg");
        verify(storageService, never()).deleteByUrl(BASE + "a.jpg");
        verify(storageService, never()).deleteByUrl(BASE + "c.jpg");
    }

    @Test
    void update_deletesReplacedThumbnail() {
        Post post = existingPost("<p>x</p>");
        post.setThumbnailUrl(BASE + "old.jpg");
        when(postRepository.findById(1L)).thenReturn(Optional.of(post));
        when(postRepository.save(any(Post.class))).thenAnswer(inv -> inv.getArgument(0));

        postService.update(1L, update("<p>x</p>", BASE + "new.jpg", null));

        verify(storageService).deleteByUrl(BASE + "old.jpg");
    }
}
