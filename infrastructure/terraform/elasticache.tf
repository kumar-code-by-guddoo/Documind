# ── ElastiCache Redis — production replication group ──────────────────────────

resource "aws_elasticache_subnet_group" "redis_v2" {
  name       = "${var.app_name}-redis-subnet-${var.environment}"
  subnet_ids = aws_subnet.private[*].id
}

resource "aws_elasticache_replication_group" "redis" {
  replication_group_id = "${var.app_name}-redis-${var.environment}"
  description          = "DocuMind Redis cache and rate-limiting store"

  node_type            = "cache.r7g.large"
  num_cache_clusters   = 1
  engine_version       = "7.1"
  parameter_group_name = "default.redis7"
  port                 = 6379

  subnet_group_name  = aws_elasticache_subnet_group.redis_v2.name
  security_group_ids = [aws_security_group.redis.id]

  at_rest_encryption_enabled = true
  transit_encryption_enabled = true
  auth_token                 = var.redis_auth_token

  automatic_failover_enabled = false # single-node; set true when scaling to multi-AZ

  tags = {
    Name        = "${var.app_name}-redis"
    Environment = var.environment
  }
}

output "elasticache_endpoint" {
  description = "Primary endpoint for the ElastiCache Redis replication group"
  value       = aws_elasticache_replication_group.redis.primary_endpoint_address
}
