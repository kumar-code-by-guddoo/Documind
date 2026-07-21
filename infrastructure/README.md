# DocuMind Infrastructure — AWS Deployment Guide

## Prerequisites
- AWS CLI configured (`aws configure`)
- Terraform >= 1.7 (`brew install terraform`)
- Docker
- GitHub repo with secrets set (see below)

## GitHub Secrets Required

| Secret | Value |
|--------|-------|
| `AWS_ACCESS_KEY_ID` | IAM user access key |
| `AWS_SECRET_ACCESS_KEY` | IAM user secret key |
| `VITE_API_URL` | `https://api.yourdomain.com/api` |
| `WEB_S3_BUCKET` | S3 bucket name for frontend |
| `CLOUDFRONT_DISTRIBUTION_ID` | CloudFront distribution ID |

## First-time Deploy

### 1. Create S3 backend for Terraform state
```bash
aws s3 mb s3://documind-terraform-state --region us-east-1
aws s3api put-bucket-versioning \
  --bucket documind-terraform-state \
  --versioning-configuration Status=Enabled
```

### 2. Create MongoDB Atlas cluster
- Create a free/paid cluster at https://cloud.mongodb.com
- Enable Atlas Vector Search
- Create the `vector_index` (see ATLAS_SETUP.md)
- Whitelist your ECS VPC CIDR (10.0.0.0/16)
- Get the connection URI

### 3. Get API keys
- **Anthropic API key**: https://console.anthropic.com
- **Voyage AI key**: https://www.voyageai.com

### 4. Deploy infrastructure
```bash
cd infrastructure/terraform

terraform init

terraform apply \
  -var="mongodb_uri=mongodb+srv://..." \
  -var="anthropic_key=sk-ant-..." \
  -var="voyage_key=pa-..." \
  -var="jwt_secret=$(openssl rand -base64 32)"
```

### 5. Push code to trigger CI/CD
```bash
git push origin main
# GitHub Actions will:
# 1. Build + test both apps
# 2. Build Docker image → push to ECR
# 3. Deploy to ECS Fargate
# 4. Build React → sync to S3 → invalidate CloudFront
```

## Local → AWS Environment Variable Swap

| `.env` local | AWS source |
|---|---|
| `MONGODB_URI=mongodb://root:...@localhost` | Secrets Manager → `MONGODB_URI` |
| `REDIS_URL=redis://localhost:6379` | ElastiCache endpoint (auto-set in ECS) |
| `KAFKA_BROKERS=localhost:9092` | MSK TLS bootstrap (auto-set in ECS) |
| `S3_ENDPOINT=http://localhost:9000` | Remove — uses real S3 |
| `S3_ACCESS_KEY=minioadmin` | IAM task role (no key needed) |
| `S3_SECRET_KEY=minioadmin123` | IAM task role (no key needed) |

## Estimated AWS Monthly Cost

| Service | Tier | Est. Cost |
|---------|------|-----------|
| ECS Fargate (2× 1vCPU/2GB) | On-demand | ~$60/mo |
| ElastiCache r7g.large | On-demand | ~$110/mo |
| MSK kafka.m5.large (2 brokers) | On-demand | ~$200/mo |
| MongoDB Atlas M10 | Shared | ~$60/mo |
| ALB | Per request | ~$20/mo |
| S3 + CloudFront | Per GB | ~$5/mo |
| **Total** | | **~$455/mo** |

> For dev/staging: use MSK Serverless (~$20/mo) and Atlas M0 free tier to cut costs to ~$120/mo.
