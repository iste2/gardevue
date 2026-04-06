import PocketBase from "pocketbase"

const pb = new PocketBase(
  import.meta.env.VITE_POCKETBASE_URL ??
    (import.meta.env.DEV ? "http://127.0.0.1:8090" : "/")
)

pb.autoCancellation(false)

export default pb
