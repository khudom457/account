declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    SOAHOEM_ADMIN_SETUP_TOKEN_HASH?: string;
    SOAHOEM_ADMIN_SETUP_EXPIRES_AT?: string;
  }
}
