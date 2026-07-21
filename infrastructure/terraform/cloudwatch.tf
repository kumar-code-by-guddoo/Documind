# ── CloudWatch Log Group ──────────────────────────────────────────────────────

resource "aws_cloudwatch_log_group" "ecs_api" {
  name              = "/ecs/${var.app_name}-api"
  retention_in_days = 30
}
