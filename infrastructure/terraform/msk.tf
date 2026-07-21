# ── MSK Kafka — private-VPC cluster ──────────────────────────────────────────

resource "aws_msk_configuration" "kafka" {
  name              = "${var.app_name}-kafka-config-${var.environment}"
  kafka_versions    = ["3.6.0"]
  server_properties = <<-EOT
    auto.create.topics.enable = true
    delete.topic.enable = true
    log.retention.hours = 168
  EOT
}

resource "aws_msk_cluster" "kafka_v2" {
  cluster_name           = "${var.app_name}-kafka-${var.environment}"
  kafka_version          = "3.6.0"
  number_of_broker_nodes = 2

  broker_node_group_info {
    instance_type  = "kafka.m5.large"
    client_subnets = aws_subnet.private[*].id

    storage_info {
      ebs_storage_info {
        volume_size = 100
      }
    }

    security_groups = [aws_security_group.kafka.id]
  }

  configuration_info {
    arn      = aws_msk_configuration.kafka.arn
    revision = aws_msk_configuration.kafka.latest_revision
  }

  encryption_info {
    encryption_in_transit {
      client_broker = "TLS"
      in_cluster    = true
    }
  }

  client_authentication {
    unauthenticated = true
  }

  broker_logs {
    cloudwatch_logs {
      enabled   = true
      log_group = "/msk/${var.app_name}-kafka-${var.environment}"
    }
  }

  tags = {
    Name        = "${var.app_name}-kafka"
    Environment = var.environment
  }
}

resource "aws_cloudwatch_log_group" "msk" {
  name              = "/msk/${var.app_name}-kafka-${var.environment}"
  retention_in_days = 14
}

output "msk_bootstrap_brokers" {
  description = "TLS bootstrap brokers for the MSK Kafka cluster"
  value       = aws_msk_cluster.kafka_v2.bootstrap_brokers_tls
}
