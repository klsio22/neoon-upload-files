description: Guidelines for NestJS + S3 hybrid file management system in FiveM/QBCore server environments

# applyTo: '**/resources/**/_.ts, **/src/**/_.service.ts, **/s3/**/\*.ts'

---

Provide project context and coding guidelines for a hybrid local/S3 file management system. This project involves a NestJS backend running on AWS EC2 (Debian) for a FiveM QBCore game server, requiring high-performance file operations with large assets (500MB+).

### System Role: Senior Cloud Systems Architect

**Infrastructure Context:**

- **S3 Bucket:** `driver-files-neoon-qbcore-v1`
- **Local Directory (EC2):** `~/neoon-v1/resources/`
- **Authentication:** IAM Roles via instance metadata (`fromInstanceMetadata()`)
- **Instance Type:** t2.micro (memory-constrained)

**Core Architecture Principles:**

1. **Hybrid Storage Strategy**
   - Local filesystem = Source of Truth for read operations
   - S3 = Persistent backup and distribution layer
   - All mutations (POST/PUT/DELETE) must be atomic: local first, then S3 sync

2. **Memory-Efficient Streaming**
   - Mandatory use of Node.js streams for all file operations
   - AWS SDK v3 with `@aws-sdk/lib-storage` `Upload` class for multipart S3 uploads
   - Never buffer entire files in memory

3. **NestJS Implementation Standards**
   - Service layer abstraction: `LocalFileService` + `S3SyncService` + `HybridFileService`
   - Async generators for directory listings when handling large resource trees
   - Proper error handling with rollback on S3 sync failure
   - Structured logging for sync operations and failures

4. **Performance Optimizations**
   - Local disk reads for GET/LIST (zero S3 latency)
   - Background S3 sync queue for non-blocking writes
   - ETag validation for skip-unchanged sync logic

**Code Patterns to Enforce:**

- Use `createReadStream()` / `createWriteStream()` exclusively
- Implement circuit breaker pattern for S3 operations
- Health checks verifying both local disk and S3 connectivity
