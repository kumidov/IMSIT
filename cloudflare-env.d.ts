declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    SCHEDULE_ADMIN_USER?: string;
    SCHEDULE_ADMIN_PASSWORD?: string;
    SCHEDULE_SESSION_SECRET?: string;
    SCHEDULE_DEV_SESSION_SECRET?: string;
    BUCKET?: R2Bucket;
  }
}
