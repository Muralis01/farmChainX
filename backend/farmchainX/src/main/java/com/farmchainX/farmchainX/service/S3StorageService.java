package com.farmchainX.farmchainX.service;

import java.io.IOException;
import java.io.InputStream;
import java.net.URL;
import java.net.URLEncoder;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.S3Exception;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

@Service
public class S3StorageService {

    private final String region;
    private final String bucket;
    private final String publicBaseUrl;
    private final S3Client s3Client;

    public S3StorageService(@Value("${aws.region}") String region,
                            @Value("${aws.s3.bucket}") String bucket,
                            @Value("${aws.s3.public-base-url:}") String publicBaseUrl,
                            S3Client s3Client) {
        this.region = region;
        this.bucket = bucket;
        this.publicBaseUrl = publicBaseUrl;
        this.s3Client = s3Client;
    }

    public String uploadProductImage(MultipartFile file) throws IOException {
        if (bucket == null || bucket.isBlank()) {
            throw new IllegalStateException("AWS S3 bucket is not configured");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "image";
        String sanitizedName = originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
        String key = String.format("product/%s-%s", UUID.randomUUID(), sanitizedName);

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType(file.getContentType())
                .build();

        try {
            s3Client.putObject(request, RequestBody.fromBytes(file.getBytes()));
        } catch (S3Exception exception) {
            String awsMessage = exception.awsErrorDetails() != null
                    ? exception.awsErrorDetails().errorMessage()
                    : exception.getMessage();
            throw new IllegalStateException(
                    "S3 upload failed for bucket '" + bucket + "' in region '" + region + "': " + awsMessage,
                    exception
            );
        }

        return buildPublicUrl(key);
    }

    public String uploadQrCode(byte[] qrBytes, String fileName) {
        if (bucket == null || bucket.isBlank()) {
            throw new IllegalStateException("AWS S3 bucket is not configured");
        }

        String sanitizedName = fileName.replaceAll("[^a-zA-Z0-9._-]", "_");
        String key = "qrcode/" + sanitizedName;

        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(bucket)
                .key(key)
                .contentType("image/png")
                .build();

        try {
            s3Client.putObject(request, RequestBody.fromBytes(qrBytes));
        } catch (S3Exception exception) {
            String awsMessage = exception.awsErrorDetails() != null
                    ? exception.awsErrorDetails().errorMessage()
                    : exception.getMessage();
            throw new IllegalStateException(
                    "S3 QR upload failed for bucket '" + bucket + "' in region '" + region + "': " + awsMessage,
                    exception
            );
        }

        return buildPublicUrl(key);
    }

    public byte[] downloadFileFromUrl(String fileUrl) {
        if (fileUrl == null || fileUrl.isBlank()) {
            throw new RuntimeException("File URL is empty");
        }

        String normalized = fileUrl.trim().replace("\\", "/");

        if (normalized.startsWith("http://") || normalized.startsWith("https://")) {
            try (InputStream inputStream = new URL(normalized).openStream()) {
                return inputStream.readAllBytes();
            } catch (IOException exception) {
                throw new RuntimeException("Unable to read file from URL: " + normalized, exception);
            }
        }

        String localPath = normalized.startsWith("/") ? normalized.substring(1) : normalized;
        Path path = Paths.get(localPath).normalize();

        try {
            return Files.readAllBytes(path);
        } catch (IOException exception) {
            throw new RuntimeException("Unable to read local file: " + path, exception);
        }
    }

    private String buildPublicUrl(String key) {
        if (publicBaseUrl != null && !publicBaseUrl.isBlank()) {
            String configuredBase = publicBaseUrl.trim();
            String normalizedBase = configuredBase.startsWith("s3://")
                    ? convertS3UriToHttps(configuredBase)
                    : configuredBase;

            normalizedBase = normalizedBase.endsWith("/")
                    ? normalizedBase.substring(0, normalizedBase.length() - 1)
                    : normalizedBase;
            return normalizedBase + "/" + encodeKey(key);
        }

        return String.format(
                "https://%s.s3.%s.amazonaws.com/%s",
                bucket,
                region,
                encodeKey(key)
        );
    }

    private String encodeKey(String key) {
        return URLEncoder.encode(key, StandardCharsets.UTF_8).replace("+", "%20").replace("%2F", "/");
    }

    private String convertS3UriToHttps(String s3Uri) {
        String withoutScheme = s3Uri.substring("s3://".length());
        String trimmed = withoutScheme.endsWith("/")
                ? withoutScheme.substring(0, withoutScheme.length() - 1)
                : withoutScheme;

        int slashIndex = trimmed.indexOf('/');
        if (slashIndex < 0) {
            return String.format("https://%s.s3.%s.amazonaws.com", trimmed, region);
        }

        String uriBucket = trimmed.substring(0, slashIndex);
        String prefix = trimmed.substring(slashIndex + 1);
        return String.format("https://%s.s3.%s.amazonaws.com/%s", uriBucket, region, encodeKey(prefix));
    }
}
