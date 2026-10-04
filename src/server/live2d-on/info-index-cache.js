import { readBangDreamR2Json } from "@/src/server/r2/bangdream-r2";
import { LIVE2D_ON_INFO_KEY } from "./remote";

const CACHE_DURATION = 60 * 1000;

let cachedInfo = null;

export async function getOnLive2DInfoIndex() {
  const now = Date.now();
  if (cachedInfo && now - cachedInfo.fetchedAt <= CACHE_DURATION) {
    return cachedInfo;
  }

  const data = await readBangDreamR2Json(LIVE2D_ON_INFO_KEY);
  cachedInfo = {
    data,
    modelDirectories: Object.keys(data || {}),
    fetchedAt: now,
  };
  return cachedInfo;
}
