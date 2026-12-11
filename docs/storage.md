# File storage workflow

Most uploads use `app/api/upload/proxy` and `app/api/upload/delete`. Gallery images use a separate direct-to-R2 flow so a batch does not pass image bytes through the Next.js server.

## Gallery direct uploads

The gallery uploader accepts up to 20 JPG, PNG, or WEBP files. The browser resizes each image to a maximum 1600px dimension, converts it to WEBP, and sends the optimized size and type to `app/api/upload/presign`. The authenticated route creates short-lived PUT URLs under a `pending/` prefix.

The browser uploads up to three optimized files concurrently with XMLHttpRequest progress reporting. It then sends the resulting keys to `app/api/upload/gallery/finalize`. The finalize route authenticates again, checks each object with R2 `HeadObject`, verifies the actual bytes as a non-animated `image/webp` within the 1600px and 5 MB limits, constructs the public URL on the server, and creates the pending team request or immediately approved official image through the gallery service.

After validation, the finalize route copies each object to the permanent gallery prefix before creating the database record. The temporary pending object is removed only after the record succeeds; if storage or database work has an unknown outcome, the object is preserved for a safe retry. The direct flow keeps R2 credentials server-only. Presigned URLs are generated against the R2 S3 API endpoint; the configured public custom domain is used only for display and downloads. See [Cloudflare's R2 presigned URL documentation](https://developers.cloudflare.com/r2/api/s3/presigned-urls/).

If a browser closes during upload, an object can remain under `uploads/gallery/pending/` or `uploads/<team-id>/gallery/pending/`. Configure an R2 lifecycle rule to expire those prefixes after one day. Keep R2's incomplete multipart upload cleanup enabled; the current browser path uses single PUTs, but this protects future multipart clients too. See [R2 object lifecycles](https://developers.cloudflare.com/r2/buckets/object-lifecycles/).

## Ownership and key prefixes

- Team categories (`image`, `submission`, `member-profile-image`) require an approved team session and use `uploads/<team-id>/`.
- Team gallery images require an approved team session and use `uploads/<team-id>/gallery/pending/` during upload, then remain under `uploads/<team-id>/gallery/`.
- `event-image` requires an organizer/admin session and uses `uploads/events/`.
- `team-photo` requires an organizer/admin session and an existing target team ID, and uses `uploads/team-photos/<team-id>/`.
- `admin-profile-image` requires an admin session and uses `uploads/admins/<admin-id>/`.
- Official gallery images require an organizer/admin session and use `uploads/gallery/pending/` during upload, then remain under `uploads/gallery/`.

## Security rules

- Services must enforce key ownership and never trust a client-provided URL or key outside the authorized prefix.
- Team-photo uploads and cleanup are staff-only. The team-photo mutation accepts only URLs under the target team's `uploads/team-photos/<team-id>/` prefix; participant sessions cannot create, replace, or delete them.
- The presign route chooses the owner and key prefix from the authenticated category; the client cannot choose a team or official-gallery prefix. The finalize route checks the exact pending prefix, object metadata, and object size before a database record is created.
- Management member-image upload cancellation uses a one-hour signed token bound to the exact team, member, and object key. The token remains valid for cleanup if the member record is deleted after upload.
- Event image URLs are saved separately through event settings; storage deletion does not update database URL arrays.

## R2 bucket configuration

The browser's direct PUT requires a bucket CORS policy. Replace the origins with the production site and local development origin:

```json
[
  {
    "AllowedOrigins": [
      "https://your-production-domain.com",
      "http://localhost:3000"
    ],
    "AllowedMethods": ["PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

See [Cloudflare's R2 CORS documentation](https://developers.cloudflare.com/r2/buckets/cors/). Do not add R2 access keys to browser code or `NEXT_PUBLIC_` variables.

## Environment variables

Cloudflare R2 requires `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and `NEXT_PUBLIC_R2_PUBLIC_URL`. The application also uses `@aws-sdk/s3-request-presigner` on the server for gallery PUT URLs; it does not add a new environment variable.
