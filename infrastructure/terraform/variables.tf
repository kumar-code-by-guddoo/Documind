variable "aws_region" {
  description = "AWS region to deploy into"
  type        = string
  default     = "us-east-1"
}

variable "app_name" {
  description = "Application name used as a prefix for all resources"
  type        = string
  default     = "documind"
}

variable "environment" {
  description = "Deployment environment (prod, staging, etc.)"
  type        = string
  default     = "prod"
}

variable "vpc_id" {
  description = "VPC ID where resources will be deployed"
  type        = string
}

variable "subnet_ids" {
  description = "List of subnet IDs for ECS tasks and ALB"
  type        = list(string)
}

variable "certificate_arn" {
  description = "ACM certificate ARN for HTTPS on the ALB"
  type        = string
}

variable "redis_auth_token" {
  description = "Auth token for ElastiCache Redis in-transit encryption (16–128 chars)"
  type        = string
  sensitive   = true
}
