declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    SCHEDULE_OWNER?: string;
    BUCKET?: R2Bucket;
  }
}
