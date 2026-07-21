# ── Secrets Manager — one secret per sensitive env var ────────────────────────

resource "aws_secretsmanager_secret" "jwt_secret" {
  name = "${var.app_name}/${var.environment}/JWT_SECRET"
}

resource "aws_secretsmanager_secret" "anthropic_api_key" {
  name = "${var.app_name}/${var.environment}/ANTHROPIC_API_KEY"
}

resource "aws_secretsmanager_secret" "voyage_api_key" {
  name = "${var.app_name}/${var.environment}/VOYAGE_API_KEY"
}

resource "aws_secretsmanager_secret" "mongodb_uri" {
  name = "${var.app_name}/${var.environment}/MONGODB_URI"
}

# ── Outputs — ARNs for use in ECS task definition ─────────────────────────────

output "jwt_secret_arn" {
  description = "ARN of the JWT_SECRET secret"
  value       = aws_secretsmanager_secret.jwt_secret.arn
}

output "anthropic_api_key_arn" {
  description = "ARN of the ANTHROPIC_API_KEY secret"
  value       = aws_secretsmanager_secret.anthropic_api_key.arn
}

output "voyage_api_key_arn" {
  description = "ARN of the VOYAGE_API_KEY secret"
  value       = aws_secretsmanager_secret.voyage_api_key.arn
}

output "mongodb_uri_arn" {
  description = "ARN of the MONGODB_URI secret"
  value       = aws_secretsmanager_secret.mongodb_uri.arn
}
