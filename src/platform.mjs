export const saveKey = "qiantu.island.3";

function clientVersion(options) {
  const value = options?.miniToolEnv?.buildVersion;
  if (!/^[1-9]\d{6,}$/.test(String(value))) return 0;
  const build = Number(value);
  return Number.isSafeInteger(build) ? Math.floor(build / 1000) : 0;
}

let versionRequest;
async function containerApi(minimum, methods) {
  const sdk = window.xhs;
  const api = sdk?.miniTool;
  if (!api || !methods.every((name) => typeof api[name] === "function")) return null;
  if (!versionRequest) {
    versionRequest = (async () =>
      clientVersion(sdk.launchOptions) ||
      (typeof api.getLaunchOptions === "function"
        ? clientVersion(await api.getLaunchOptions())
        : 0))().catch(() => 0);
  }
  return (await versionRequest) >= minimum ? api : null;
}

export async function readContainerSave() {
  const storage = await containerApi(9460, ["getStorage", "setStorage"]);
  if (!storage) throw Error("存档服务不可用");
  const result = await storage.getStorage({ key: saveKey });
  if (!result || !("data" in result)) throw Error("读取存档失败");
  return result.data || null;
}

let lastWrite = Promise.resolve();
export function writeContainerSave(data) {
  const write = lastWrite.then(async () => {
    const storage = await containerApi(9460, ["setStorage"]);
    if (!storage) throw Error("存档服务不可用");
    const result = await storage.setStorage({ key: saveKey, data });
    if (result?.errMsg !== "setStorage:ok") throw Error("写入存档失败");
  });
  lastWrite = write.catch(() => {});
  return write;
}

export async function saveContainerPoster(filePath) {
  const api = await containerApi(9420, ["saveImageToPhotosAlbum"]);
  if (!api) throw Error("请在支持相册保存的小红书版本中打开");
  await api.saveImageToPhotosAlbum({ filePath });
}
