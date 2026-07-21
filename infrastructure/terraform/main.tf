terraform {
  required_version = ">= 1.7"
  required_providers {
    aws = { source = "hashicorp/aws", version = "~> 5.0" }
  }
  backend "s3" {
    bucket = "documind-terraform-state"
    key    = "documind/terraform.tfstate"
    region = "us-east-1"
  }
}

provider "aws" { region = var.aws_region }

# ── Variables ─────────────────────────────────────────────────────────────────
variable "aws_region"    { default = "us-east-1" }
variable "env"           { default = "production" }
variable "environment"   { default = "production" }
variable "app_name"      { default = "documind" }
variable "mongodb_uri"   { sensitive = true }
variable "anthropic_key" { sensitive = true }
variable "voyage_key"    { sensitive = true }
variable "jwt_secret"    { sensitive = true }

# ── ECR Repositories ──────────────────────────────────────────────────────────
resource "aws_ecr_repository" "api" {
  name                 = "documind-api"
  image_tag_mutability = "MUTABLE"
  image_scanning_configuration { scan_on_push = true }
}

# ── S3 — Document storage ─────────────────────────────────────────────────────
resource "aws_s3_bucket" "documents" {
  bucket = "documind-documents-${var.env}"
}

resource "aws_s3_bucket_versioning" "documents" {
  bucket = aws_s3_bucket.documents.id
  versioning_configuration { status = "Enabled" }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "documents" {
  bucket = aws_s3_bucket.documents.id
  rule {
    apply_server_side_encryption_by_default { sse_algorithm = "AES256" }
  }
}

# ── ElastiCache Redis ─────────────────────────────────────────────────────────
resource "aws_elasticache_subnet_group" "redis" {
  name       = "documind-redis-subnet"
  subnet_ids = aws_subnet.private[*].id
}

resource "aws_elasticache_cluster" "redis" {
  cluster_id           = "documind-redis"
  engine               = "redis"
  node_type            = "cache.r7g.large"
  num_cache_nodes      = 1
  parameter_group_name = "default.redis7"
  engine_version       = "7.1"
  subnet_group_name    = aws_elasticache_subnet_group.redis.name
  security_group_ids   = [aws_security_group.redis.id]
}

# ── MSK Kafka ─────────────────────────────────────────────────────────────────
resource "aws_msk_cluster" "kafka" {
  cluster_name           = "documind-kafka"
  kafka_version          = "3.6.0"
  number_of_broker_nodes = 2

  broker_node_group_info {
    instance_type  = "kafka.m5.large"
    client_subnets = aws_subnet.private[*].id
    storage_info {
      ebs_storage_info { volume_size = 100 }
    }
    security_groups = [aws_security_group.kafka.id]
  }

  encryption_info {
    encryption_in_transit { client_broker = "TLS" }
  }
}

# ── Secrets Manager ───────────────────────────────────────────────────────────
resource "aws_secretsmanager_secret" "app_secrets" {
  name = "documind/${var.env}/app"
}

resource "aws_secretsmanager_secret_version" "app_secrets" {
  secret_id = aws_secretsmanager_secret.app_secrets.id
  secret_string = jsonencode({
    MONGODB_URI    = var.mongodb_uri
    ANTHROPIC_API_KEY = var.anthropic_key
    VOYAGE_API_KEY = var.voyage_key
    JWT_SECRET     = var.jwt_secret
  })
}

# ── ECS Cluster ───────────────────────────────────────────────────────────────
resource "aws_ecs_cluster" "main" {
  name = "documind-cluster"
  setting { name = "containerInsights", value = "enabled" }
}

# ── S3 — Web Frontend ─────────────────────────────────────────────────────────
resource "aws_s3_bucket" "web" {
  bucket = "documind-web-${var.env}"
}

resource "aws_cloudfront_distribution" "web" {
  enabled             = true
  default_root_object = "index.html"

  origin {
    domain_name = aws_s3_bucket.web.bucket_regional_domain_name
    origin_id   = "S3-documind-web"
    s3_origin_config { origin_access_identity = aws_cloudfront_origin_access_identity.web.cloudfront_access_identity_path }
  }

  default_cache_behavior {
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    target_origin_id       = "S3-documind-web"
    viewer_protocol_policy = "redirect-to-https"
    forwarded_values {
      query_string = false
      cookies { forward = "none" }
    }
  }

  # SPA: return index.html for 404s
  custom_error_response {
    error_code         = 404
    response_code      = 200
    response_page_path = "/index.html"
  }

  restrictions { geo_restriction { restriction_type = "none" } }
  viewer_certificate { cloudfront_default_certificate = true }
}

resource "aws_cloudfront_origin_access_identity" "web" {
  comment = "DocuMind web OAI"
}

# ── Outputs ───────────────────────────────────────────────────────────────────
output "api_ecr_url"         { value = aws_ecr_repository.api.repository_url }
output "documents_bucket"    { value = aws_s3_bucket.documents.id }
output "redis_endpoint"      { value = aws_elasticache_cluster.redis.cache_nodes[0].address }
output "kafka_bootstrap"     { value = aws_msk_cluster.kafka.bootstrap_brokers_tls }
output "cloudfront_domain"   { value = aws_cloudfront_distribution.web.domain_name }
output "web_bucket"          { value = aws_s3_bucket.web.id }
