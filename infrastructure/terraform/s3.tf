# ── S3 — Document uploads ─────────────────────────────────────────────────────

resource "aws_s3_bucket" "documents_v2" {
  bucket = "${var.app_name}-documents-${var.environment}"
}

resource "aws_s3_bucket_public_access_block" "documents_v2" {
  bucket                  = aws_s3_bucket.documents_v2.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "documents_v2" {
  bucket = aws_s3_bucket.documents_v2.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "documents_v2" {
  bucket = aws_s3_bucket.documents_v2.id

  rule {
    id     = "tiered-storage"
    status = "Enabled"

    transition {
      days          = 30
      storage_class = "STANDARD_IA"
    }

    transition {
      days          = 90
      storage_class = "GLACIER"
    }
  }
}

resource "aws_s3_bucket_cors_configuration" "documents_v2" {
  bucket = aws_s3_bucket.documents_v2.id

  cors_rule {
    allowed_methods = ["PUT", "GET"]
    allowed_origins = ["*"]
    allowed_headers = ["*"]
    max_age_seconds = 3000
  }
}
